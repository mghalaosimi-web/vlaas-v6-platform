#!/usr/bin/env python3
"""
VLaaS v6.0 — Round 08 QA Gate: GitHub Actions CI/CD, Governance Templates, YAML Syntax & Secrets Audit
"""

import re
import sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    ".github/workflows/ci-qa.yml",
    ".github/workflows/deploy-pages.yml",
    ".github/ISSUE_TEMPLATE/bug_report.yml",
    ".github/ISSUE_TEMPLATE/feature_request.yml",
    ".github/ISSUE_TEMPLATE/config.yml",
    ".github/PULL_REQUEST_TEMPLATE.md",
    "SECURITY.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "LICENSE",
    "docs/CLOUD_DEPLOYMENT_GUIDE.md",
]

SECRET_PATTERNS = [
    re.compile(r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b"),
    re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b"),
    re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
    re.compile(r"\bsk-[A-Za-z0-9]{24,}\b"),
    re.compile(r"-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----"),
]


def fail(msg: str):
    print(f"[FAIL] {msg}")
    sys.exit(1)


def main():
    # 1. File existence
    for rel in REQUIRED_FILES:
        p = ROOT / rel
        if not p.exists() or p.stat().st_size < 40:
            fail(f"Missing or empty R08 file: {rel}")

    # 2. Parse all YAML files under .github/ + render.yaml + docker-compose.yml
    yaml_files = sorted((ROOT / ".github").rglob("*.yml")) + sorted((ROOT / ".github").rglob("*.yaml"))
    for extra in ["render.yaml", "docker-compose.yml"]:
        ep = ROOT / extra
        if ep.exists():
            yaml_files.append(ep)

    parsed = {}
    for yf in yaml_files:
        rel = yf.relative_to(ROOT).as_posix()
        try:
            parsed[rel] = yaml.safe_load(yf.read_text(encoding="utf-8"))
        except yaml.YAMLError as exc:
            fail(f"Invalid YAML in {rel}: {exc}")

    # 3. Validate ci-qa.yml
    ci_txt = (ROOT / ".github/workflows/ci-qa.yml").read_text(encoding="utf-8")
    ci_doc = parsed.get(".github/workflows/ci-qa.yml") or {}
    if "permissions" not in ci_doc:
        fail("ci-qa.yml missing top-level permissions")
    for s in ["verify_r06_backend.py", "verify_r07_living_minimap.py", "verify_r08_devops.py"]:
        if s not in ci_txt:
            fail(f"ci-qa.yml does not invoke {s}")

    # 4. Validate deploy-pages.yml
    dp_doc = parsed.get(".github/workflows/deploy-pages.yml") or {}
    perms = dp_doc.get("permissions") or {}
    if perms.get("pages") != "write" or perms.get("id-token") != "write":
        fail("deploy-pages.yml must declare pages: write and id-token: write")
    dp_txt = (ROOT / ".github/workflows/deploy-pages.yml").read_text(encoding="utf-8")
    if "./frontend" not in dp_txt and "path: frontend" not in dp_txt:
        fail("deploy-pages.yml must publish ./frontend")

    # 5. Official attribution
    for rel in ["LICENSE", "docs/CLOUD_DEPLOYMENT_GUIDE.md"]:
        txt = (ROOT / rel).read_text(encoding="utf-8")
        for nm in ["Mohammad Ghaleb Alaosimi", "Arafat Al-Kamil"]:
            if nm not in txt:
                fail(f"Missing official attribution '{nm}' in {rel}")

    # 6. Secret scan
    for rel in REQUIRED_FILES:
        txt = (ROOT / rel).read_text(encoding="utf-8")
        for pat in SECRET_PATTERNS:
            if pat.search(txt):
                fail(f"Potential secret detected in {rel}")

    print(f"[PASS] Round 08 QA Gate: {len(REQUIRED_FILES)} files verified, {len(yaml_files)} YAML files parsed cleanly, CI/Pages workflows & attribution verified, 0 secrets.")


if __name__ == "__main__":
    main()
