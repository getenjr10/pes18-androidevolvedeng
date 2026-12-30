// PES18-NX (2026-12-13): the game state behind the 60 / 30 switch (renutFrameLimit, pes18_keys.cpp). The user's rule:
// 60 fps in everything the player controls (play, kick-off, free kicks, penalties, corners, menus), a steady 30 allowed
// only in replays, celebrations and cinematic close-ups, by the game's state (since 2026-12-23 those the GPU keeps at 60 stay).
//
// THE MARKER (PC indirect-call census, out/pc_runs/census1 + census2, 10 s windows labelled from captures every 5 s):
//   sub_8293B1D0 calls sub_8292DC08 through a pointer (its site 0) about 1000 times a second in every cinematic
//   window: the pre-match walk-out, the goal celebration, the goal replay, the two highlight replays, the half-time
//   close-up. In 45 windows of menus and play (both runs, the kick-off and a set piece among them) it ran 0 times.
//   sub_8292DC08 is reached only through pointers (no direct call in the generated code), so this hook sees every call.
// THE REPLAY STATE MACHINE (2026-12-13; the lead came from the PES 2018 Android recomp's notes, verified here):
//   sub_83A17958 switches on a state byte at object +8 (states 1-7) and runs only while a replay plays: in the PC
//   census its sites ran in every labelled replay window (goal replay, two highlight replays) and in none of the
//   celebration, walk-out, half-time close-up, play or menu windows. Its entry sites run once at a replay's start and
//   its exit sites once at the end, a skipped replay included. It is reached by a direct call (from sub_83943DF0), so
//   its hook needs post_codegen's direct_calls.py --redo.
// The hooks stamp the time and run the game's functions unchanged. Cinematic() is true while either ran in the last
// pes18_cinematic_hold_ms (the replay machine fills the marker's gaps inside a replay, seen on the console as 60/30
// flaps).
#include <rex/cvar.h>
#include <rex/hook.h>
#include <rex/logging.h>

#include <atomic>
#include <chrono>
#include <cstdint>

REXCVAR_DEFINE_INT32(pes18_cinematic_hold_ms, 250, "PES18/Performance",
                     "How long after the game's cinematic marker (sub_8292DC08) last ran the game still counts as in a "
                     "replay / celebration / close-up")
    .lifecycle(rex::cvar::Lifecycle::kInitOnly);

namespace {
std::atomic<int64_t> g_last_marker_ns{0};
std::atomic<uint64_t> g_marker_calls{0};
std::atomic<int64_t> g_last_replay_ns{0};
std::atomic<uint64_t> g_replay_calls{0};

int64_t NowNs() {
  return std::chrono::duration_cast<std::chrono::nanoseconds>(std::chrono::steady_clock::now().time_since_epoch())
      .count();
}
}  // namespace

namespace pes18 {
bool Cinematic() {
  static const int64_t hold_ns = int64_t(REXCVAR_GET(pes18_cinematic_hold_ms)) * 1000000;
  const int64_t now = NowNs();
  const int64_t marker = g_last_marker_ns.load(std::memory_order_relaxed);
  const int64_t replay = g_last_replay_ns.load(std::memory_order_relaxed);
  return (marker != 0 && now - marker < hold_ns) || (replay != 0 && now - replay < hold_ns);
}
uint64_t CinematicMarkerCalls() { return g_marker_calls.load(std::memory_order_relaxed); }
uint64_t ReplayMachineCalls() { return g_replay_calls.load(std::memory_order_relaxed); }
}  // namespace pes18

REX_EXTERN(__imp__sub_8292DC08);
REX_HOOK_RAW(sub_8292DC08) {
  g_last_marker_ns.store(NowNs(), std::memory_order_relaxed);
  g_marker_calls.fetch_add(1, std::memory_order_relaxed);
  __imp__sub_8292DC08(ctx, base);
}

// The replay state machine: the state byte before and after, its changes logged (the first 256).
REX_EXTERN(__imp__sub_83A17958);
REX_HOOK_RAW(sub_83A17958) {
  const uint32_t obj = ctx.r3.u32;
  const uint8_t before = obj ? base[obj + 8] : 0;
  g_last_replay_ns.store(NowNs(), std::memory_order_relaxed);
  g_replay_calls.fetch_add(1, std::memory_order_relaxed);
  __imp__sub_83A17958(ctx, base);
  const uint8_t after = obj ? base[obj + 8] : 0;
  static std::atomic<uint32_t> logged{0};
  if (after != before && logged.fetch_add(1, std::memory_order_relaxed) < 256)
    REXLOG_INFO("[pes18 replay] state {} -> {} (object {:08X}, call {})", before, after, obj,
                g_replay_calls.load(std::memory_order_relaxed));
}
