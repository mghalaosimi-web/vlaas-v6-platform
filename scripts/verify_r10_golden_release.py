#!/usr/bin/env python3
"""
Round 10 Golden Release Smoke Test & Final QA Gate for M.GH.AL | VLaaS v6.0
Verifies:
1. Live ephemeral HTTP server serving frontend/ (HTTP 200 + strict Content-Type MIME checks)
2. Python syntax (py_compile) across start_vlaas.py, FastAPI backend, and all QA scripts
3. Node.js syntax (node --check) across Node API, cloud-bridge.js, and sw.js
4. Presence of all Golden Release deliverables & desktop launchers
5. Zero hardcoded secrets in release scripts and docs
"""
import functools
import http.server
import py_compile
import re
import socketserver
import subprocess
import sys
import threading
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
FRONTEND = REPO / "frontend"

EXPLICIT_MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
}


class SmokeHandler(http.server.SimpleHTTPRequestHandler):
    def guess_type(self, path: str) -> str:
        ext = Path(path).suffix.lower()
        return EXPLICIT_MIME.get(ext, super().guess_type(path))

    def log_message(self, format, *args):
        pass


class EphemeralServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def check_http_smoke() -> list[str]:
    errors = []
    handler = functools.partial(SmokeHandler, directory=str(FRONTEND))
    server = EphemeralServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    targets = [
        ("/index.html", "text/html"),
        ("/manifest.json", "application/json"),
        ("/sw.js", "application/javascript"),
        ("/assets/icon-vlaas.svg", "image/svg+xml"),
        ("/js/cloud-bridge.js", "application/javascript"),
    ]
    for mod in sorted((FRONTEND / "modules").glob("*.html")):
        targets.append((f"/modules/{mod.name}", "text/html"))

    vendor_three = FRONTEND / "vendor" / "three"
    if vendor_three.is_dir():
        for jsf in sorted(vendor_three.rglob("*.js")):
            rel = jsf.relative_to(FRONTEND).as_posix()
            targets.append((f"/{rel}", "application/javascript"))

    try:
        for route, expected_ct in targets:
            url = f"http://127.0.0.1:{port}{route}"
            try:
                with urllib.request.urlopen(url, timeout=5) as resp:
                    status = resp.status
                    ctype = resp.headers.get("Content-Type", "")
                    body = resp.read()
                    if status != 200:
                        errors.append(f"HTTP {status} on {route}")
                    if expected_ct not in ctype:
                        errors.append(f"MIME mismatch on {route}: got '{ctype}', expected '{expected_ct}'")
                    if len(body) == 0:
                        errors.append(f"Empty body on {route}")
            except Exception as exc:
                errors.append(f"Request failed for {route}: {exc}")
    finally:
        server.shutdown()
        server.server_close()

    print(f"[R10 HTTP Smoke] Verified {len(targets)} endpoints on 127.0.0.1:{port}")
    return errors


def check_syntax() -> list[str]:
    errors = []
    py_files = [
        REPO / "start_vlaas.py",
        REPO / "backend" / "fastapi-api" / "main.py",
        *sorted((REPO / "scripts").glob("verify_*.py")),
    ]
    for pf in py_files:
        try:
            py_compile.compile(str(pf), doraise=True)
        except Exception as exc:
            errors.append(f"py_compile failed for {pf.relative_to(REPO)}: {exc}")

    js_files = [
        REPO / "backend" / "node-api" / "server.js",
        REPO / "frontend" / "js" / "cloud-bridge.js",
        REPO / "frontend" / "sw.js",
    ]
    for jf in js_files:
        res = subprocess.run(["node", "--check", str(jf)], capture_output=True, text=True)
        if res.returncode != 0:
            errors.append(f"node --check failed for {jf.relative_to(REPO)}: {res.stderr.strip()}")

    print(f"[R10 Syntax] Verified {len(py_files)} Python files & {len(js_files)} JS files")
    return errors


def check_release_files_and_secrets() -> list[str]:
    errors = []
    required = [
        "start_vlaas.py",
        "START_VLAAS_WINDOWS.bat",
        "start_vlaas_mac_linux.sh",
        "أمر_التشغيل_للترمنال.txt",
        "GITHUB_UPLOAD_COMMANDS.txt",
        "README.md",
        "LICENSE",
        "SECURITY.md",
        ".github/workflows/ci-qa.yml",
        ".github/workflows/deploy-pages.yml",
    ]
    for rel in required:
        p = REPO / rel
        if not p.is_file() or p.stat().st_size == 0:
            errors.append(f"Missing or empty release file: {rel}")

    secret_patterns = [
        re.compile(r"AIza[0-9A-Za-z\-_]{35}"),
        re.compile(r"ghp_[0-9A-Za-z]{36}"),
        re.compile(r"sk-[0-9A-Za-z]{32,}"),
        re.compile(r"-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    ]
    scanned = 0
    for f in REPO.rglob("*"):
        if not f.is_file() or "__pycache__" in f.parts or f.suffix.lower() in {".png", ".jpg", ".zip", ".wasm"}:
            continue
        scanned += 1
        txt = f.read_text(encoding="utf-8", errors="ignore")
        for pat in secret_patterns:
            if pat.search(txt):
                errors.append(f"Potential secret detected in {f.relative_to(REPO)}")
                break

    print(f"[R10 Release & Security] Verified {len(required)} release files & secret-scanned {scanned} files")
    return errors


def main() -> int:
    all_errors = []
    all_errors.extend(check_http_smoke())
    all_errors.extend(check_syntax())
    all_errors.extend(check_release_files_and_secrets())

    if all_errors:
        print("R10 GOLDEN RELEASE QA FAILED:", file=sys.stderr)
        for e in all_errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("PASS: Round 10 Golden Release QA Gate (HTTP 200 + MIME + Syntax + Security = 100%)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
