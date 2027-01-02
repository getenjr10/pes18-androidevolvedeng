#!/usr/bin/env python3
"""Patch rex::memory::IsRangeFullyMapped in sdk/ to use msync(MS_ASYNC)
instead of scanning /proc/self/maps (which stalls on Linux kernel m_start)."""

import os
import re
import sys


def find_candidates(root="sdk"):
    hits = []
    for dirpath, _, filenames in os.walk(root):
        for fn in filenames:
            if not fn.endswith((".cpp", ".cc", ".cxx", ".h", ".hpp")):
                continue
            p = os.path.join(dirpath, fn)
            try:
                txt = open(p, "r", encoding="utf-8", errors="ignore").read()
            except Exception:
                continue
            if "/proc/self/maps" in txt or "IsRangeFullyMapped" in txt:
                hits.append((p, txt))
    return hits


def find_matching_brace(text, open_idx):
    depth = 0
    i = open_idx
    n = len(text)
    in_str = None
    in_line_cmt = False
    in_blk_cmt = False
    while i < n:
        c = text[i]
        nx = text[i + 1] if i + 1 < n else ""
        if in_line_cmt:
            if c == "\n":
                in_line_cmt = False
        elif in_blk_cmt:
            if c == "*" and nx == "/":
                in_blk_cmt = False
                i += 1
        elif in_str:
            if c == "\\":
                i += 1
            elif c == in_str:
                in_str = None
        else:
            if c == "/" and nx == "/":
                in_line_cmt = True
                i += 1
            elif c == "/" and nx == "*":
                in_blk_cmt = True
                i += 1
            elif c in ('"', "'"):
                in_str = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    return -1


def ensure_includes(text, headers):
    missing = [
        h
        for h in headers
        if not re.search(rf"^\s*#\s*include\s*<{re.escape(h)}>", text, re.M)
    ]
    if not missing:
        return text
    inc_block = "".join(f"#include <{h}>\n" for h in missing)
    matches = list(re.finditer(r'^\s*#\s*include\s*[<"][^>"]+[>"].*\n', text, re.M))
    if matches:
        pos = matches[-1].end()
        return text[:pos] + inc_block + text[pos:]
    return inc_block + text


def make_msync_body(p1_name, p2_name):
    is_end = bool(
        re.search(r"(?:^|_)(?:end|last|limit|hi|high|stop)(?:$|_)", p2_name, re.I)
    )
    if is_end:
        end_expr = f"_pes18_to_uptr({p2_name})"
    else:
        end_expr = f"_pes18_s + static_cast<uintptr_t>({p2_name})"
    return (
        "{\n"
        "  // pes18_msync_fast_path: avoid /proc/self/maps scan (m_start mmap_lock stall) in AllocFixed\n"
        "  auto _pes18_to_uptr = [](auto _v) -> uintptr_t {\n"
        "    if constexpr (std::is_pointer_v<std::decay_t<decltype(_v)>>) {\n"
        "      return reinterpret_cast<uintptr_t>(_v);\n"
        "    } else {\n"
        "      return static_cast<uintptr_t>(_v);\n"
        "    }\n"
        "  };\n"
        f"  const uintptr_t _pes18_s = _pes18_to_uptr({p1_name});\n"
        f"  const uintptr_t _pes18_e = {end_expr};\n"
        "  if (_pes18_e < _pes18_s) return false;\n"
        "  if (_pes18_e == _pes18_s) return true;\n"
        "  static const uintptr_t _pes18_ps = []() -> uintptr_t {\n"
        "    const long _p = ::sysconf(_SC_PAGESIZE);\n"
        "    return _p > 0 ? static_cast<uintptr_t>(_p) : static_cast<uintptr_t>(4096);\n"
        "  }();\n"
        "  const uintptr_t _pes18_ps_mask = _pes18_ps - 1;\n"
        "  const uintptr_t _pes18_start = _pes18_s & ~_pes18_ps_mask;\n"
        "  if (_pes18_e > UINTPTR_MAX - _pes18_ps_mask) return false;\n"
        "  const uintptr_t _pes18_end = (_pes18_e + _pes18_ps_mask) & ~_pes18_ps_mask;\n"
        "  if (_pes18_end <= _pes18_start) return false;\n"
        "  return ::msync(reinterpret_cast<void*>(_pes18_start), _pes18_end - _pes18_start, MS_ASYNC) == 0;\n"
        "}"
    )


