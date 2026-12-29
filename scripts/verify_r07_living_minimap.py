#!/usr/bin/env python3
"""
VLaaS v6.0 — Round 07 QA Gate: Living Team Attribution, 2 New Scenarios, 2D Mini-Map,
Smart Camera Focus, Golden Dust Motes & Procedural Spatial Audio
"""

import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "frontend/modules/lab-hall.html"

ALLOWED_HEX = {
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6", "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36"
}

REQUIRED_TOKENS = [
    "VLAAS_V6_R07_START",
    "VLAAS_V6_R07_END",
    "محمد غالب العصيمي",
    "عرفات الكامل",
    "كلية المنار للعلوم والتكنولوجيا",
    "cloud_cicd",
    "ai_gpu",
    "VLaaSMiniMap",
    "VLaaSCamDirector",
    "VLaaSSpatialFX",
    "vlaas:dialogue-line",
    "تتبع الكاميرا",
    "خريطة المعمل",
    "StereoPannerNode",
    "AudioContext",
    "THREE.Points",
]


def fail(msg: str):
    print(f"[FAIL] {msg}")
    sys.exit(1)


def main():
    if not TARGET.exists():
        fail(f"Missing target: {TARGET}")
    html = TARGET.read_text(encoding="utf-8")

    m = re.search(r'<script\s+id="vlaas-v6-r07-living-js"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        fail('Missing <script id="vlaas-v6-r07-living-js"> block')
    r07_block = m.group(1)

    for tok in REQUIRED_TOKENS:
        if tok not in r07_block:
            fail(f"Missing required token in R07 block: {tok}")

    # Palette audit on R07 block
    for hx in re.findall(r"#[0-9A-Fa-f]{6}\b", r07_block):
        if hx.upper() not in ALLOWED_HEX:
            fail(f"Off-brand hex color in R07 block: {hx}")

    # Zero external URLs in R07 block
    if re.search(r"https?://", r07_block, re.I):
        fail("External http(s):// URL found inside R07 block")

    # node --check on ALL inline scripts in lab-hall.html
    scripts = list(re.finditer(r"<script([^>]*)>(.*?)</script>", html, re.S | re.I))
    checked = 0
    with tempfile.TemporaryDirectory() as td:
        for idx, sm in enumerate(scripts):
            attrs = sm.group(1).lower()
            body = sm.group(2)
            if "src=" in attrs or "importmap" in attrs or not body.strip():
                continue
            ext = ".mjs" if 'type="module"' in attrs or "type='module'" in attrs else ".js"
            f = Path(td) / f"s_{idx}{ext}"
            f.write_text(body, encoding="utf-8")
            r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
            if r.returncode != 0:
                fail(f"node --check failed on script #{idx}: {r.stderr}")
            checked += 1

    print(f"[PASS] Round 07 QA Gate: R07 block verified ({len(REQUIRED_TOKENS)}/{len(REQUIRED_TOKENS)} tokens), {checked} inline scripts passed node --check, 0 external URLs, 0 palette violations.")


if __name__ == "__main__":
    main()
