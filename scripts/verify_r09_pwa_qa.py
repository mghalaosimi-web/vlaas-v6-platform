#!/usr/bin/env python3
"""
VLaaS v6.0 — Round 09 QA Gate: PWA (manifest, sw.js, SVG icon), FPS Governor, Mobile RTL & QA Audit
"""

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

ALLOWED_HEX = {
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6", "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36"
}


def fail(msg: str):
    print(f"[FAIL] {msg}")
    sys.exit(1)


def main():
    # 1. manifest.json
    m_path = ROOT / "frontend/manifest.json"
    if not m_path.exists():
        fail("Missing frontend/manifest.json")
    manifest = json.loads(m_path.read_text(encoding="utf-8"))
    if manifest.get("theme_color") != "#6D1838" or manifest.get("background_color") != "#2E0918":
        fail("manifest.json theme/background colors do not match brand palette")
    if manifest.get("dir") != "rtl" or not manifest.get("icons") or not manifest.get("shortcuts"):
        fail("manifest.json missing rtl dir, icons, or shortcuts")

    # 2. SVG icon
    svg_path = ROOT / "frontend/assets/icon-vlaas.svg"
    if not svg_path.exists():
        fail("Missing frontend/assets/icon-vlaas.svg")
    svg_txt = svg_path.read_text(encoding="utf-8")
    if "<svg" not in svg_txt.lower():
        fail("Invalid SVG icon")
    for hx in re.findall(r"#[0-9A-Fa-f]{6}\b", svg_txt):
        if hx.upper() not in ALLOWED_HEX:
            fail(f"Off-brand hex {hx} in icon-vlaas.svg")

    # 3. sw.js
    sw_path = ROOT / "frontend/sw.js"
    if not sw_path.exists():
        fail("Missing frontend/sw.js")
    r = subprocess.run(["node", "--check", str(sw_path)], capture_output=True, text=True)
    if r.returncode != 0:
        fail(f"node --check failed on sw.js: {r.stderr}")
    sw_txt = sw_path.read_text(encoding="utf-8")
    if "index.html" not in sw_txt or "modules/lab-hall.html" not in sw_txt:
        fail("sw.js must precache index.html and modules/lab-hall.html")

    # 4. index.html
    idx_txt = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    if "manifest.json" not in idx_txt or "sw.js" not in idx_txt:
        fail("frontend/index.html must reference manifest.json and sw.js")

    # 5. lab-hall.html R09 block + mobile CSS + node --check
    hall_txt = (ROOT / "frontend/modules/lab-hall.html").read_text(encoding="utf-8")
    sm = re.search(r'<script\s+id="vlaas-v6-r09-pwa-perf-js"[^>]*>(.*?)</script>', hall_txt, re.S)
    if not sm:
        fail('Missing <script id="vlaas-v6-r09-pwa-perf-js">')
    r09_body = sm.group(1)
    for tok in ["VLAAS_V6_R09_START", "VLAAS_V6_R09_END", "VLaaSPerfGovernor"]:
        if tok not in r09_body:
            fail(f"Missing {tok} in R09 script block")
    if 'id="vlaas-v6-r09-mobile-css"' not in hall_txt:
        fail('Missing <style id="vlaas-v6-r09-mobile-css"> in lab-hall.html')
    for hx in re.findall(r"#[0-9A-Fa-f]{6}\b", r09_body):
        if hx.upper() not in ALLOWED_HEX:
            fail(f"Off-brand hex {hx} in R09 script block")
    if re.search(r"https?://", r09_body, re.I):
        fail("External URL found in R09 script block")

    checked = 0
    with tempfile.TemporaryDirectory() as td:
        for idx, m in enumerate(re.finditer(r"<script([^>]*)>(.*?)</script>", hall_txt, re.S | re.I)):
            attrs = m.group(1).lower()
            body = m.group(2)
            if "src=" in attrs or "importmap" in attrs or not body.strip():
                continue
            ext = ".mjs" if 'type="module"' in attrs or "type='module'" in attrs else ".js"
            f = Path(td) / f"s_{idx}{ext}"
            f.write_text(body, encoding="utf-8")
            rc = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
            if rc.returncode != 0:
                fail(f"node --check failed on script #{idx}: {rc.stderr}")
            checked += 1

    # 6. docs/QA_AUDIT_v6.md
    audit_path = ROOT / "docs/QA_AUDIT_v6.md"
    if not audit_path.exists() or audit_path.stat().st_size < 200:
        fail("Missing or empty docs/QA_AUDIT_v6.md")

    print(f"[PASS] Round 09 QA Gate: manifest.json, icon-vlaas.svg, sw.js, FPS Governor, Mobile RTL CSS, QA_AUDIT_v6.md & {checked} inline scripts verified (0 errors, 0 palette violations).")


if __name__ == "__main__":
    main()
