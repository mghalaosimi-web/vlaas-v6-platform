#!/usr/bin/env python3
"""
VLaaS v6.0 — Round 06 QA Gate: Cloud Backend API, WebSocket, SQL Schema, Cloud Bridge & Secrets Audit
"""

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    "backend/node-api/package.json",
    "backend/node-api/server.js",
    "backend/node-api/Dockerfile",
    "backend/fastapi-api/requirements.txt",
    "backend/fastapi-api/main.py",
    "backend/fastapi-api/Dockerfile",
    "infra/db/schema.sql",
    "infra/db/seed.sql",
    "frontend/js/cloud-bridge.js",
    ".env.example",
]

REQUIRED_ENDPOINTS = [
    "/api/v1/health",
    "/api/v1/auth/login",
    "/api/v1/auth/me",
    "/api/v1/cluster/nodes",
    "/api/v1/labs/launch",
    "/api/v1/grade/verify",
    "/api/v1/noc/events",
]

REQUIRED_SQL_TABLES = [
    "users",
    "lab_templates",
    "lab_pods",
    "grade_submissions",
    "cyber_audit_logs",
    "noc_maintenance_logs",
]

SECRET_PATTERNS = [
    re.compile(r"AIza[0-9A-Za-z\-_]{20,}"),
    re.compile(r"sk-[0-9A-Za-z]{20,}"),
    re.compile(r"ghp_[0-9A-Za-z]{20,}"),
    re.compile(r"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9\-_]{10,}\.[A-Za-z0-9\-_]{10,}"),
]

ALLOWED_HEX = {
    "#6D1838", "#4B0F26", "#2E0918", "#F5F0E6", "#FFFDF9", "#C5A15A", "#E6D1A1", "#8B6F36"
}


def fail(msg: str):
    print(f"[FAIL] {msg}")
    sys.exit(1)


def main():
    # 1. File existence
    for rel in REQUIRED_FILES:
        p = ROOT / rel
        if not p.exists() or p.stat().st_size < 40:
            fail(f"Missing or empty required file: {rel}")

    # 2. JS syntax checks via node --check
    for js_rel in ["backend/node-api/server.js", "frontend/js/cloud-bridge.js"]:
        r = subprocess.run(["node", "--check", str(ROOT / js_rel)], capture_output=True, text=True)
        if r.returncode != 0:
            fail(f"node --check failed on {js_rel}: {r.stderr}")

    # 3. Python syntax check via py_compile
    r = subprocess.run([sys.executable, "-m", "py_compile", str(ROOT / "backend/fastapi-api/main.py")], capture_output=True, text=True)
    if r.returncode != 0:
        fail(f"py_compile failed on backend/fastapi-api/main.py: {r.stderr}")

    # 4. REST + WebSocket contract parity
    node_txt = (ROOT / "backend/node-api/server.js").read_text(encoding="utf-8")
    fast_txt = (ROOT / "backend/fastapi-api/main.py").read_text(encoding="utf-8")
    bridge_txt = (ROOT / "frontend/js/cloud-bridge.js").read_text(encoding="utf-8")

    for ep in REQUIRED_ENDPOINTS:
        if ep not in node_txt:
            fail(f"Endpoint missing in Node API: {ep}")
        if ep not in fast_txt:
            fail(f"Endpoint missing in FastAPI: {ep}")

    if "/ws/telemetry" not in fast_txt or "/ws/telemetry" not in bridge_txt:
        fail("WebSocket /ws/telemetry contract missing in FastAPI or cloud-bridge.js")

    for ep in ["/api/v1/health", "/api/v1/cluster/nodes", "/api/v1/labs/launch", "/api/v1/grade/verify", "/api/v1/noc/events"]:
        if ep not in bridge_txt:
            fail(f"Frontend cloud-bridge.js missing aligned route: {ep}")

    # 5. SQL schema & seed verification
    schema_txt = (ROOT / "infra/db/schema.sql").read_text(encoding="utf-8")
    seed_txt = (ROOT / "infra/db/seed.sql").read_text(encoding="utf-8")
    for tbl in REQUIRED_SQL_TABLES:
        if f"CREATE TABLE IF NOT EXISTS {tbl}" not in schema_txt:
            fail(f"Missing idempotent table definition: {tbl}")
    if "ON CONFLICT" not in seed_txt:
        fail("seed.sql must be idempotent with ON CONFLICT DO NOTHING")

    # 6. Secret scan across all R06 files
    for rel in REQUIRED_FILES:
        txt = (ROOT / rel).read_text(encoding="utf-8")
        for pat in SECRET_PATTERNS:
            if pat.search(txt):
                fail(f"Potential hardcoded secret detected in {rel}")

    # 7. Brand palette check on cloud-bridge.js
    for hx in re.findall(r"#[0-9A-Fa-f]{6}\b", bridge_txt):
        if hx.upper() not in ALLOWED_HEX:
            fail(f"Off-brand hex color {hx} in frontend/js/cloud-bridge.js")

    # 8. Frontend wiring check
    idx_txt = (ROOT / "frontend/index.html").read_text(encoding="utf-8")
    hall_txt = (ROOT / "frontend/modules/lab-hall.html").read_text(encoding="utf-8")
    if "./js/cloud-bridge.js" not in idx_txt:
        fail("frontend/index.html does not load ./js/cloud-bridge.js")
    if "../js/cloud-bridge.js" not in hall_txt:
        fail("frontend/modules/lab-hall.html does not load ../js/cloud-bridge.js")

    print("[PASS] Round 06 QA Gate: 10 files verified, node --check & py_compile PASS, REST/WS contracts aligned, 6 SQL tables verified, 0 secrets, 0 palette violations.")


if __name__ == "__main__":
    main()
