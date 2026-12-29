#!/usr/bin/env python3
"""M.GH.AL | VLaaS v6.0 Round 03 — VLaaS OS & 3D Hall Raycaster QA Auditor."""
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
VLAAS_OS_HTML = MODULES_DIR / "vlaas-os.html"

START_MARKER = "/* VLAAS_V6_OS_START */"
END_MARKER = "/* VLAAS_V6_OS_END */"

ALLOWED_HEX = {
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6",
    "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36",
}

REQUIRED_APPS = ("terminal", "code", "browser", "files")
REQUIRED_COMMANDS = (
    "help", "ls", "pwd", "whoami", "top",
    "kubectl", "nmap", "ping", "neofetch", "clear",
)
REQUIRED_DESK_COORDS = (
    "[-7.2, 4.2]", "[-2.8, 6.4]", "[2.8, 6.4]",
    "[7.2, 4.2]", "[-10.2, -1.2]", "[10.4, -0.8]",
)

SCRIPT_TAG_RE = re.compile(r"<script(?P<attrs>[^>]*)>(?P<body>.*?)</script>", re.I | re.S)
HEX_COLOR_RE = re.compile(r"(?<![A-Za-z0-9_])(?:#([0-9A-Fa-f]{6})|0[xX]([0-9A-Fa-f]{6}))(?![A-Za-z0-9_])")
HEX_SHORT_RE = re.compile(r"(?<![A-Za-z0-9_#])#([0-9A-Fa-f]{3})(?![0-9A-Fa-f])")


def extract_os_block(html: str, label: str, errs: list[str]) -> str:
    s_i, e_i = html.find(START_MARKER), html.find(END_MARKER)
    if s_i == -1 or e_i == -1 or e_i <= s_i:
        errs.append(f"Missing or malformed OS markers in {label}")
        return ""
    return html[s_i + len(START_MARKER):e_i]


def check_palette(block: str, label: str, errs: list[str]) -> int:
    violations = 0
    for m in HEX_COLOR_RE.finditer(block):
        hx = "#" + (m.group(1) or m.group(2)).upper()
        if hx not in ALLOWED_HEX:
            errs.append(f"Forbidden color in {label}: {hx}")
            violations += 1
    for m in HEX_SHORT_RE.finditer(block):
        raw = m.group(1).upper()
        expanded = "#" + "".join(ch * 2 for ch in raw)
        if expanded not in ALLOWED_HEX:
            errs.append(f"Forbidden shorthand color in {label}: #{raw} ({expanded})")
            violations += 1
    return violations


def main() -> int:
    errs: list[str] = []
    palette_violations = 0

    lab_block = extract_os_block(LAB_HALL_HTML.read_text(encoding="utf-8"), "lab-hall.html", errs) if LAB_HALL_HTML.exists() else ""
    os_block = extract_os_block(VLAAS_OS_HTML.read_text(encoding="utf-8"), "vlaas-os.html", errs) if VLAAS_OS_HTML.exists() else ""
    combined_os = f"{lab_block}\n{os_block}"

    apps_ok = sum(1 for app in REQUIRED_APPS if re.search(rf"\b{re.escape(app)}\s*:", combined_os))
    if apps_ok < len(REQUIRED_APPS):
        errs.append(f"OS apps incomplete: {apps_ok}/{len(REQUIRED_APPS)}")

    cmds_ok = sum(1 for cmd in REQUIRED_COMMANDS if re.search(rf"\b{re.escape(cmd)}\s*:", combined_os))
    if cmds_ok < len(REQUIRED_COMMANDS):
        errs.append(f"Terminal commands incomplete: {cmds_ok}/{len(REQUIRED_COMMANDS)}")

    py_hook_ok = "function runPython(" in combined_os
    js_hook_ok = "function runJS(" in combined_os
    if not py_hook_ok:
        errs.append("Missing Python live execution hook")
    if not js_hook_ok:
        errs.append("Missing JS live execution hook")

    ray_checks = {
        "__VLAAS_3D__": "__VLAAS_3D__" in lab_block,
        "Raycaster": "Raycaster" in lab_block,
        "vlaasStationId": "vlaasStationId" in lab_block,
        "WS-01..WS-06": all(f"WS-0{i}" in lab_block for i in range(1, 7)),
        "DESK_LIST coords": all(c.replace(" ", "") in lab_block.replace(" ", "") for c in REQUIRED_DESK_COORDS),
        "pointerdown+pointerup": ("pointerdown" in lab_block and "pointerup" in lab_block),
        "drag guard 6px": ">= 6" in lab_block or "< 6" in lab_block,
        "hover throttle 80ms": "80" in lab_block and "lastHover" in lab_block,
        "Arabic hover tooltip": "انقر لفتح VLaaS OS" in lab_block,
        "HUD pill button": "vlaas-os-pill" in lab_block,
    }
    for name, ok in ray_checks.items():
        if not ok:
            errs.append(f"Raycaster check failed: {name}")

    if lab_block:
        palette_violations += check_palette(lab_block, "lab-hall.html OS block", errs)
    if os_block:
        palette_violations += check_palette(os_block, "vlaas-os.html OS block", errs)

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
    print("M.GH.AL | VLaaS v6.0 — Round 03 VLaaS OS QA Report")
    print("=======================================================")
    print(f"OS markers (lab/os)     : {'OK' if lab_block else 'FAIL'} / {'OK' if os_block else 'FAIL'}")
    print(f"OS apps verified        : {apps_ok}/{len(REQUIRED_APPS)}")
    print(f"Terminal commands       : {cmds_ok}/{len(REQUIRED_COMMANDS)}")
    print(f"Live exec hooks (Py/JS) : {'OK' if py_hook_ok else 'FAIL'} / {'OK' if js_hook_ok else 'FAIL'}")
    print(f"Raycaster binding checks: {sum(ray_checks.values())}/{len(ray_checks)}")
    print(f"Inline JS checked       : {checked_scripts} scripts across {len(targets)} HTML files")
    print(f"Brand palette violations: {palette_violations}")
    print(f"Errors                  : {len(errs)}")
    for e in errs:
        print("  [FAIL]", e)
    print("RESULT:", "100% PASS" if not errs else "FAIL")
    return 0 if not errs else 1


if __name__ == "__main__":
    sys.exit(main())
