/**
 * Al-Manar College V10 Grand Lab — Embedded Grafana-Style Telemetry HUD & Terminal
 * Pure ES6+, zero external dependencies, no CDN/fonts/images.
 * Exports: CommonJS { createGrafanaHud } & browser global window.V10_07_GRAFANA_HUD
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined' && window) {
    window.V10_07_GRAFANA_HUD = api;
  } else if (root && typeof root === 'object') {
    root.V10_07_GRAFANA_HUD = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COLORS = Object.freeze({
    deepNavy: '#081833',
    royalNavy: '#0F2958',
    skyCyan: '#0EA5E9',
    heritageGold: '#D4AF37',
    emerald: '#10B981',
    amber: '#F59E0B',
    red: '#EF4444',
    textMain: '#F1F5F9',
    textMuted: '#94A3B8',
    border: 'rgba(14, 165, 233, 0.28)',
    borderGold: 'rgba(212, 175, 55, 0.35)',
    glassBg: 'rgba(8, 24, 51, 0.86)',
    panelBg: 'rgba(15, 41, 88, 0.52)',
  });

  const STYLE_ID = 'v10-07-grafana-hud-styles';
  const MAX_HISTORY_DEFAULT = 32;
  const MAX_LOG_LINES = 140;

  const METRIC_DEFS = Object.freeze([
    { key: 'cpu', label: 'CPU %', labelAr: 'المعالج', unit: '%', color: COLORS.skyCyan, max: 100 },
    { key: 'ram', label: 'RAM %', labelAr: 'الذاكرة', unit: '%', color: COLORS.heritageGold, max: 100 },
    { key: 'gpuVram', label: 'GPU VRAM %', labelAr: 'ذاكرة GPU', unit: '%', color: COLORS.emerald, max: 100 },
    { key: 'activePods', label: 'Active Pods', labelAr: 'الحاويات النشطة', unit: '', color: '#38BDF8', max: 32 },
    { key: 'latencyMs', label: 'Latency (ms)', labelAr: 'الكمون', unit: 'ms', color: COLORS.amber, max: 250 },
  ]);

  const QUICK_COMMANDS = Object.freeze([
    { label: 'kubectl get pods', cmd: 'kubectl get pods' },
    { label: 'keda status', cmd: 'keda status' },
    { label: 'keda trigger', cmd: 'keda trigger' },
    { label: 'docker ps', cmd: 'docker ps' },
    { label: 'kubectl logs llm', cmd: 'kubectl logs llm' },
    { label: 'kubectl scale 0', cmd: 'kubectl scale 0' },
  ]);

  function hasDom() {
    return typeof window !== 'undefined' && typeof document !== 'undefined' && !!document.createElement;
  }

  function clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }

  function toNum(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatMetricValue(key, val) {
    const n = toNum(val, 0);
    if (key === 'activePods') return String(Math.round(n));
    if (key === 'latencyMs') return `${Math.round(n)}`;
    return n.toFixed(n % 1 === 0 ? 0 : 1);
  }

  function injectStyles() {
    if (!hasDom()) return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
.v10gh-root {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 9990;
  font-family: "Segoe UI", Tahoma, Arial, sans-serif;
  direction: rtl;
  color: ${COLORS.textMain};
  box-sizing: border-box;
  pointer-events: none;
}
.v10gh-root *, .v10gh-root *::before, .v10gh-root *::after {
  box-sizing: border-box;
}
.v10gh-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 15px;
  border-radius: 999px;
  border: 1px solid ${COLORS.borderGold};
  background: linear-gradient(135deg, rgba(8,24,51,0.92), rgba(15,41,88,0.92));
  color: ${COLORS.textMain};
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.3px;
  direction: ltr;
  cursor: pointer;
  box-shadow: 0 8px 26px rgba(0,0,0,0.45), 0 0 14px rgba(14,165,233,0.22);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.v10gh-pill:hover {
  transform: translateY(-2px);
  border-color: ${COLORS.skyCyan};
  box-shadow: 0 10px 30px rgba(0,0,0,0.55), 0 0 18px rgba(14,165,233,0.38);
}
.v10gh-pill-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${COLORS.emerald};
  box-shadow: 0 0 8px ${COLORS.emerald};
}
.v10gh-root.is-open .v10gh-pill {
  display: none;
}
.v10gh-drawer {
  pointer-events: auto;
  display: none;
  flex-direction: column;
  width: min(560px, calc(100vw - 24px));
  max-height: min(640px, calc(100vh - 32px));
  border-radius: 14px;
  border: 1px solid ${COLORS.border};
  background: ${COLORS.glassBg};
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 18px 50px rgba(0,0,0,0.62), inset 0 1px 0 rgba(212,175,55,0.22);
  overflow: hidden;
}
.v10gh-root.is-open .v10gh-drawer {
  display: flex;
}
.v10gh-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  background: linear-gradient(90deg, rgba(15,41,88,0.92), rgba(8,24,51,0.92));
  border-bottom: 1px solid ${COLORS.border};
}
.v10gh-header-left {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.v10gh-brand {
  font-size: 12px;
  font-weight: 800;
  color: ${COLORS.heritageGold};
  margin-left: 2px;
}
.v10gh-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  direction: ltr;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  border: 1px solid transparent;
}
.v10gh-badge-ready {
  background: rgba(16,185,129,0.16);
  border-color: rgba(16,185,129,0.5);
  color: #6EE7B7;
}
.v10gh-badge-warn {
  background: rgba(245,158,11,0.16);
  border-color: rgba(245,158,11,0.5);
  color: #FCD34D;
}
.v10gh-badge-err {
  background: rgba(239,68,68,0.18);
  border-color: rgba(239,68,68,0.55);
  color: #FCA5A5;
}
.v10gh-badge-keda {
  background: rgba(14,165,233,0.16);
  border-color: rgba(14,165,233,0.5);
  color: #7DD3FC;
}
.v10gh-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}
.v10gh-btn {
  appearance: none;
  border: 1px solid ${COLORS.border};
  background: rgba(15,41,88,0.75);
  color: ${COLORS.textMain};
  border-radius: 7px;
  padding: 4px 8px;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.14s ease, border-color 0.14s ease;
}
.v10gh-btn:hover {
  background: rgba(14,165,233,0.25);
  border-color: ${COLORS.skyCyan};
}
.v10gh-btn-gold {
  border-color: ${COLORS.borderGold};
  color: #FDE68A;
}
.v10gh-btn-gold:hover {
  background: rgba(212,175,55,0.22);
  border-color: ${COLORS.heritageGold};
}
.v10gh-btn-danger {
  border-color: rgba(239,68,68,0.45);
  color: #FCA5A5;
}
.v10gh-btn-danger:hover {
  background: rgba(239,68,68,0.22);
  border-color: ${COLORS.red};
}
.v10gh-close {
  width: 24px;
  height: 24px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  border: 1px solid rgba(148,163,184,0.3);
  background: transparent;
  color: ${COLORS.textMuted};
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}
.v10gh-close:hover {
  color: #fff;
  border-color: ${COLORS.red};
  background: rgba(239,68,68,0.2);
}
.v10gh-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 12px;
  overflow-y: auto;
}
.v10gh-section-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  color: ${COLORS.heritageGold};
  margin-bottom: 5px;
}
.v10gh-charts-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
@media (max-width: 560px) {
  .v10gh-charts-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.v10gh-card {
  background: ${COLORS.panelBg};
  border: 1px solid rgba(14,165,233,0.2);
  border-radius: 9px;
  padding: 6px 6px 4px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.v10gh-card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
  direction: ltr;
}
.v10gh-card-label {
  font-size: 9.2px;
  font-weight: 700;
  color: ${COLORS.textMuted};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.v10gh-card-sub {
  font-size: 9px;
  color: rgba(241,245,249,0.58);
  text-align: right;
  line-height: 1.1;
}
.v10gh-card-val {
  font-size: 12.5px;
  font-weight: 800;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  direction: ltr;
  text-align: left;
  line-height: 1.1;
}
.v10gh-spark {
  width: 100%;
  height: 30px;
  display: block;
}
.v10gh-racks {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 5px;
}
@media (max-width: 500px) {
  .v10gh-racks {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
.v10gh-rack {
  background: rgba(8,24,51,0.78);
  border: 1px solid rgba(14,165,233,0.22);
  border-radius: 7px;
  padding: 5px 3px;
  text-align: center;
  direction: ltr;
  transition: border-color 0.2s ease;
}
.v10gh-rack-top {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 10px;
  font-weight: 800;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: ${COLORS.textMain};
}
.v10gh-led {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
  background: ${COLORS.emerald};
  box-shadow: 0 0 6px ${COLORS.emerald};
}
.v10gh-rack-pods {
  margin-top: 2px;
  font-size: 9.5px;
  color: ${COLORS.textMuted};
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.v10gh-term-wrap {
  background: #040D1E;
  border: 1px solid rgba(14,165,233,0.3);
  border-radius: 9px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.v10gh-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 6px 8px;
  background: rgba(15,41,88,0.45);
  border-bottom: 1px solid rgba(14,165,233,0.18);
  direction: ltr;
}
.v10gh-chip {
  appearance: none;
  border: 1px solid rgba(14,165,233,0.35);
  background: rgba(8,24,51,0.85);
  color: #7DD3FC;
  border-radius: 5px;
  padding: 2px 6px;
  font-size: 10px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  cursor: pointer;
}
.v10gh-chip:hover {
  background: rgba(14,165,233,0.25);
  color: #fff;
}
.v10gh-term-out {
  height: 128px;
  overflow-y: auto;
  padding: 7px 9px;
  direction: ltr;
  text-align: left;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
  font-size: 11px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}
.v10gh-log-line { margin: 1px 0; }
.v10gh-log-info { color: #CBD5E1; }
.v10gh-log-ok { color: #6EE7B7; }
.v10gh-log-warn { color: #FCD34D; }
.v10gh-log-err { color: #FCA5A5; }
.v10gh-log-cmd { color: #38BDF8; font-weight: 700; }
.v10gh-log-muted { color: #64748B; }
.v10gh-term-form {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-top: 1px solid rgba(14,165,233,0.22);
  background: rgba(8,24,51,0.92);
  direction: ltr;
}
.v10gh-prompt {
  color: ${COLORS.heritageGold};
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  user-select: none;
}
.v10gh-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  color: #F8FAFC;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  direction: ltr;
}
.v10gh-input::placeholder {
  color: #64748B;
}
`;
    document.head.appendChild(style);
  }

  function buildSparklineSvg(points, maxVal, strokeColor, gradId) {
    const w = 100;
    const h = 30;
    const pad = 2;
    const list = Array.isArray(points) && points.length ? points : [0];
    const peak = Math.max(maxVal, ...list, 1);
    const step = list.length > 1 ? w / (list.length - 1) : w;
    const coords = list.map((v, i) => {
      const x = list.length > 1 ? i * step : w;
      const ratio = clamp(v / peak, 0, 1);
      const y = h - pad - ratio * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const linePath = list.length > 1
      ? `M ${coords.join(' L ')}`
      : `M 0,${coords[0].split(',')[1]} L ${w},${coords[0].split(',')[1]}`;
    const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
    return (
      `<svg class="v10gh-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">` +
      `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.38"/>` +
      `<stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02"/>` +
      `</linearGradient></defs>` +
      `<path d="${areaPath}" fill="url(#${gradId})"/>` +
      `<path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
      `</svg>`
    );
  }

  function normalizeRacks(snapshot, telemetry) {
    const src =
      (snapshot && Array.isArray(snapshot.racks) && snapshot.racks) ||
      (telemetry && Array.isArray(telemetry.racks) && telemetry.racks) ||
      null;
    const out = [];
    for (let i = 0; i < 8; i++) {
      const id = `R${i + 1}`;
      const raw = src && src[i] ? src[i] : null;
      if (raw && typeof raw === 'object') {
        const pods = Math.max(0, Math.round(toNum(raw.pods ?? raw.podCount ?? raw.activePods ?? 0, 0)));
        const rawState = String(raw.state || raw.status || '').toLowerCase();
        let state = 'idle';
        if (rawState === 'err' || rawState === 'error' || rawState === 'critical' || rawState === 'down' || raw.error) {
          state = 'error';
        } else if (rawState === 'warn' || rawState === 'warning' || rawState === 'high' || rawState === 'burst' || rawState === 'hot') {
          state = 'warn';
        } else if (rawState === 'ready' || rawState === 'active' || rawState === 'ok' || rawState === 'running' || pods > 0) {
          state = 'active';
        }
        out.push({ id: raw.id || id, pods, state });
      } else {
        out.push({ id, pods: 0, state: 'idle' });
      }
    }
    return out;
  }

  function ledColorForState(state) {
    if (state === 'error') return COLORS.red;
    if (state === 'warn') return COLORS.amber;
    if (state === 'active') return COLORS.emerald;
    return '#475569';
  }

  function normalizeTelemetry(snapshot, telemetry) {
    const s = snapshot && typeof snapshot === 'object' ? snapshot : {};
    const t = telemetry && typeof telemetry === 'object' ? telemetry : {};
    const racks = normalizeRacks(s, t);
    const rackPodSum = racks.reduce((acc, r) => acc + r.pods, 0);

    const cpu = clamp(t.cpu ?? t.cpuPct ?? t.cpuPercent ?? s.cpu ?? 0, 0, 100);
    const ram = clamp(t.ram ?? t.ramPct ?? t.ramPercent ?? t.memory ?? s.ram ?? 0, 0, 100);
    const gpuVram = clamp(t.gpuVram ?? t.vram ?? t.gpuVramPct ?? t.gpu ?? s.gpuVram ?? 0, 0, 100);
    const activePods = Math.max(0, Math.round(toNum(t.activePods ?? t.pods ?? s.activePods ?? rackPodSum, 0)));
    const latencyMs = Math.max(0, toNum(t.latencyMs ?? t.latency ?? s.latencyMs ?? 0, 0));

    const clusterStatus = String(s.clusterStatus || t.clusterStatus || s.status || 'k3s READY');
    const kedaMode = String(s.kedaMode || t.kedaMode || (activePods === 0 ? 'IDLE 0' : 'BURST 0→N→0'));

    return {
      cpu,
      ram,
      gpuVram,
      activePods,
      latencyMs,
      clusterStatus,
      kedaMode,
      racks,
    };
  }

  function createBuiltInCommandRunner(getLatestMetrics) {
    return function runBuiltIn(rawCmd) {
      const cmd = String(rawCmd || '').trim();
      const lower = cmd.toLowerCase();
      const m = getLatestMetrics();

      if (!cmd) return null;
      if (lower === 'help' || lower === '?') {
        return {
          level: 'info',
          text: [
            'Available commands:',
            '  docker ps | docker run <name> | docker stop <name>',
            '  kubectl get pods | kubectl apply -f <file> | kubectl scale <n> | kubectl logs <pod>',
            '  keda status | keda trigger | clear',
          ].join('\n'),
        };
      }
      if (lower.startsWith('docker ps')) {
        return {
          level: 'ok',
          text: [
            'CONTAINER ID   IMAGE                  STATUS        NAMES',
            'a1b2c3d4e5f6   almanar/k3s-core:v10   Up 4h         k3s-control',
            `c9d8e7f6a5b4   almanar/llm-vllm:2.1   ${m.gpuVram > 5 ? 'Up 12m' : 'Exited (0)'}        vllm-worker`,
            `7f6e5d4c3b2a   keda/scaler:2.14       Up 4h         keda-operator`,
          ].join('\n'),
        };
      }
      if (lower.startsWith('docker run')) {
        const target = cmd.slice('docker run'.length).trim() || 'workload';
        return { level: 'ok', text: `Started container "${target}" on node R1 (simulated).` };
      }
      if (lower.startsWith('docker stop')) {
        const target = cmd.slice('docker stop'.length).trim() || 'workload';
        return { level: 'warn', text: `Stopped container "${target}" cleanly (simulated).` };
      }
      if (lower.startsWith('kubectl get')) {
        const rows = m.racks.map(
          (r) => `${r.id.toLowerCase()}-node   ${r.state === 'error' ? 'Degraded' : 'Ready   '}   pods=${r.pods}`
        );
        return {
          level: 'ok',
          text: `NAME      STATUS     PODS (total=${m.activePods})\n${rows.join('\n')}`,
        };
      }
      if (lower.startsWith('kubectl apply')) {
        const target = cmd.slice('kubectl apply'.length).trim() || '-f llm-deploy.yaml';
        return { level: 'ok', text: `manifest applied: ${target} -> reconciled (${m.activePods} pods active).` };
      }
      if (lower.startsWith('kubectl scale')) {
        const numMatch = cmd.match(/\d+/);
        const replicas = numMatch ? Number(numMatch[0]) : 0;
        return {
          level: replicas === 0 ? 'warn' : 'ok',
          text: `deployment.apps/almanar-burst scaled to ${replicas} replica(s).`,
        };
      }
      if (lower.startsWith('kubectl logs')) {
        const pod = cmd.slice('kubectl logs'.length).trim() || 'llm';
        return {
          level: 'info',
          text: `[${pod}] CPU=${m.cpu.toFixed(1)}% RAM=${m.ram.toFixed(1)}% VRAM=${m.gpuVram.toFixed(1)}% p95=${Math.round(m.latencyMs)}ms`,
        };
      }
      if (lower.startsWith('keda status')) {
        return {
          level: 'info',
          text: `KEDA 0→N→0 mode: ${m.kedaMode} | Active Pods: ${m.activePods} | Latency: ${Math.round(m.latencyMs)}ms`,
        };
      }
      if (lower.startsWith('keda trigger')) {
        return {
          level: 'ok',
          text: 'KEDA burst trigger dispatched (0→N→0 autoscaling engaged).',
        };
      }
      return {
        level: 'err',
        text: `Unknown command: "${cmd}". Type "help" for supported commands.`,
      };
    };
  }

  function createGrafanaHud(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const maxPoints = Math.max(8, Math.round(toNum(opts.maxPoints, MAX_HISTORY_DEFAULT)));
    const onCommand = typeof opts.onCommand === 'function' ? opts.onCommand : null;
    const onTrigger = typeof opts.onTrigger === 'function'
      ? opts.onTrigger
      : (typeof opts.onQuickAction === 'function' ? opts.onQuickAction : null);

    const history = {
      cpu: [],
      ram: [],
      gpuVram: [],
      activePods: [],
      latencyMs: [],
    };
    let latest = normalizeTelemetry({}, {});
    const cmdHistory = [];
    let cmdHistoryIndex = -1;
    let isOpen = Boolean(opts.startOpen);
    let destroyed = false;
    const uid = `v10gh_${Math.random().toString(36).slice(2, 8)}`;

    const builtInRun = createBuiltInCommandRunner(() => latest);

    function pushHistory(m) {
      for (let i = 0; i < METRIC_DEFS.length; i++) {
        const key = METRIC_DEFS[i].key;
        history[key].push(m[key]);
        if (history[key].length > maxPoints) {
          history[key].shift();
        }
      }
    }

    // Headless Node.js fallback (never throws when DOM is unavailable)
    if (!hasDom()) {
      return {
        element: null,
        open() { isOpen = true; },
        close() { isOpen = false; },
        toggle() { isOpen = !isOpen; return isOpen; },
        isOpen() { return isOpen; },
        update(snapshot, telemetry) {
          latest = normalizeTelemetry(snapshot, telemetry);
          pushHistory(latest);
          return latest;
        },
        appendLog() {},
        clearLog() {},
        executeCommand(rawCmd) {
          const cmd = String(rawCmd || '').trim();
          if (!cmd) return null;
          cmdHistory.push(cmd);
          cmdHistoryIndex = cmdHistory.length;
          if (onCommand) return onCommand(cmd);
          return builtInRun(cmd);
        },
        destroy() { destroyed = true; },
        getState() { return { isOpen, destroyed, latest, history }; },
      };
    }

    injectStyles();

    const mount = opts.container && opts.container.appendChild ? opts.container : document.body;
    const root = document.createElement('div');
    root.className = `v10gh-root${isOpen ? ' is-open' : ''}`;
    root.setAttribute('data-component', 'v10-07-grafana-hud');

    const pillBtn = document.createElement('button');
    pillBtn.type = 'button';
    pillBtn.className = 'v10gh-pill';
    pillBtn.innerHTML = `<span class="v10gh-pill-dot"></span><span>⚡ k3s Telemetry</span>`;

    const drawer = document.createElement('section');
    drawer.className = 'v10gh-drawer';
    drawer.setAttribute('aria-label', 'لوحة مراقبة k3s Telemetry');

    // Header
    const header = document.createElement('div');
    header.className = 'v10gh-header';
    header.innerHTML = `
      <div class="v10gh-header-left">
        <span class="v10gh-brand">كلية المنار V10</span>
        <span class="v10gh-badge v10gh-badge-ready" data-role="cluster-badge">k3s READY</span>
        <span class="v10gh-badge v10gh-badge-keda" data-role="keda-pill">KEDA 0→N→0</span>
      </div>
      <div class="v10gh-actions">
        <button type="button" class="v10gh-btn" data-action="keda-burst">تشغيل KEDA Burst</button>
        <button type="button" class="v10gh-btn v10gh-btn-danger" data-action="scale-zero">إطفاء الخمول</button>
        <button type="button" class="v10gh-btn v10gh-btn-gold" data-action="deploy-llm">نشر LLM</button>
        <button type="button" class="v10gh-close" data-action="close" title="إغلاق" aria-label="إغلاق">×</button>
      </div>
    `;

    // Body
    const body = document.createElement('div');
    body.className = 'v10gh-body';

    // 1. 5 SVG sparkline/area charts
    const metricsTitle = document.createElement('div');
    metricsTitle.className = 'v10gh-section-title';
    metricsTitle.innerHTML = `<span>القياسات الحية (Grafana Telemetry)</span><span style="direction:ltr;font-family:monospace;color:${COLORS.textMuted};font-size:10px">LIVE</span>`;

    const chartsGrid = document.createElement('div');
    chartsGrid.className = 'v10gh-charts-grid';
    const metricEls = {};

    METRIC_DEFS.forEach((def) => {
      const card = document.createElement('div');
      card.className = 'v10gh-card';
      card.innerHTML = `
        <div class="v10gh-card-head">
          <span class="v10gh-card-label">${escapeHtml(def.label)}</span>
        </div>
        <div class="v10gh-card-val" style="color:${def.color}" data-role="val">0${escapeHtml(def.unit)}</div>
        <div class="v10gh-card-sub">${escapeHtml(def.labelAr)}</div>
        <div data-role="spark"></div>
      `;
      chartsGrid.appendChild(card);
      metricEls[def.key] = {
        val: card.querySelector('[data-role="val"]'),
        spark: card.querySelector('[data-role="spark"]'),
      };
    });

    // 2. 8-Rack Live Matrix (R1..R8)
    const racksTitle = document.createElement('div');
    racksTitle.className = 'v10gh-section-title';
    racksTitle.innerHTML = `<span>مصفوفة الخوادم الحية (R1–R8)</span><span style="color:${COLORS.textMuted};font-size:10px" data-role="rack-summary">0 Pods</span>`;

    const racksGrid = document.createElement('div');
    racksGrid.className = 'v10gh-racks';
    const rackEls = [];

    for (let i = 0; i < 8; i++) {
      const cell = document.createElement('div');
      cell.className = 'v10gh-rack';
      cell.innerHTML = `
        <div class="v10gh-rack-top">
          <span class="v10gh-led" data-role="led"></span>
          <span data-role="id">R${i + 1}</span>
        </div>
        <div class="v10gh-rack-pods" data-role="pods">0 Pods</div>
      `;
      racksGrid.appendChild(cell);
      rackEls.push({
        cell,
        led: cell.querySelector('[data-role="led"]'),
        id: cell.querySelector('[data-role="id"]'),
        pods: cell.querySelector('[data-role="pods"]'),
      });
    }

    // 3. Embedded Interactive Terminal
    const termTitle = document.createElement('div');
    termTitle.className = 'v10gh-section-title';
    termTitle.innerHTML = `<span>الطرفية التفاعلية (k3s / Docker / KEDA)</span><span style="direction:ltr;font-family:monospace;color:${COLORS.textMuted};font-size:10px">↑↓ history</span>`;

    const termWrap = document.createElement('div');
    termWrap.className = 'v10gh-term-wrap';

    const chipsBar = document.createElement('div');
    chipsBar.className = 'v10gh-chips';
    QUICK_COMMANDS.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'v10gh-chip';
      chip.textContent = item.label;
      chip.dataset.cmd = item.cmd;
      chipsBar.appendChild(chip);
    });

    const termOut = document.createElement('div');
    termOut.className = 'v10gh-term-out';
    termOut.setAttribute('role', 'log');
    termOut.setAttribute('aria-live', 'polite');

    const termForm = document.createElement('form');
    termForm.className = 'v10gh-term-form';
    termForm.innerHTML = `
      <span class="v10gh-prompt">almanar@k3s:~$</span>
      <input class="v10gh-input" type="text" autocomplete="off" spellcheck="false" placeholder="docker ps | kubectl get pods | keda status" />
    `;
    const termInput = termForm.querySelector('.v10gh-input');

    termWrap.appendChild(chipsBar);
    termWrap.appendChild(termOut);
    termWrap.appendChild(termForm);

    body.appendChild(metricsTitle);
    body.appendChild(chartsGrid);
    body.appendChild(racksTitle);
    body.appendChild(racksGrid);
    body.appendChild(termTitle);
    body.appendChild(termWrap);

    drawer.appendChild(header);
    drawer.appendChild(body);
    root.appendChild(pillBtn);
    root.appendChild(drawer);
    mount.appendChild(root);

    const clusterBadge = header.querySelector('[data-role="cluster-badge"]');
    const kedaPill = header.querySelector('[data-role="keda-pill"]');
    const rackSummary = racksTitle.querySelector('[data-role="rack-summary"]');

    function appendLog(text, level) {
      if (destroyed) return;
      const cls = `v10gh-log-${['info', 'ok', 'warn', 'err', 'cmd', 'muted'].includes(level) ? level : 'info'}`;
      const line = document.createElement('div');
      line.className = `v10gh-log-line ${cls}`;
      line.textContent = String(text == null ? '' : text);
      termOut.appendChild(line);
      while (termOut.childNodes.length > MAX_LOG_LINES) {
        termOut.removeChild(termOut.firstChild);
      }
      termOut.scrollTop = termOut.scrollHeight;
    }

    function clearLog() {
      termOut.innerHTML = '';
    }

    function setOpen(next) {
      isOpen = Boolean(next);
      root.classList.toggle('is-open', isOpen);
      if (isOpen && termInput && typeof termInput.focus === 'function') {
        try { termInput.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
    }

    function renderMetrics(m) {
      // Cluster status badge
      const statusText = m.clusterStatus || 'k3s READY';
      clusterBadge.textContent = statusText;
      const statusLower = statusText.toLowerCase();
      clusterBadge.classList.remove('v10gh-badge-ready', 'v10gh-badge-warn', 'v10gh-badge-err');
      if (statusLower.includes('err') || statusLower.includes('down') || statusLower.includes('fail')) {
        clusterBadge.classList.add('v10gh-badge-err');
      } else if (statusLower.includes('warn') || statusLower.includes('degrad') || statusLower.includes('scale')) {
        clusterBadge.classList.add('v10gh-badge-warn');
      } else {
        clusterBadge.classList.add('v10gh-badge-ready');
      }

      // KEDA mode pill
      kedaPill.textContent = m.kedaMode.startsWith('KEDA') ? m.kedaMode : `KEDA ${m.kedaMode}`;

      // 5 Sparklines
      for (let i = 0; i < METRIC_DEFS.length; i++) {
        const def = METRIC_DEFS[i];
        const el = metricEls[def.key];
        const val = m[def.key];
        el.val.textContent = `${formatMetricValue(def.key, val)}${def.unit}`;
        el.spark.innerHTML = buildSparklineSvg(history[def.key], def.max, def.color, `${uid}_${def.key}`);
      }

      // 8-Rack Matrix
      let totalPods = 0;
      for (let i = 0; i < 8; i++) {
        const r = m.racks[i];
        const el = rackEls[i];
        totalPods += r.pods;
        const ledColor = ledColorForState(r.state);
        el.id.textContent = r.id;
        el.pods.textContent = `${r.pods} ${r.pods === 1 ? 'Pod' : 'Pods'}`;
        el.led.style.background = ledColor;
        el.led.style.boxShadow = r.state === 'idle' ? 'none' : `0 0 7px ${ledColor}`;
        el.cell.style.borderColor = r.state === 'error'
          ? 'rgba(239,68,68,0.55)'
          : r.state === 'warn'
            ? 'rgba(245,158,11,0.45)'
            : r.state === 'active'
              ? 'rgba(16,185,129,0.38)'
              : 'rgba(148,163,184,0.22)';
      }
      if (rackSummary) {
        rackSummary.textContent = `${totalPods} Pods`;
      }
    }

    function executeCommand(rawCmd) {
      const cmd = String(rawCmd || '').trim();
      if (!cmd) return null;
      if (cmdHistory[cmdHistory.length - 1] !== cmd) {
        cmdHistory.push(cmd);
      }
      cmdHistoryIndex = cmdHistory.length;
      appendLog(`$ ${cmd}`, 'cmd');

      if (cmd.toLowerCase() === 'clear') {
        clearLog();
        return null;
      }

      let result;
      if (onCommand) {
        try {
          result = onCommand(cmd);
        } catch (err) {
          appendLog(err && err.message ? err.message : String(err), 'err');
          return null;
        }
      }

      const handleResult = (res) => {
        if (res == null) {
          const fallback = builtInRun(cmd);
          if (fallback && fallback.text) appendLog(fallback.text, fallback.level);
          return fallback;
        }
        if (typeof res === 'string') {
          appendLog(res, 'ok');
          return res;
        }
        if (typeof res === 'object') {
          const msg = res.output ?? res.text ?? res.message ?? '';
          const lvl = res.level || res.type || (res.ok === false ? 'err' : 'ok');
          if (msg) appendLog(msg, lvl);
          return res;
        }
        return res;
      };

      if (result && typeof result.then === 'function') {
        return result.then(handleResult, (err) => {
          appendLog(err && err.message ? err.message : String(err), 'err');
        });
      }
      return handleResult(result);
    }

    function handleTrigger(action) {
      if (action === 'close') {
        setOpen(false);
        return;
      }
      if (action === 'keda-burst') {
        appendLog('▶ تشغيل KEDA Burst (0→N→0)', 'warn');
        if (onTrigger) onTrigger('keda-burst');
        else executeCommand('keda trigger');
      } else if (action === 'scale-zero') {
        appendLog('■ إطفاء الخمول (scale to 0)', 'warn');
        if (onTrigger) onTrigger('scale-zero');
        else executeCommand('kubectl scale 0');
      } else if (action === 'deploy-llm') {
        appendLog('◆ نشر LLM workload على عقد GPU', 'ok');
        if (onTrigger) onTrigger('deploy-llm');
        else executeCommand('kubectl apply -f llm-deploy.yaml');
      }
    }

    // Event bindings
    const onPillClick = () => setOpen(true);
    const onHeaderClick = (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
      if (btn) handleTrigger(btn.dataset.action);
    };
    const onChipsClick = (ev) => {
      const chip = ev.target && ev.target.closest ? ev.target.closest('[data-cmd]') : null;
      if (!chip) return;
      const cmd = chip.dataset.cmd;
      termInput.value = '';
      executeCommand(cmd);
    };
    const onFormSubmit = (ev) => {
      ev.preventDefault();
      const cmd = termInput.value;
      termInput.value = '';
      executeCommand(cmd);
    };
    const onInputKeyDown = (ev) => {
      if (ev.key === 'ArrowUp') {
        if (!cmdHistory.length) return;
        ev.preventDefault();
        cmdHistoryIndex = Math.max(0, cmdHistoryIndex - 1);
        termInput.value = cmdHistory[cmdHistoryIndex] || '';
      } else if (ev.key === 'ArrowDown') {
        if (!cmdHistory.length) return;
        ev.preventDefault();
        cmdHistoryIndex = Math.min(cmdHistory.length, cmdHistoryIndex + 1);
        termInput.value = cmdHistoryIndex < cmdHistory.length ? cmdHistory[cmdHistoryIndex] : '';
      }
    };

    pillBtn.addEventListener('click', onPillClick);
    header.addEventListener('click', onHeaderClick);
    chipsBar.addEventListener('click', onChipsClick);
    termForm.addEventListener('submit', onFormSubmit);
    termInput.addEventListener('keydown', onInputKeyDown);

    // Initial welcome line & empty sparkline render
    appendLog('Al-Manar V10 Grand Lab — Telemetry Terminal ready. Type "help".', 'muted');
    pushHistory(latest);
    renderMetrics(latest);

    return {
      element: root,
      open() { setOpen(true); },
      close() { setOpen(false); },
      toggle() { setOpen(!isOpen); return isOpen; },
      isOpen() { return isOpen; },
      update(snapshot, telemetry) {
        if (destroyed) return latest;
        latest = normalizeTelemetry(snapshot, telemetry);
        pushHistory(latest);
        renderMetrics(latest);
        return latest;
      },
      appendLog,
      clearLog,
      executeCommand,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        pillBtn.removeEventListener('click', onPillClick);
        header.removeEventListener('click', onHeaderClick);
        chipsBar.removeEventListener('click', onChipsClick);
        termForm.removeEventListener('submit', onFormSubmit);
        termInput.removeEventListener('keydown', onInputKeyDown);
        if (root.parentNode) root.parentNode.removeChild(root);
      },
    };
  }

  return { createGrafanaHud };
});