def extract_param_name(param):
    param = param.split("=")[0].strip()
    m = re.search(r"([A-Za-z_][A-Za-z0-9_]*)\s*$", param)
    return m.group(1) if m else ""


def main():
    hits = find_candidates("sdk")
    print(
        f"Found {len(hits)} file(s) in sdk/ referencing /proc/self/maps or IsRangeFullyMapped:"
    )
    for p, txt in hits:
        for ln, line in enumerate(txt.splitlines(), 1):
            if "/proc/self/maps" in line or "IsRangeFullyMapped" in line:
                print(f"  {p}:{ln}: {line.strip()}")

    patched_any = False
    already_patched = False

    sig_re = re.compile(
        r"\bbool\s+(IsRangeFullyMapped|IsMemoryRangeMapped|IsRangeMapped)\s*\(([^)]*)\)\s*(?:noexcept\s*)?(?:const\s*)?\{"
    )

    for p, txt in hits:
        if "pes18_msync_fast_path" in txt:
            print(f"Already patched: {p}")
            already_patched = True
            continue
        if "IsRangeFullyMapped" not in txt and "AllocFixed" not in txt:
            continue

        m = sig_re.search(txt)
        if m:
            fn_name = m.group(1)
            params_raw = [x.strip() for x in m.group(2).split(",") if x.strip()]
            if len(params_raw) != 2:
                print(
                    f"::error::Unexpected parameter count in {p} {fn_name}({m.group(2)})"
                )
                sys.exit(1)
            p1 = extract_param_name(params_raw[0])
            p2 = extract_param_name(params_raw[1])
            if not p1 or not p2:
                print(
                    f"::error::Could not parse parameter names in {p} {fn_name}({m.group(2)})"
                )
                sys.exit(1)
            open_idx = m.end() - 1
            close_idx = find_matching_brace(txt, open_idx)
            if close_idx < 0:
                print(f"::error::Unbalanced braces in {p} {fn_name}")
                sys.exit(1)
            old_body = txt[open_idx : close_idx + 1]
            if "/proc/self/maps" not in old_body:
                print(f"Skipping {p} {fn_name}: does not reference /proc/self/maps")
                continue
            new_body = make_msync_body(p1, p2)
            new_txt = txt[:open_idx] + new_body + txt[close_idx + 1 :]
            new_txt = ensure_includes(
                new_txt, ["cstdint", "sys/mman.h", "type_traits", "unistd.h"]
            )
            print(f"=== Patched {fn_name}({m.group(2)}) in {p} ===")
            print("--- BEFORE ---")
            print(old_body[:1500])
            print("--- AFTER ---")
            print(new_body)
            print("==============")
            open(p, "w", encoding="utf-8").write(new_txt)
            patched_any = True
            continue

        if "/proc/self/maps" in txt and "AllocFixed" in txt:
            print(
                f"::warning::Found /proc/self/maps + AllocFixed in {p}, dumping context for inspection:"
            )
            lines = txt.splitlines()
            for ln, line in enumerate(lines, 1):
                if "/proc/self/maps" in line:
                    lo = max(0, ln - 15)
                    hi = min(len(lines), ln + 30)
                    print(f"--- {p}:{lo + 1}-{hi} ---")
                    for k in range(lo, hi):
                        print(f"{k + 1}: {lines[k]}")

    if not patched_any and not already_patched:
        print(
            "::error::Did not find IsRangeFullyMapped(/proc/self/maps) to patch in sdk/. See lines printed above."
        )
        sys.exit(1)


if __name__ == "__main__":
    main()
