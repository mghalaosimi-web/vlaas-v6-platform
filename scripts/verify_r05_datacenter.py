#!/usr/bin/env python3
"""M.GH.AL | VLaaS v6.0 Round 05 — Data Center Deep-Dive QA Auditor."""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT / "frontend"
INDEX_HTML = FRONTEND_DIR / "index.html"
MODULES_DIR = FRONTEND_DIR / "modules"
LAB_HALL_HTML = MODULES_DIR / "lab-hall.html"

START_MARKER = "/* VLAAS_V6_DC_START */"
END_MARKER = "/* VLAAS_V6_DC_END */"

ALLOWED_HEX = {
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6",
    "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36",
}

SCRIPT_TAG_RE = re.compile(r"<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>", re.I | re.S)
HEX_COLOR_RE = re.compile(r"(?<![A-Za-z0-9_])(?:#([0-9A-Fa-f]{6})|0[xX]([0-9A-Fa-f]{6}))(?![A-Za-z0-9_])")
HEX_SHORT_RE = re.compile(r"(?<![A-Za-z0-9_#])#([0-9A-Fa-f]{3})(?![0-9A-Fa-f])")


def main() -> int:
    errs: list[str] = []
    html = LAB_HALL_HTML.read_text(encoding="utf-8")
    s_i, e_i = html.find(START_MARKER), html.find(END_MARKER)
    if s_i == -1 or e_i == -1 or e_i <= s_i:
        errs.append("Missing or malformed Round 05 DC markers in lab-hall.html")
        block = ""
    else:
        block = html[s_i + len(START_MARKER):e_i]

    checks = {
        "Hot-Swap NVMe & GPU": all(t in block for t in ("nvme0", "nvme1", "gpu0", "swapComponent")),
        "Hardware Inspector & RAID": all(t in block for t in ("MGHAL-", "RPM", "Replace &amp; Rebuild RAID", "rebuildRaid")),
        "Thermal View & Gradient": ("toggleThermalView" in block and "linear-gradient" in block and "lerpColors" in block),
        "NOC Event Log & Export": all(t in block for t in ("VLaaSNOC", "exportJSON", "exportCSV")),
        "NOC Quick-Dock": all(t in block for t in ("صيانة الخزائن", "خريطة حرارية", "سجل NOC", "62px", "14px")),
        "3D Rig Hooks": ("rackRigs, bladeRigs" in html and "window.__VLAAS_3D__" in html),
    }
    for name, ok in checks.items():
        if not ok:
            errs.append(f"Feature check failed: {name}")

    palette_violations = 0
    for m in HEX_COLOR_RE.finditer(block):
        hx = "#" + (m.group(1) or m.group(2)).upper()
        if hx not in ALLOWED_HEX:
            errs.append(f"Forbidden color in Round 05 block: {hx}")
            palette_violations += 1
    for m in HEX_SHORT_RE.finditer(block):
        raw = m.group(1).upper()
        expanded = "#" + "".join(ch * 2 for ch in raw)
        if expanded not in ALLOWED_HEX:
            errs.append(f"Forbidden shorthand color in Round 05 block: #{raw}")
            palette_violations += 1

    targets = ([INDEX_HTML] if INDEX_HTML.exists() else []) + sorted(MODULES_DIR.glob("*.html"))
    checked_scripts = 0
    for fp in targets:
        txt = fp.read_text(encoding="utf-8")
        for m in SCRIPT_TAG_RE.finditer(txt):
            attrs, body = m.group("attrs").lower(), m.group("body").strip()
            if "src=" in attrs or not body or "importmap" in attrs:
                continue
            ext = ".mjs" if "module" in attrs else ".js"
            with tempfile.NamedTemporaryFile("w", suffix=ext, encoding="utf-8", delete=True) as tf:
                tf.write(body)
                tf.flush()
                r = subprocess.run(["node", "--check", tf.name], capture_output=True, text=True)
                if r.returncode != 0:
                    errs.append(f"JS syntax error in {fp.name}: {r.stderr.strip()}")
                else:
                    checked_scripts += 1

    print("=======================================================")
    print("M.GH.AL | VLaaS v6.0 — Round 05 Data Center QA Report")
    print("=======================================================")
    print(f"DC subsystems verified  : {sum(checks.values())}/{len(checks)}")
    print(f"Inline JS checked       : {checked_scripts} scripts across {len(targets)} HTML files")
    print(f"Brand palette violations: {palette_violations}")
    print(f"Errors                  : {len(errs)}")
    for e in errs:
        print("  [FAIL]", e)
    print("RESULT:", "100% PASS" if not errs else "FAIL")
    return 0 if not errs else 1


if __name__ == "__main__":
    sys.exit(main())
