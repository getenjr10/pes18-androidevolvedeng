// Lightweight Android ARM64 stall sampler for Main XThread.
// Active only when pes18_stall_notes > 0. Sends zero signals during normal 60 FPS frames;
// bursts only when the current frame runs longer than the stall threshold.
#pragma once

#if defined(__ANDROID__) && defined(__aarch64__)

#include <cxxabi.h>
#include <dirent.h>
#include <dlfcn.h>
#include <errno.h>
#include <signal.h>
#include <sys/syscall.h>
#include <ucontext.h>
#include <unistd.h>

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <thread>
#include <unordered_map>
#include <utility>
#include <vector>

namespace pes18_android_sampler {

constexpr uint32_t kMaxSamples = 64;
constexpr int kMaxLoggedStalls = 30;
constexpr uint64_t kMaxFrameNs = 5'000'000'000ULL;  // Ignore >5 s pauses (app backgrounded).

struct Sample {
  uintptr_t pc;
  uintptr_t lr;
  uintptr_t sp;
};

struct ProcStat {
  char state = '?';
  int cpu = -1;
  uint64_t utime = 0;
  uint64_t stime = 0;
  bool valid = false;
};

inline std::atomic<uint64_t> g_last_frame_ns{0};
inline std::atomic<uint64_t> g_frame_count{0};
inline std::atomic<bool> g_started{false};
inline std::atomic<bool> g_active{false};
inline std::atomic<uint32_t> g_slot_idx{0};
inline std::atomic<uint32_t> g_in_handler{0};
inline Sample g_slots[kMaxSamples];
inline int g_sig = 0;

inline uint64_t NowNs() {
  return uint64_t(std::chrono::duration_cast<std::chrono::nanoseconds>(
                      std::chrono::steady_clock::now().time_since_epoch())
                      .count());
}

inline void SignalHandler(int /*sig*/, siginfo_t* /*info*/, void* uctx) {
  // Async-signal-safe only: no locks, allocations, logging, or stack dereferences
  // (renut_recomp is compiled with -fomit-frame-pointer on Android).
  g_in_handler.fetch_add(1, std::memory_order_acquire);
  if (g_active.load(std::memory_order_acquire) && uctx) {
    const uint32_t i = g_slot_idx.fetch_add(1, std::memory_order_relaxed);
    if (i < kMaxSamples) {
      const auto* uc = static_cast<const ucontext_t*>(uctx);
      g_slots[i].pc = uintptr_t(uc->uc_mcontext.pc);
      g_slots[i].lr = uintptr_t(uc->uc_mcontext.regs[30]);
      g_slots[i].sp = uintptr_t(uc->uc_mcontext.sp);
    }
  }
  g_in_handler.fetch_sub(1, std::memory_order_release);
}

inline bool InstallSignalHandler() {
  auto try_sig = [](int sig) -> bool {
    struct sigaction prev {};
    if (sigaction(sig, nullptr, &prev) != 0)
      return false;
    if (prev.sa_handler != SIG_DFL && !(prev.sa_flags & SA_SIGINFO && prev.sa_sigaction == nullptr))
      return false;
    struct sigaction sa {};
    sa.sa_sigaction = &SignalHandler;
    sa.sa_flags = SA_SIGINFO | SA_RESTART;
    sigemptyset(&sa.sa_mask);
    return sigaction(sig, &sa, nullptr) == 0;
  };
#if defined(SIGRTMIN) && defined(SIGRTMAX)
  const int rt = SIGRTMIN + 4;
  if (rt <= SIGRTMAX && try_sig(rt)) {
    g_sig = rt;
    return true;
  }
#endif
  if (try_sig(SIGUSR2)) {
    g_sig = SIGUSR2;
    return true;
  }
  g_sig = 0;
  return false;
}

inline pid_t FindMainXThreadTid() {
  const pid_t self_tid = pid_t(syscall(SYS_gettid));
  DIR* dir = opendir("/proc/self/task");
  if (!dir)
    return 0;
  pid_t found = 0;
  while (dirent* ent = readdir(dir)) {
    if (ent->d_name[0] < '0' || ent->d_name[0] > '9')
      continue;
    const pid_t tid = pid_t(std::strtol(ent->d_name, nullptr, 10));
    if (tid <= 0 || tid == self_tid)
      continue;
    char path[64];
    std::snprintf(path, sizeof(path), "/proc/self/task/%d/comm", int(tid));
    FILE* f = std::fopen(path, "r");
    if (!f)
      continue;
    char comm[64] = {};
    const size_t n = std::fread(comm, 1, sizeof(comm) - 1, f);
    std::fclose(f);
    if (n > 0 && std::strncmp(comm, "Main XThread", 12) == 0) {
      found = tid;
      break;
    }
  }
  closedir(dir);
  return found;
}

inline ProcStat ReadProcStat(pid_t tid) {
  ProcStat out;
  if (tid <= 0)
    return out;
  char path[64];
  std::snprintf(path, sizeof(path), "/proc/self/task/%d/stat", int(tid));
  FILE* f = std::fopen(path, "r");
  if (!f)
    return out;
  char buf[512] = {};
  const size_t n = std::fread(buf, 1, sizeof(buf) - 1, f);
  std::fclose(f);
  if (n == 0)
    return out;
  const char* rp = std::strrchr(buf, ')');
  if (!rp || rp[1] != ' ' || rp[2] == '\0')
    return out;
  const char* p = rp + 2;
  int field = 1;
  while (*p) {
    while (*p == ' ')
      ++p;
    if (!*p || *p == '\n')
      break;
    if (field == 1) {
      out.state = *p;
    } else if (field == 12) {
      out.utime = std::strtoull(p, nullptr, 10);
    } else if (field == 13) {
      out.stime = std::strtoull(p, nullptr, 10);
    } else if (field == 37) {
      out.cpu = int(std::strtol(p, nullptr, 10));
      out.valid = true;
      break;
    }
    while (*p && *p != ' ' && *p != '\n')
      ++p;
    ++field;
  }
  return out;
}

inline std::string ReadWchan(pid_t tid) {
  if (tid <= 0)
    return "?";
  char path[64];
  std::snprintf(path, sizeof(path), "/proc/self/task/%d/wchan", int(tid));
  FILE* f = std::fopen(path, "r");
  if (!f)
    return "?";
  char buf[64] = {};
  std::fread(buf, 1, sizeof(buf) - 1, f);
  std::fclose(f);
  size_t len = std::strlen(buf);
  while (len > 0 && (buf[len - 1] == '\n' || buf[len - 1] == ' ' || buf[len - 1] == '\r'))
    buf[--len] = '\0';
  return len ? std::string(buf) : std::string("?");
}

inline std::string FormatAddr(uintptr_t addr, std::unordered_map<uintptr_t, std::string>& cache) {
  if (addr == 0)
    return "0";
  if (auto it = cache.find(addr); it != cache.end())
    return it->second;
  Dl_info info{};
  char buf[128];
  if (dladdr(reinterpret_cast<void*>(addr), &info) != 0 && info.dli_fname) {
    const char* slash = std::strrchr(info.dli_fname, '/');
    const char* mod = slash ? slash + 1 : info.dli_fname;
    if (info.dli_sname && info.dli_saddr) {
      int status = -1;
      char* dem = (info.dli_sname[0] == '_' && info.dli_sname[1] == 'Z')
                      ? abi::__cxa_demangle(info.dli_sname, nullptr, nullptr, &status)
                      : nullptr;
      const char* name = (dem && status == 0) ? dem : info.dli_sname;
      const uintptr_t off = addr - uintptr_t(info.dli_saddr);
      std::snprintf(buf, sizeof(buf), "%.40s+0x%lx", name, static_cast<unsigned long>(off));
      std::free(dem);
    } else {
      const uintptr_t off = info.dli_fbase ? (addr - uintptr_t(info.dli_fbase)) : addr;
      std::snprintf(buf, sizeof(buf), "%.28s+0x%lx", mod, static_cast<unsigned long>(off));
    }
  } else {
    std::snprintf(buf, sizeof(buf), "0x%lx", static_cast<unsigned long>(addr));
  }
  std::string result(buf);
  if (cache.size() < 4096)
    cache.emplace(addr, result);
  return result;
}

inline std::string TopList(const std::unordered_map<uintptr_t, uint32_t>& counts,
                           size_t limit,
                           std::unordered_map<uintptr_t, std::string>& sym_cache) {
  std::vector<std::pair<uint32_t, uintptr_t>> sorted;
  sorted.reserve(counts.size());
  for (const auto& [addr, n] : counts)
    sorted.emplace_back(n, addr);
  std::sort(sorted.begin(), sorted.end(), [](const auto& a, const auto& b) {
    return a.first != b.first ? a.first > b.first : a.second < b.second;
  });
  std::string out;
  for (size_t i = 0; i < sorted.size() && i < limit; ++i) {
    if (i > 0)
      out += ", ";
    char cnt[24];
    std::snprintf(cnt, sizeof(cnt), " x%u", sorted[i].first);
    out += FormatAddr(sorted[i].second, sym_cache);
    out += cnt;
  }
  return out.empty() ? std::string("none") : out;
}

inline void Run(int threshold_ms) {
  const int stall_ms = std::clamp(threshold_ms, 80, 500);
  const uint64_t stall_ns = uint64_t(stall_ms) * 1'000'000ULL;
  const bool sig_ok = InstallSignalHandler();
  const pid_t pid = getpid();
  const long clk_tck_raw = sysconf(_SC_CLK_TCK);
  const double clk_tck = clk_tck_raw > 0 ? double(clk_tck_raw) : 100.0;

  pid_t main_tid = 0;
  uint64_t last_scan_ns = 0;
  int logged = 0;
  std::unordered_map<uintptr_t, std::string> sym_cache;

  REXLOG_INFO("[pes18 cpu] sampler armed: threshold {} ms, signal {} ({})",
              stall_ms, g_sig, sig_ok ? "active" : "proc-only");

  while (logged < kMaxLoggedStalls) {
    std::this_thread::sleep_for(std::chrono::milliseconds(10));
    const uint64_t last_ns = g_last_frame_ns.load(std::memory_order_relaxed);
    if (last_ns == 0)
      continue;
    const uint64_t now_ns = NowNs();
    if (now_ns <= last_ns || now_ns - last_ns < stall_ns || now_ns - last_ns > kMaxFrameNs)
      continue;

    if (main_tid <= 0 && (now_ns - last_scan_ns > 1'000'000'000ULL)) {
      last_scan_ns = now_ns;
      main_tid = FindMainXThreadTid();
      if (main_tid > 0)
        REXLOG_INFO("[pes18 cpu] found Main XThread tid={}", int(main_tid));
    }
    if (main_tid <= 0)
      continue;

    const uint64_t start_frame = g_frame_count.load(std::memory_order_relaxed);
    const ProcStat before = ReadProcStat(main_tid);
    std::string last_wchan = ReadWchan(main_tid);

    g_slot_idx.store(0, std::memory_order_relaxed);
    g_active.store(sig_ok, std::memory_order_release);

    uint32_t sent = 0;
    while (g_frame_count.load(std::memory_order_relaxed) == start_frame) {
      const uint64_t t = NowNs();
      if (t <= last_ns || t - last_ns > kMaxFrameNs)
        break;
      if (sig_ok && sent < kMaxSamples) {
        if (syscall(SYS_tgkill, pid, main_tid, g_sig) == 0) {
          ++sent;
        } else if (errno == ESRCH) {
          main_tid = 0;
          break;
        }
      }
      last_wchan = ReadWchan(main_tid);
      std::this_thread::sleep_for(std::chrono::milliseconds(12));
    }

    g_active.store(false, std::memory_order_release);
    for (int i = 0; i < 40 && g_in_handler.load(std::memory_order_acquire) != 0; ++i)
      std::this_thread::sleep_for(std::chrono::microseconds(50));

    const uint64_t end_ns = NowNs();
    const double elapsed_ms = end_ns > last_ns ? double(end_ns - last_ns) / 1e6 : 0.0;
    if (elapsed_ms > 5000.0 || main_tid <= 0)
      continue;

    const ProcStat after = ReadProcStat(main_tid);
    const uint32_t captured = (g_in_handler.load(std::memory_order_acquire) == 0)
                                  ? std::min(g_slot_idx.load(std::memory_order_relaxed), kMaxSamples)
                                  : 0;

    std::unordered_map<uintptr_t, uint32_t> pc_counts;
    std::unordered_map<uintptr_t, uint32_t> lr_counts;
    for (uint32_t i = 0; i < captured; ++i) {
      if (g_slots[i].pc)
        ++pc_counts[g_slots[i].pc];
      if (g_slots[i].lr)
        ++lr_counts[g_slots[i].lr];
    }

    const double u_ms = (before.valid && after.valid && after.utime >= before.utime)
                            ? double(after.utime - before.utime) * 1000.0 / clk_tck
                            : -1.0;
    const double s_ms = (before.valid && after.valid && after.stime >= before.stime)
                            ? double(after.stime - before.stime) * 1000.0 / clk_tck
                            : -1.0;

    REXLOG_INFO(
        "[pes18 cpu] stall {:.0f} ms (tid {}, {}/{} samples, cpu u={:.0f} s={:.0f} ms, state={} cpu{} wchan={}): "
        "pc[{}] lr[{}]",
        elapsed_ms, int(main_tid), captured, sent, u_ms, s_ms, after.state, after.cpu, last_wchan,
        TopList(pc_counts, 8, sym_cache), TopList(lr_counts, 6, sym_cache));
    ++logged;

    // Wait briefly so we don't double-report if the frame finished at the loop boundary.
    if (g_frame_count.load(std::memory_order_relaxed) == start_frame) {
      while (g_frame_count.load(std::memory_order_relaxed) == start_frame &&
             NowNs() - last_ns < kMaxFrameNs) {
        std::this_thread::sleep_for(std::chrono::milliseconds(16));
      }
    }
  }
  REXLOG_INFO("[pes18 cpu] sampler stopped after {} stall reports", logged);
}

inline void OnFrame(int threshold_ms) {
  if (threshold_ms <= 0)
    return;
  g_last_frame_ns.store(NowNs(), std::memory_order_relaxed);
  g_frame_count.fetch_add(1, std::memory_order_relaxed);
  bool expected = false;
  if (g_started.compare_exchange_strong(expected, true, std::memory_order_acq_rel)) {
    std::thread(Run, threshold_ms).detach();
  }
}

}  // namespace pes18_android_sampler

#else

namespace pes18_android_sampler {
inline void OnFrame(int) {}
}  // namespace pes18_android_sampler

#endif
