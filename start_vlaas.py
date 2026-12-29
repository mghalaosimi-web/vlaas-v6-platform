#!/usr/bin/env python3
"""
M.GH.AL | VLaaS v6.0 — Zero-Dependency Local Desktop HTTP Server
Authors: Mohammad Ghaleb Alaosimi & Arafat Al-Kamil
Institution: Al-Manar College for Science & Technology
"""
import argparse
import functools
import http.server
import mimetypes
import socketserver
import sys
import threading
import webbrowser
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

EXPLICIT_MIME = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".wasm": "application/wasm",
    ".woff2": "font/woff2",
}


class VLaaSRequestHandler(http.server.SimpleHTTPRequestHandler):
    def guess_type(self, path: str) -> str:
        ext = Path(path).suffix.lower()
        if ext in EXPLICIT_MIME:
            return EXPLICIT_MIME[ext]
        guessed, _ = mimetypes.guess_type(path)
        return guessed or "application/octet-stream"

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        sys.stdout.write(f"[VLaaS v6.0] {self.address_string()} - {format % args}\n")
        sys.stdout.flush()


class ReusableThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def bind_server(host: str, start_port: int, end_port: int):
    handler = functools.partial(VLaaSRequestHandler, directory=str(FRONTEND_DIR))
    last_err = None
    for port in range(start_port, end_port + 1):
        try:
            return ReusableThreadingHTTPServer((host, port), handler), port
        except OSError as err:
            last_err = err
    raise RuntimeError(f"Could not bind any port in range {start_port}-{end_port}: {last_err}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Launch M.GH.AL | VLaaS v6.0 Offline Desktop Server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8080, help="Starting port (default: 8080)")
    parser.add_argument("--no-browser", action="store_true", help="Do not auto-open the web browser")
    args = parser.parse_args()

    if not FRONTEND_DIR.is_dir():
        print(f"ERROR: frontend directory not found at {FRONTEND_DIR}", file=sys.stderr)
        return 1

    server, port = bind_server(args.host, args.port, args.port + 19)
    url = f"http://{args.host}:{port}/index.html"

    print("=" * 64)
    print("  M.GH.AL | VLaaS v6.0 — Living 3D AI Cloud Lab (Offline Ready)")
    print("  Al-Manar College for Science & Technology")
    print(f"  Serving : {FRONTEND_DIR}")
    print(f"  URL     : {url}")
    print("  Stop    : Press Ctrl+C")
    print("=" * 64)

    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[VLaaS v6.0] Shutting down cleanly...")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
