#!/usr/bin/env python3
"""M.GH.AL | VLaaS v6.0 Round 02 — Hardware Integration & Performance QA Auditor."""
import re, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX_HTML = ROOT / "frontend" / "index.html"
MODULES_DIR = ROOT / "frontend" / "modules"
LAB_HALL_HTML = MODULES_DIR / "lab-hall.html"

START_MARKER = "/* VLAAS_V6_HW_START */"
END_MARKER = "/* VLAAS_V6_HW_END */"
REQUIRED_BUILDERS = ("buildWorkstationUpgrades", "buildNetworkAppliances", "buildPowerSystems", "buildCoolingCRAC")
ALLOWED_HEX = {
    "#0F2958", "#081833", "#050E21", "#0EA5E9", "#D4AF37",
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6", "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36"
}
SCRIPT_TAG_RE = re.compile(r"<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>", re.I | re.S)
HEX_COLOR_RE = re.compile(r"(?<![A-Za-z0-9_])(?:#([0-9A-Fa-f]{6})|0[xX]([0-9A-Fa-f]{6}))(?![A-Za-z0-9_])")
THROTTLE_RE = re.compile(r"(lastUpdate|lastRedraw|elapsedTime|performance\.now)", re.I)

lab_html = LAB_HALL_HTML.read_text(encoding="utf-8")
s_i, e_i = lab_html.find(START_MARKER), lab_html.find(END_MARKER)
assert s_i != -1 and e_i > s_i, "HW markers missing!"
hw_block = lab_html[s_i + len(START_MARKER):e_i]

errs = []
for b in REQUIRED_BUILDERS:
    if not re.search(rf"\bfunction\s+{b}\b", hw_block):
        errs.append(f"Builder missing definition: {b}")
    if len(re.findall(rf"\b{b}\s*\(", hw_block)) < 2:
        errs.append(f"Builder not invoked: {b}")

for m in HEX_COLOR_RE.finditer(hw_block):
    hx = "#" + (m.group(1) or m.group(2)).upper()
    if hx not in ALLOWED_HEX:
        errs.append(f"Forbidden color in HW block: {hx}")

if not THROTTLE_RE.search(hw_block):
    errs.append("Missing CanvasTexture throttle timer guard")

targets = [INDEX_HTML] + sorted(MODULES_DIR.glob("*.html"))
checked_scripts = 0
for fp in targets:
    txt = fp.read_text(encoding="utf-8")
    for m in SCRIPT_TAG_RE.finditer(txt):
        attrs, body = m.group("attrs").lower(), m.group("body").strip()
        if "src=" in attrs or not body or "importmap" in attrs:
            continue
        ext = ".mjs" if "module" in attrs else ".js"
        with tempfile.NamedTemporaryFile("w", suffix=ext, encoding="utf-8", delete=True) as tf:
            tf.write(body); tf.flush()
            r = subprocess.run(["node", "--check", tf.name], capture_output=True, text=True)
            if r.returncode != 0:
                errs.append(f"JS syntax error in {fp.name}: {r.stderr.strip()}")
            else:
                checked_scripts += 1

print("=======================================================")
print("M.GH.AL | VLaaS v6.0 — Round 02 Hardware QA Report")
print("=======================================================")
print(f"HW Builders verified   : {len(REQUIRED_BUILDERS)}/4")
print(f"Inline JS checked      : {checked_scripts} scripts across {len(targets)} files")
print(f"Brand palette violations: {sum(1 for e in errs if 'Forbidden color' in e)}")
print(f"Errors                 : {len(errs)}")
for e in errs:
    print("  [FAIL]", e)
print("RESULT:", "100% PASS" if not errs else "FAIL")
sys.exit(0 if not errs else 1)
