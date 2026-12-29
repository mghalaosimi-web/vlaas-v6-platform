(function (global) {
  'use strict';

  /**
   * M.GH.AL | VLaaS v6.0 — Smart Cloud Bridge (Online Auto-Connect + Seamless Offline Fallback)
   * Authors: Mohammad Ghaleb Alaosimi & Arafat Al-Kamil — Al-Manar College
   * Palette: Strict Deep Burgundy (#6D1838), Warm Ivory (#F5F0E6), Antique Gold (#C5A15A)
   */

  var STORAGE_API_KEY = 'vlaas_v6_api_base';
  var STORAGE_QUEUE_KEY = 'vlaas_v6_noc_queue';
  var PROBE_TIMEOUT_MS = 1800;

  var state = {
    mode: 'OFFLINE',
    apiBase: '',
    token: null,
    ws: null,
    simTimer: null,
    listeners: []
  };

  function resolveInitialApiBase() {
    try {
      var saved = global.localStorage && global.localStorage.getItem(STORAGE_API_KEY);
      if (saved) return saved.replace(/\/+$/, '');
    } catch (_e) {}
    if (global.__VLAAS_API_BASE__) {
      return String(global.__VLAAS_API_BASE__).replace(/\/+$/, '');
    }
    if (global.location && /^https?:$/i.test(global.location.protocol)) {
      if (global.location.hostname === 'localhost' || global.location.hostname === '127.0.0.1') {
        return 'http://127.0.0.1:8080';
      }
      return global.location.origin;
    }
    return '';
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || PROBE_TIMEOUT_MS) : null;
    try {
      var opts = Object.assign({}, options || {});
      if (ctrl) opts.signal = ctrl.signal;
      var resp = await fetch(url, opts);
      if (timer) clearTimeout(timer);
      return resp;
    } catch (err) {
      if (timer) clearTimeout(timer);
      throw err;
    }
  }

  function buildOfflineSnapshot() {
    var now = Date.now();
    var racks = [];
    for (var i = 0; i < 8; i++) {
      var t = Number((34.2 + (i % 4) * 2.1 + Math.sin(now / 6000 + i) * 0.8).toFixed(1));
      racks.push({
        id: 'RACK-0' + (i + 1),
        serial: 'MGHAL-R0' + (i + 1) + '-2026',
        status: t > 45 ? 'WARN' : 'ONLINE',
        tempC: t,
        powerWatts: 540 + (i % 3) * 65,
        cpuLoadPct: Math.min(96, 38 + ((i * 7) % 45)),
        bladesOnline: 4,
        bladesTotal: 4
      });
    }
    return {
      ok: true,
      mode: 'OFFLINE',
      cluster: 'almanar-vlaas-local-sim',
      region: 'offline-sandbox',
      timestamp: new Date().toISOString(),
      power: { upsA: { volts: 230, loadKw: 4.8, batteryPct: 100 }, upsB: { volts: 230, loadKw: 4.6, batteryPct: 100 } },
      cooling: { crac01SupplyC: 19.4, crac02ReturnC: 26.8, humidityPct: 44 },
      racks: racks,
      activePodCount: 2
    };
  }

  // Pure-JS fallback hash (used only if crypto.subtle is unavailable on file://)
  function fallbackHashHex(str) {
    var h1 = 0xdeadbeef ^ str.length;
    var h2 = 0x41c6ce57 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    var part = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0');
    return (part + part + part + part).slice(0, 64);
  }

  async function computeSha256Hex(text) {
    try {
      if (global.crypto && global.crypto.subtle && typeof TextEncoder !== 'undefined') {
        var bytes = new TextEncoder().encode(text);
        var buf = await global.crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(buf))
          .map(function (b) { return b.toString(16).padStart(2, '0'); })
          .join('');
      }
    } catch (_e) {}
    return fallbackHashHex(text);
  }

  function readQueue() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_e) {
      return [];
    }
  }

  function writeQueue(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_QUEUE_KEY, JSON.stringify(list.slice(0, 100)));
      }
    } catch (_e) {}
  }

  async function flushNocQueue() {
    if (state.mode !== 'ONLINE' || !state.apiBase) return;
    var q = readQueue();
    if (!q.length) return;
    var remaining = [];
    for (var i = 0; i < q.length; i++) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/noc/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(q[i])
        }, 2500);
        if (!resp.ok) remaining.push(q[i]);
      } catch (_e) {
        remaining.push(q[i]);
      }
    }
    writeQueue(remaining);
  }

  async function probeHealth() {
    if (!state.apiBase) {
      state.mode = 'OFFLINE';
      return { ok: true, mode: 'OFFLINE' };
    }
    try {
      var resp = await fetchWithTimeout(state.apiBase + '/api/v1/health', { method: 'GET' }, PROBE_TIMEOUT_MS);
      if (resp.ok) {
        var data = await resp.json();
        state.mode = 'ONLINE';
        flushNocQueue();
        return Object.assign({ ok: true, mode: 'ONLINE' }, data);
      }
    } catch (_e) {}
    state.mode = 'OFFLINE';
    return { ok: true, mode: 'OFFLINE' };
  }

  async function getClusterNodes() {
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/cluster/nodes', { method: 'GET' }, 2500);
        if (resp.ok) return await resp.json();
      } catch (_e) {
        state.mode = 'OFFLINE';
      }
    }
    return buildOfflineSnapshot();
  }

  async function launchLab(labId, studentEmail) {
    var payload = { labId: labId || 'lab-k3s-net', studentEmail: studentEmail || 'student.demo@almanar.edu.ye' };
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/labs/launch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 3000);
        if (resp.ok) return await resp.json();
      } catch (_e) {
        state.mode = 'OFFLINE';
      }
    }
    return {
      ok: true,
      mode: 'OFFLINE',
      pod: {
        podId: 'pod-local-' + Math.floor(Math.random() * 9000 + 1000),
        labId: payload.labId,
        owner: payload.studentEmail,
        node: 'RACK-01-B01',
        status: 'Running',
        createdAt: new Date().toISOString()
      }
    };
  }

  async function verifyGrade(studentId, labId, artifactPayload, expectedHash) {
    var payload = {
      studentId: studentId || 'MGHAL-STU-01',
      labId: labId || 'lab-k3s-net',
      artifactPayload: String(artifactPayload || ''),
      expectedHash: expectedHash || null
    };
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/grade/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 3000);
        if (resp.ok) return await resp.json();
      } catch (_e) {
        state.mode = 'OFFLINE';
      }
    }
    var canonical = payload.studentId + '|' + payload.labId + '|' + payload.artifactPayload.trim();
    var digest = await computeSha256Hex(canonical);
    var verified = !payload.expectedHash || digest.toLowerCase() === String(payload.expectedHash).toLowerCase();
    return {
      ok: true,
      mode: 'OFFLINE',
      algorithm: 'SHA-256',
      studentId: payload.studentId,
      labId: payload.labId,
      sha256: digest,
      verified: verified,
      score: verified ? 100 : 0,
      gradedAt: new Date().toISOString()
    };
  }

  async function pushNocEvent(severity, source, message) {
    var evt = { severity: severity || 'INFO', source: source || 'LAB-HALL', message: message || 'Event' };
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/noc/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(evt)
        }, 2500);
        if (resp.ok) return await resp.json();
      } catch (_e) {
        state.mode = 'OFFLINE';
      }
    }
    var q = readQueue();
    q.unshift(evt);
    writeQueue(q);
    return { ok: true, mode: 'OFFLINE', queued: true, event: evt };
  }

  function connectTelemetry(onTick) {
    if (typeof onTick === 'function') state.listeners.push(onTick);
    if (state.mode === 'ONLINE' && state.apiBase && typeof WebSocket !== 'undefined') {
      try {
        var wsUrl = state.apiBase.replace(/^http/i, 'ws') + '/ws/telemetry';
        var ws = new WebSocket(wsUrl);
        state.ws = ws;
        ws.onmessage = function (e) {
          try {
            var msg = JSON.parse(e.data);
            var snap = msg.data || msg;
            state.listeners.forEach(function (fn) { fn(snap); });
          } catch (_err) {}
        };
        ws.onerror = function () { startOfflineTelemetry(); };
        return;
      } catch (_e) {}
    }
    startOfflineTelemetry();
  }

  function startOfflineTelemetry() {
    if (state.simTimer) return;
    state.simTimer = setInterval(function () {
      var snap = buildOfflineSnapshot();
      state.listeners.forEach(function (fn) {
        try { fn(snap); } catch (_e) {}
      });
    }, 2500);
  }

  function setApiBase(url) {
    state.apiBase = String(url || '').replace(/\/+$/, '');
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_API_KEY, state.apiBase);
    } catch (_e) {}
    return probeHealth();
  }

  async function execLabCommand(podId, distro, command) {
    var payload = { podId: podId || 'pod-local', distro: distro || 'ubuntu', command: String(command || 'uname -a') };
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/labs/exec', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 3000);
        if (resp.ok) return await resp.json();
      } catch (_e) {
        state.mode = 'OFFLINE';
      }
    }
    return {
      ok: true,
      mode: 'OFFLINE',
      podId: payload.podId,
      distro: payload.distro,
      stdout: '[' + payload.distro + '@offline-sandbox]$ ' + payload.command + '\nOK (offline simulation)',
      exitCode: 0,
      ts: new Date().toISOString()
    };
  }

  async function getGrades() {
    if (state.mode === 'ONLINE' && state.apiBase) {
      try {
        var resp = await fetchWithTimeout(state.apiBase + '/api/v1/grades', { method: 'GET' }, 2500);
        if (resp.ok) return await resp.json();
      } catch (_e) {}
    }
    return { ok: true, mode: 'OFFLINE', count: 0, grades: [] };
  }

  state.apiBase = resolveInitialApiBase();
  probeHealth();

  global.VLaaSCloudBridge = {
    version: '6.0.0',
    palette: {
      navy: '#0F2958',
      navyDeep: '#081833',
      navyVoid: '#050E21',
      cyan: '#0EA5E9',
      gold: '#D4AF37',
      burgundy: '#0F2958',
      ivory: '#F8FAFC'
    },
    getMode: function () { return state.mode; },
    getApiBase: function () { return state.apiBase; },
    setApiBase: setApiBase,
    probeHealth: probeHealth,
    getClusterNodes: getClusterNodes,
    launchLab: launchLab,
    execLabCommand: execLabCommand,
    verifyGrade: verifyGrade,
    getGrades: getGrades,
    pushNocEvent: pushNocEvent,
    emitNocEvent: pushNocEvent,
    connectTelemetry: connectTelemetry
  };
})(typeof window !== 'undefined' ? window : globalThis);
