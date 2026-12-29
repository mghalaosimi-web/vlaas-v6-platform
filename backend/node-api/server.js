'use strict';

/**
 * M.GH.AL | VLaaS v6.0 — Node.js / Express Cloud Backend API
 * Authors: Mohammad Ghaleb Alaosimi & Arafat Al-Kamil
 * Institution: Al-Manar College for Science & Technology
 * Stack: Express 4 + CORS + Zero-Dep HS256 JWT (node:crypto) + SHA-256 Autograder
 */

const crypto = require('node:crypto');
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = Number(process.env.PORT || process.env.NODE_API_PORT || 8080);
const JWT_SECRET = process.env.VLAAS_JWT_SECRET || 'dev-local-ephemeral-secret-change-in-prod';
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim());

app.use(cors({
  origin: CORS_ORIGINS.includes('*') ? true : CORS_ORIGINS,
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

// ---------- Zero-Dependency HS256 JWT Helpers ----------
function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

function signJwt(payload, expiresInSeconds = 3600 * 8) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const body = { ...payload, iat: now, exp: now + expiresInSeconds };
  const h = base64UrlEncode(JSON.stringify(header));
  const p = base64UrlEncode(JSON.stringify(body));
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${p}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${h}.${p}.${sig}`;
}

function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, p, sig] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${p}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  const payload = JSON.parse(base64UrlDecode(p));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function authMiddleware(req, res, next) {
  const hdr = req.headers.authorization || '';
  if (!hdr.startsWith('Bearer ')) {
    return res.status(401).json({ ok: false, error: 'Missing Bearer token' });
  }
  const claims = verifyJwt(hdr.slice(7).trim());
  if (!claims) {
    return res.status(401).json({ ok: false, error: 'Invalid or expired JWT' });
  }
  req.user = claims;
  return next();
}

// ---------- In-Memory Demo State (PostgreSQL/Supabase Ready) ----------
const DEMO_USERS = [
  { id: 'usr-01', email: 'm.gh.alaosimi@almanar.edu.ye', name: 'Mohammad Ghaleb Alaosimi', role: 'admin', track: 'Cloud & Cyber Lead' },
  { id: 'usr-02', email: 'arafat.alkamil@almanar.edu.ye', name: 'Arafat Al-Kamil', role: 'instructor', track: 'Infrastructure & Systems' },
  { id: 'usr-03', email: 'student.demo@almanar.edu.ye', name: 'Al-Manar Student', role: 'student', track: 'IT Level 3' }
];

const LAB_CATALOG = [
  { id: 'lab-k3s-net', title: 'k3s Cluster & Network Policy', image: 'vlaas/k3s-lab:6.0', cpu: '2 vCPU', ram: '4 GiB', ttlMin: 90 },
  { id: 'lab-dfir-soc', title: 'DFIR & SOC Incident Response', image: 'vlaas/dfir-soc:6.0', cpu: '4 vCPU', ram: '8 GiB', ttlMin: 120 },
  { id: 'lab-linux-os', title: 'Linux Kernel & Shell Hardening', image: 'vlaas/linux-os:6.0', cpu: '2 vCPU', ram: '2 GiB', ttlMin: 60 },
  { id: 'lab-ai-gpu', title: 'AI Inference & CUDA Sandbox', image: 'vlaas/ai-sandbox:6.0', cpu: '4 vCPU', ram: '12 GiB', ttlMin: 90 }
];

const activePods = [
  { podId: 'pod-mghal-01', labId: 'lab-k3s-net', owner: 'm.gh.alaosimi@almanar.edu.ye', node: 'RACK-01-B02', status: 'Running', createdAt: new Date().toISOString() },
  { podId: 'pod-arafat-02', labId: 'lab-dfir-soc', owner: 'arafat.alkamil@almanar.edu.ye', node: 'RACK-03-B01', status: 'Running', createdAt: new Date().toISOString() }
];

const nocEvents = [
  { id: 'noc-1001', ts: new Date().toISOString(), severity: 'INFO', source: 'CRAC-01', message: 'Cold aisle stable at 19.4C / 44% RH' },
  { id: 'noc-1002', ts: new Date().toISOString(), severity: 'INFO', source: 'UPS-A', message: 'Online double-conversion 230V / 4.8kW nominal' }
];

function buildClusterNodes() {
  const racks = Array.from({ length: 8 }, (_, idx) => {
    const n = idx + 1;
    const temp = Number((34.2 + (idx % 4) * 2.1 + (Math.sin(Date.now() / 6000 + idx) * 0.8)).toFixed(1));
    return {
      id: `RACK-0${n}`,
      serial: `MGHAL-R0${n}-2026`,
      status: temp > 45 ? 'WARN' : 'ONLINE',
      tempC: temp,
      powerWatts: 540 + (idx % 3) * 65,
      cpuLoadPct: Math.min(96, 38 + (idx * 7) % 45),
      bladesOnline: 4,
      bladesTotal: 4
    };
  });
  return {
    cluster: 'almanar-vlaas-k3s-prod',
    region: 'al-mukalla-edge-01',
    timestamp: new Date().toISOString(),
    power: { upsA: { volts: 230, loadKw: 4.8, batteryPct: 100 }, upsB: { volts: 230, loadKw: 4.6, batteryPct: 100 } },
    cooling: { crac01SupplyC: 19.4, crac02ReturnC: 26.8, humidityPct: 44 },
    racks,
    activePodCount: activePods.length
  };
}

// ---------- REST Routes ----------
app.get('/api/v1/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'vlaas-v6-node-api',
    version: '6.0.0',
    mode: 'ONLINE',
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

app.post('/api/v1/auth/login', (req, res) => {
  const email = String((req.body && req.body.email) || 'student.demo@almanar.edu.ye').toLowerCase().trim();
  const user = DEMO_USERS.find((u) => u.email === email) || {
    id: `usr-${crypto.randomBytes(3).toString('hex')}`,
    email,
    name: email.split('@')[0],
    role: 'student',
    track: 'IT General'
  };
  const token = signJwt({ sub: user.id, email: user.email, name: user.name, role: user.role });
  res.json({ ok: true, token, user });
});

app.get('/api/v1/auth/me', authMiddleware, (req, res) => {
  res.json({ ok: true, user: req.user });
});

app.get('/api/v1/cluster/nodes', (_req, res) => {
  res.json({ ok: true, ...buildClusterNodes() });
});

app.get('/api/v1/labs', (_req, res) => {
  res.json({ ok: true, catalog: LAB_CATALOG, activePods });
});

app.post('/api/v1/labs/launch', (req, res) => {
  const { labId = 'lab-k3s-net', studentEmail = 'student.demo@almanar.edu.ye' } = req.body || {};
  const template = LAB_CATALOG.find((l) => l.id === labId) || LAB_CATALOG[0];
  const pod = {
    podId: `pod-${crypto.randomBytes(3).toString('hex')}`,
    labId: template.id,
    title: template.title,
    image: template.image,
    owner: studentEmail,
    node: `RACK-0${(activePods.length % 8) + 1}-B0${(activePods.length % 4) + 1}`,
    status: 'Running',
    kedaScaled: true,
    createdAt: new Date().toISOString()
  };
  activePods.unshift(pod);
  if (activePods.length > 50) activePods.pop();
  res.status(201).json({ ok: true, pod });
});

app.post('/api/v1/grade/verify', (req, res) => {
  const {
    studentId = 'MGHAL-STU-01',
    labId = 'lab-k3s-net',
    artifactPayload = '',
    expectedHash = null
  } = req.body || {};
  const canonical = `${studentId}|${labId}|${String(artifactPayload).trim()}`;
  const computedHash = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
  const verified = expectedHash ? computedHash.toLowerCase() === String(expectedHash).toLowerCase() : true;
  const score = verified ? 100 : 0;
  res.json({
    ok: true,
    algorithm: 'SHA-256',
    studentId,
    labId,
    sha256: computedHash,
    verified,
    score,
    gradedAt: new Date().toISOString()
  });
});

app.get('/api/v1/noc/events', (_req, res) => {
  res.json({ ok: true, count: nocEvents.length, events: nocEvents });
});

app.post('/api/v1/noc/events', (req, res) => {
  const { severity = 'INFO', source = 'LAB-HALL', message = 'Telemetry event recorded' } = req.body || {};
  const evt = {
    id: `noc-${Date.now()}`,
    ts: new Date().toISOString(),
    severity: String(severity).toUpperCase(),
    source: String(source),
    message: String(message)
  };
  nocEvents.unshift(evt);
  if (nocEvents.length > 200) nocEvents.pop();
  res.status(201).json({ ok: true, event: evt });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`[VLaaS v6.0 Node API] Listening on http://0.0.0.0:${PORT}`);
  });
}

module.exports = { app, signJwt, verifyJwt };
