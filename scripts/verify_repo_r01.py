#!/usr/bin/env python3
"""M.GH.AL | VLaaS v6.0 — Round 01 Automated Repo & Config QA Gate."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    import yaml
    HAS_YAML = True
except ImportError:
    yaml = None
    HAS_YAML = False

ROOT = Path(__file__).resolve().parent.parent

REQ_FILES = [
    "README.md", "LICENSE", ".gitignore", ".editorconfig", "package.json",
    "start_vlaas.py", "vercel.json", "netlify.toml", "render.yaml",
    "Dockerfile", "docker-compose.yml", ".env.example",
    "infra/nginx/default.conf", "docs/ARCHITECTURE_OVERVIEW.md",
    "frontend/index.html", "frontend/vendor/three/three.module.js",
    "infra/k8s/00-namespace.yaml", "infra/k8s/01-vlaas-frontend-deploy.yaml",
    "infra/k8s/02-keda-scaledobject.yaml", "infra/k8s/03-cyber-networkpolicy.yaml",
    "infra/k8s/04-local-registry.yaml",
]

SECRET_PATTERNS = [
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"\bgh[pousr]_[A-Za-z0-9_]{36,}\b"),
    re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b"),
    re.compile(r"\bsk-(?:proj-)?[A-Za-z0-9\-_]{24,}\b"),
]

SCRIPT_RE = re.compile(r"<script([^>]*)>(.*?)</script>", re.S | re.I)

errors = []

# 1. Structure
for rel in REQ_FILES:
    p = ROOT / rel
    if not p.is_file() or p.stat().st_size == 0:
        errors.append(f"Missing/empty required file: {rel}")
mods = sorted((ROOT / "frontend/modules").glob("*.html"))
if len(mods) < 6:
    errors.append(f"Expected >= 6 frontend modules, found {len(mods)}")

# 2. JSON validation
for jf in ["package.json", "vercel.json"]:
    try:
        json.loads((ROOT / jf).read_text(encoding="utf-8"))
    except Exception as e:
        errors.append(f"Invalid JSON {jf}: {e}")

# 3. YAML validation
yaml_files = [ROOT / "render.yaml", ROOT / "docker-compose.yml"] + sorted((ROOT / "infra/k8s").glob("*.yaml"))
for yf in yaml_files:
    txt = yf.read_text(encoding="utf-8")
    if HAS_YAML:
        try:
            docs = [d for d in yaml.safe_load_all(txt) if d is not None]
            if not docs:
                errors.append(f"Empty YAML: {yf.relative_to(ROOT)}")
        except Exception as e:
            errors.append(f"Invalid YAML {yf.relative_to(ROOT)}: {e}")
    else:
        if "\t" in txt:
            errors.append(f"Tab indentation in YAML: {yf.relative_to(ROOT)}")

# 4. Inline JS + Importmap check
node = shutil.which("node")
html_targets = [ROOT / "frontend/index.html"] + mods
scripts_checked = 0
importmaps_checked = 0
for hp in html_targets:
    txt = hp.read_text(encoding="utf-8")
    for m in SCRIPT_RE.finditer(txt):
        attrs, body = m.group(1).lower(), m.group(2)
        if "src=" in attrs or not body.strip():
            continue
        if "importmap" in attrs:
            try:
                json.loads(body)
                importmaps_checked += 1
            except Exception as e:
                errors.append(f"Invalid importmap in {hp.name}: {e}")
            continue
        if node:
            ext = ".mjs" if "module" in attrs else ".js"
            with tempfile.NamedTemporaryFile("w", suffix=ext, delete=False, encoding="utf-8") as tf:
                tf.write(body)
                tp = tf.name
            res = subprocess.run([node, "--check", tp], capture_output=True, text=True)
            os.unlink(tp)
            if res.returncode != 0:
                errors.append(f"JS syntax error in {hp.name}: {res.stderr.strip()}")
            else:
                scripts_checked += 1

# 5. Secret leak scan
files_scanned = 0
for p in sorted(ROOT.rglob("*")):
    if not p.is_file() or p.resolve() == Path(__file__).resolve():
        continue
    rel = p.relative_to(ROOT).as_posix()
    if rel.startswith("frontend/vendor/"):
        continue
    try:
        txt = p.read_text(encoding="utf-8")
    except Exception:
        continue
    files_scanned += 1
    for pat in SECRET_PATTERNS:
        if pat.search(txt):
            errors.append(f"Potential secret detected in {rel}")

print("=======================================================")
print("M.GH.AL | VLaaS v6.0 — Round 01 QA Verification Report")
print("=======================================================")
print(f"Required files checked : {len(REQ_FILES)} + {len(mods)} modules")
print(f"YAML files validated   : {len(yaml_files)} (PyYAML={HAS_YAML})")
print(f"Inline JS checked      : {scripts_checked} scripts, {importmaps_checked} importmaps")
print(f"Files secret-scanned   : {files_scanned}")
print(f"Errors                 : {len(errors)}")
for e in errors:
    print("  [FAIL]", e)
print("RESULT:", "100% PASS" if not errors else "FAIL")
sys.exit(0 if not errors else 1)
