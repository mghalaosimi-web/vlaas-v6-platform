"""
M.GH.AL | VLaaS v6.0 — Python FastAPI Cloud Backend + Live WebSocket Telemetry
Authors: Mohammad Ghaleb Alaosimi & Arafat Al-Kamil
Institution: Al-Manar College for Science & Technology
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import math
import os
import secrets
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Header, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

JWT_SECRET = os.getenv("VLAAS_JWT_SECRET", "dev-local-ephemeral-secret-change-in-prod")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]

app = FastAPI(
    title="M.GH.AL | VLaaS v6.0 FastAPI Cloud Backend",
    version="6.0.0",
    description="REST API + Real-Time WebSocket Telemetry for Al-Manar College 3D Virtual Cloud Labs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS if "*" not in CORS_ORIGINS else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

START_TIME = time.time()


def _b64u_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64u_decode(data: str) -> bytes:
    pad = "=" * ((4 - len(data) % 4) % 4)
    return base64.urlsafe_b64decode(data + pad)


def sign_jwt(payload: Dict[str, Any], ttl_seconds: int = 28800) -> str:
    now = int(time.time())
    header = _b64u_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    body = _b64u_encode(json.dumps({**payload, "iat": now, "exp": now + ttl_seconds}, separators=(",", ":")).encode())
    sig = _b64u_encode(hmac.new(JWT_SECRET.encode(), f"{header}.{body}".encode(), hashlib.sha256).digest())
    return f"{header}.{body}.{sig}"


def verify_jwt(token: str) -> Optional[Dict[str, Any]]:
    parts = token.split(".")
    if len(parts) != 3:
        return None
    header, body, sig = parts
    expected = _b64u_encode(hmac.new(JWT_SECRET.encode(), f"{header}.{body}".encode(), hashlib.sha256).digest())
    if not hmac.compare_digest(sig, expected):
        return None
    claims = json.loads(_b64u_decode(body).decode("utf-8"))
    if claims.get("exp", 0) < int(time.time()):
        return None
    return claims


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


DEMO_USERS = [
    {"id": "usr-01", "email": "m.gh.alaosimi@almanar.edu.ye", "name": "Mohammad Ghaleb Alaosimi", "role": "admin"},
    {"id": "usr-02", "email": "arafat.alkamil@almanar.edu.ye", "name": "Arafat Al-Kamil", "role": "instructor"},
    {"id": "usr-03", "email": "student.demo@almanar.edu.ye", "name": "Al-Manar Student", "role": "student"},
]

LAB_CATALOG = [
    {"id": "lab-k3s-net", "title": "k3s Cluster & Network Policy", "image": "vlaas/k3s-lab:6.0", "cpu": "2 vCPU", "ram": "4 GiB", "ttlMin": 90},
    {"id": "lab-dfir-soc", "title": "DFIR & SOC Incident Response", "image": "vlaas/dfir-soc:6.0", "cpu": "4 vCPU", "ram": "8 GiB", "ttlMin": 120},
    {"id": "lab-linux-os", "title": "Linux Kernel & Shell Hardening", "image": "vlaas/linux-os:6.0", "cpu": "2 vCPU", "ram": "2 GiB", "ttlMin": 60},
    {"id": "lab-ai-gpu", "title": "AI Inference & CUDA Sandbox", "image": "vlaas/ai-sandbox:6.0", "cpu": "4 vCPU", "ram": "12 GiB", "ttlMin": 90},
]

ACTIVE_PODS: List[Dict[str, Any]] = [
    {"podId": "pod-mghal-01", "labId": "lab-k3s-net", "owner": "m.gh.alaosimi@almanar.edu.ye", "node": "RACK-01-B02", "status": "Running", "createdAt": utc_now()},
    {"podId": "pod-arafat-02", "labId": "lab-dfir-soc", "owner": "arafat.alkamil@almanar.edu.ye", "node": "RACK-03-B01", "status": "Running", "createdAt": utc_now()},
]

NOC_EVENTS: List[Dict[str, Any]] = [
    {"id": "noc-1001", "ts": utc_now(), "severity": "INFO", "source": "CRAC-01", "message": "Cold aisle stable at 19.4C / 44% RH"},
    {"id": "noc-1002", "ts": utc_now(), "severity": "INFO", "source": "UPS-A", "message": "Online double-conversion 230V / 4.8kW nominal"},
]


def build_cluster_snapshot() -> Dict[str, Any]:
    now = time.time()
    racks = []
    for idx in range(8):
        n = idx + 1
        temp = round(34.2 + (idx % 4) * 2.1 + math.sin(now / 6.0 + idx) * 0.8, 1)
        racks.append(
            {
                "id": f"RACK-0{n}",
                "serial": f"MGHAL-R0{n}-2026",
                "status": "WARN" if temp > 45 else "ONLINE",
                "tempC": temp,
                "powerWatts": 540 + (idx % 3) * 65,
                "cpuLoadPct": min(96, 38 + (idx * 7) % 45),
                "bladesOnline": 4,
                "bladesTotal": 4,
            }
        )
    return {
        "cluster": "almanar-vlaas-k3s-prod",
        "region": "al-mukalla-edge-01",
        "timestamp": utc_now(),
        "power": {
            "upsA": {"volts": 230, "loadKw": 4.8, "batteryPct": 100},
            "upsB": {"volts": 230, "loadKw": 4.6, "batteryPct": 100},
        },
        "cooling": {"crac01SupplyC": 19.4, "crac02ReturnC": 26.8, "humidityPct": 44},
        "racks": racks,
        "activePodCount": len(ACTIVE_PODS),
    }


class LoginRequest(BaseModel):
    email: str = "student.demo@almanar.edu.ye"


class LaunchLabRequest(BaseModel):
    labId: str = "lab-k3s-net"
    studentEmail: str = "student.demo@almanar.edu.ye"


class GradeVerifyRequest(BaseModel):
    studentId: str = "MGHAL-STU-01"
    labId: str = "lab-k3s-net"
    artifactPayload: str = Field(default="")
    expectedHash: Optional[str] = None


class NocEventRequest(BaseModel):
    severity: str = "INFO"
    source: str = "LAB-HALL"
    message: str = "Telemetry event recorded"


@app.get("/api/v1/health")
def health() -> Dict[str, Any]:
    return {
        "ok": True,
        "service": "vlaas-v6-fastapi",
        "version": "6.0.0",
        "mode": "ONLINE",
        "uptimeSec": int(time.time() - START_TIME),
        "timestamp": utc_now(),
    }


@app.post("/api/v1/auth/login")
def login(body: LoginRequest) -> Dict[str, Any]:
    email = body.email.lower().strip()
    user = next((u for u in DEMO_USERS if u["email"] == email), None) or {
        "id": f"usr-{secrets.token_hex(3)}",
        "email": email,
        "name": email.split("@")[0],
        "role": "student",
    }
    token = sign_jwt({"sub": user["id"], "email": user["email"], "name": user["name"], "role": user["role"]})
    return {"ok": True, "token": token, "user": user}


@app.get("/api/v1/auth/me")
def me(authorization: Optional[str] = Header(default=None)) -> Dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    claims = verify_jwt(authorization[7:].strip())
    if not claims:
        raise HTTPException(status_code=401, detail="Invalid or expired JWT")
    return {"ok": True, "user": claims}


@app.get("/api/v1/cluster/nodes")
def cluster_nodes() -> Dict[str, Any]:
    return {"ok": True, **build_cluster_snapshot()}


@app.get("/api/v1/labs")
def list_labs() -> Dict[str, Any]:
    return {"ok": True, "catalog": LAB_CATALOG, "activePods": ACTIVE_PODS}


@app.post("/api/v1/labs/launch", status_code=201)
def launch_lab(body: LaunchLabRequest) -> Dict[str, Any]:
    tpl = next((l for l in LAB_CATALOG if l["id"] == body.labId), LAB_CATALOG[0])
    pod = {
        "podId": f"pod-{secrets.token_hex(3)}",
        "labId": tpl["id"],
        "title": tpl["title"],
        "image": tpl["image"],
        "owner": body.studentEmail,
        "node": f"RACK-0{(len(ACTIVE_PODS) % 8) + 1}-B0{(len(ACTIVE_PODS) % 4) + 1}",
        "status": "Running",
        "kedaScaled": True,
        "createdAt": utc_now(),
    }
    ACTIVE_PODS.insert(0, pod)
    del ACTIVE_PODS[50:]
    return {"ok": True, "pod": pod}


@app.post("/api/v1/grade/verify")
def verify_grade(body: GradeVerifyRequest) -> Dict[str, Any]:
    canonical = f"{body.studentId}|{body.labId}|{body.artifactPayload.strip()}"
    digest = hashlib.sha256(canonical.encode("utf-8")).hexdigest()
    verified = True if not body.expectedHash else digest.lower() == body.expectedHash.lower()
    return {
        "ok": True,
        "algorithm": "SHA-256",
        "studentId": body.studentId,
        "labId": body.labId,
        "sha256": digest,
        "verified": verified,
        "score": 100 if verified else 0,
        "gradedAt": utc_now(),
    }


@app.get("/api/v1/noc/events")
def get_noc_events() -> Dict[str, Any]:
    return {"ok": True, "count": len(NOC_EVENTS), "events": NOC_EVENTS}


@app.post("/api/v1/noc/events", status_code=201)
def post_noc_event(body: NocEventRequest) -> Dict[str, Any]:
    evt = {
        "id": f"noc-{int(time.time() * 1000)}",
        "ts": utc_now(),
        "severity": body.severity.upper(),
        "source": body.source,
        "message": body.message,
    }
    NOC_EVENTS.insert(0, evt)
    del NOC_EVENTS[200:]
    return {"ok": True, "event": evt}


@app.websocket("/ws/telemetry")
async def ws_telemetry(websocket: WebSocket) -> None:
    await websocket.accept()
    try:
        while True:
            await websocket.send_json({"type": "telemetry", "data": build_cluster_snapshot()})
            await asyncio.sleep(2.0)
    except WebSocketDisconnect:
        return
