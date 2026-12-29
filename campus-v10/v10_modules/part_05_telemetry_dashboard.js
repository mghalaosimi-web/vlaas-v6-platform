(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof root !== 'undefined' && root) {
    root.V10_06_TELEMETRY = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  const DEFAULT_OPTS = {
    name: 'telemetry_wall_display',
    width: 2.8,
    height: 1.15,
    depth: 0.048,
    bezel: 0.032,
    frameDepth: 0.036,
    wallStandOff: 0.022,
    canvasWidth: 1280,
    canvasHeight: 526,
    refreshHz: 4,
    glowColor: 0x38bdf8,
    frameColor: 0xaab4c0,
    innerBezelColor: 0x0f1520,
    bracketColor: 0x262f3b,
    title: 'AL-MANAR NOC  //  LIVE TELEMETRY DASHBOARD',
    subtitle: 'LAB-CLUSTER-01  •  NETWORK & THERMAL MONITOR',
    castShadow: true,
    receiveShadow: true,
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function thermalColor(tempC) {
    // Smooth thermal ramp from 18°C (cool cyan/blue) to 29°C (warm amber/red)
    const n = clamp((tempC - 18) / 11, 0, 1);
    let r, g, b;
    if (n < 0.33) {
      const k = n / 0.33;
      r = Math.round(lerp(18, 22, k));
      g = Math.round(lerp(116, 178, k));
      b = Math.round(lerp(218, 174, k));
    } else if (n < 0.66) {
      const k = (n - 0.33) / 0.33;
      r = Math.round(lerp(22, 234, k));
      g = Math.round(lerp(178, 179, k));
      b = Math.round(lerp(174, 42, k));
    } else {
      const k = (n - 0.66) / 0.34;
      r = Math.round(lerp(234, 239, k));
      g = Math.round(lerp(179, 68, k));
      b = Math.round(lerp(42, 68, k));
    }
    return `rgb(${r},${g},${b})`;
  }

  function createFrameGeometry(THREE, outerW, outerH, bezelW, depth) {
    const hw = outerW * 0.5;
    const hh = outerH * 0.5;
    const r = 0.018;

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const iw = hw - bezelW;
    const ih = hh - bezelW;
    const ir = 0.006;
    const hole = new THREE.Path();
    hole.moveTo(-iw + ir, -ih);
    hole.lineTo(iw - ir, -ih);
    hole.quadraticCurveTo(iw, -ih, iw, -ih + ir);
    hole.lineTo(iw, ih - ir);
    hole.quadraticCurveTo(iw, ih, iw - ir, ih);
    hole.lineTo(-iw + ir, ih);
    hole.quadraticCurveTo(-iw, ih, -iw, ih - ir);
    hole.lineTo(-iw, -ih + ir);
    hole.quadraticCurveTo(-iw, -ih, -iw + ir, -ih);
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelOffset: 0,
      bevelSegments: 3,
      curveSegments: 6,
    });
    geo.computeVertexNormals();
    return geo;
  }

  function createGlowTexture(THREE) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(256, 64, 18, 256, 64, 240);
    grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.55)');
    grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.22)');
    grad.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  function createTelemetryState(opts) {
    const netSamples = 36;
    const rxHistory = [];
    const txHistory = [];
    for (let i = 0; i < netSamples; i++) {
      const p = i * 0.28;
      rxHistory.push(4.2 + Math.sin(p) * 1.15 + Math.cos(p * 1.7) * 0.55);
      txHistory.push(2.1 + Math.cos(p * 0.85) * 0.7 + Math.sin(p * 2.1) * 0.35);
    }

    const rackCols = 4;
    const rackRows = 5;
    const rackTemps = new Float32Array(rackCols * rackRows);
    for (let r = 0; r < rackRows; r++) {
      for (let c = 0; c < rackCols; c++) {
        const idx = r * rackCols + c;
        rackTemps[idx] = 19.6 + r * 1.45 + c * 0.6 + ((idx * 7) % 5) * 0.35;
      }
    }

    return {
      title: opts.title,
      subtitle: opts.subtitle,
      cpu: 54,
      ram: 68,
      gpu: 42,
      rxGbps: rxHistory[rxHistory.length - 1],
      txGbps: txHistory[txHistory.length - 1],
      rxHistory,
      txHistory,
      rackCols,
      rackRows,
      rackTemps,
      upsLoad: 62,
      upsBattery: 94,
      ubuntuVms: 14,
      kaliVms: 8,
      lastSampleT: -1,
      lastDrawT: -Infinity,
      clockSec: 0,
    };
  }

  function stepTelemetryState(state, t) {
    const safeT = Number.isFinite(t) ? t : state.clockSec + 0.25;
    state.clockSec = safeT;

    // Smooth deterministic metrics
    state.cpu = clamp(52 + Math.sin(safeT * 0.75) * 18 + Math.cos(safeT * 1.9) * 7, 14, 96);
    state.ram = clamp(69 + Math.sin(safeT * 0.22) * 8 + Math.cos(safeT * 0.61) * 3, 38, 94);
    state.gpu = clamp(44 + Math.sin(safeT * 0.92 + 1.2) * 24 + Math.cos(safeT * 2.3) * 8, 8, 98);

    // Network throughput history sample
    const rx = clamp(4.8 + Math.sin(safeT * 1.15) * 1.7 + Math.cos(safeT * 2.7) * 0.85, 0.8, 9.8);
    const tx = clamp(2.5 + Math.cos(safeT * 0.95) * 1.05 + Math.sin(safeT * 2.15) * 0.52, 0.4, 7.6);
    state.rxGbps = rx;
    state.txGbps = tx;

    if (state.lastSampleT < 0 || Math.abs(safeT - state.lastSampleT) >= 0.2) {
      state.rxHistory.push(rx);
      state.txHistory.push(tx);
      if (state.rxHistory.length > 36) state.rxHistory.shift();
      if (state.txHistory.length > 36) state.txHistory.shift();
      state.lastSampleT = safeT;
    }

    // Rack thermal heatmap bounded to 18°C–29°C
    for (let r = 0; r < state.rackRows; r++) {
      for (let c = 0; c < state.rackCols; c++) {
        const idx = r * state.rackCols + c;
        const base = 19.2 + r * 1.55 + (c === 1 || c === 2 ? 1.15 : 0.2);
        const wave = Math.sin(safeT * 0.42 + idx * 0.65) * 1.35 + Math.cos(safeT * 0.88 + r * 1.1) * 0.55;
        state.rackTemps[idx] = clamp(base + wave, 18.0, 29.0);
      }
    }

    // UPS load & battery
    state.upsLoad = clamp(61 + Math.sin(safeT * 0.35) * 9 + Math.cos(safeT * 0.9) * 3, 28, 92);
    state.upsBattery = clamp(96 + Math.sin(safeT * 0.08) * 3, 85, 100);

    // Active Ubuntu & Kali VM counts
    state.ubuntuVms = 14 + Math.round(Math.sin(safeT * 0.17) * 2);
    state.kaliVms = 8 + Math.round(Math.cos(safeT * 0.21 + 0.7) * 1.4);
  }

  function drawGauge(ctx, cx, cy, r, pct, color, label, sublabel) {
    // Track ring
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 13;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();

    // Active arc
    const startAngle = Math.PI * 0.75;
    const sweep = Math.PI * 1.5 * clamp(pct / 100, 0, 1);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
    ctx.stroke();

    // Inner subtle ring
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 13, 0, Math.PI * 2);
    ctx.stroke();

    // Percentage value
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(pct)}%`, cx, cy - 3);

    // Label
    ctx.fillStyle = color;
    ctx.font = 'bold 13px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText(label, cx, cy + 23);

    // Sublabel
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(sublabel, cx, cy + r + 15);
    ctx.restore();
  }

  function renderTelemetryCanvas(ctx, w, h, state) {
    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#07111d');
    bg.addColorStop(1, '#040911');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle scan/grid texture
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Header bar
    const pad = 18;
    const headerH = 50;
    drawRoundedRect(ctx, pad, pad, w - pad * 2, headerH, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent bar on left of header
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(pad + 1, pad + 10, 4, headerH - 20);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 20px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.title, pad + 18, pad + headerH * 0.5 - 6);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(state.subtitle, pad + 18, pad + headerH * 0.5 + 14);

    // LIVE badge + uptime clock
    const livePulse = 0.55 + 0.45 * Math.sin(state.clockSec * 5.0);
    drawRoundedRect(ctx, w - pad - 245, pad + 11, 86, 28, 14);
    ctx.fillStyle = 'rgba(14, 116, 144, 0.32)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w - pad - 226, pad + 25, 5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(52, 211, 153, ${livePulse.toFixed(2)})`;
    ctx.fill();

    ctx.fillStyle = '#ecfeff';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LIVE', w - pad - 213, pad + 25);

    const totalSec = Math.floor(Math.max(0, state.clockSec)) + 124560;
    const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0');
    const mm = String(Math.floor(totalSec / 60) % 60).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 14px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`UTC ${hh}:${mm}:${ss}`, w - pad - 18, pad + 25);

    // Layout: 3 main columns below header
    const topY = pad + headerH + 14;
    const contentH = h - topY - pad;
    const gap = 14;

    const col1W = Math.round((w - pad * 2 - gap * 2) * 0.34);
    const col2W = Math.round((w - pad * 2 - gap * 2) * 0.36);
    const col3W = w - pad * 2 - gap * 2 - col1W - col2W;

    const col1X = pad;
    const col2X = col1X + col1W + gap;
    const col3X = col2X + col2W + gap;

    // ── Panel 1: Compute Circular Gauges (CPU / RAM / GPU) ──────────────────
    const p1TopH = Math.round(contentH * 0.57);
    const p1BotH = contentH - p1TopH - gap;

    drawRoundedRect(ctx, col1X, topY, col1W, p1TopH, 8);
    ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('COMPUTE UTILIZATION', col1X + 16, topY + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.fillText('3 NODES ONLINE', col1X + col1W - 16, topY + 20);

    const gY = topY + p1TopH * 0.54;
    const gR = 48;
    const gStep = col1W / 3;
    drawGauge(ctx, col1X + gStep * 0.5, gY, gR, state.cpu, '#38bdf8', 'CPU', '32c • 3.8GHz');
    drawGauge(ctx, col1X + gStep * 1.5, gY, gR, state.ram, '#2dd4bf', 'RAM', `${Math.round(state.ram * 1.28)} / 128GB`);
    drawGauge(ctx, col1X + gStep * 2.5, gY, gR, state.gpu, '#a78bfa', 'GPU', 'RTX • 61°C');

    // ── Panel 1 Bottom: Active VMs (Ubuntu / Kali) ──────────────────────────
    const vmY = topY + p1TopH + gap;
    drawRoundedRect(ctx, col1X, vmY, col1W, p1BotH, 8);
    ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ACTIVE VIRTUAL MACHINES', col1X + 16, vmY + 22);

    const totalVms = state.ubuntuVms + state.kaliVms;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#34d399';
    ctx.fillText(`${totalVms} RUNNING`, col1X + col1W - 16, vmY + 22);

    const vmCardW = (col1W - 44) * 0.5;
    const vmCardY = vmY + 40;
    const vmCardH = p1BotH - 56;

    // Ubuntu VM card
    drawRoundedRect(ctx, col1X + 16, vmCardY, vmCardW, vmCardH, 6);
    ctx.fillStyle = 'rgba(234, 88, 12, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fdba74';
    ctx.font = 'bold 12px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('UBUNTU LTS', col1X + 28, vmCardY + 22);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(String(state.ubuntuVms), col1X + 28, vmCardY + 60);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('LAB WORKSTATIONS', col1X + 28, vmCardY + vmCardH - 18);

    // Kali VM card
    const kaliX = col1X + 28 + vmCardW;
    drawRoundedRect(ctx, kaliX, vmCardY, vmCardW, vmCardH, 6);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.fillText('KALI LINUX', kaliX + 12, vmCardY + 22);
    ctx.fillStyle = '#f0f9ff';
    ctx.font = 'bold 34px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(String(state.kaliVms), kaliX + 12, vmCardY + 60);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('SEC SANDBOX NODES', kaliX + 12, vmCardY + vmCardH - 18);

    // ── Panel 2 Top: Real-Time Network Throughput Sparkline (Gbps) ──────────
    const p2TopH = Math.round(contentH * 0.62);
    const p2BotH = contentH - p2TopH - gap;

    drawRoundedRect(ctx, col2X, topY, col2W, p2TopH, 8);
    ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('NETWORK THROUGHPUT (10G UPLINK)', col2X + 16, topY + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(`RX ${state.rxGbps.toFixed(2)} Gbps`, col2X + col2W - 135, topY + 20);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`TX ${state.txGbps.toFixed(2)} Gbps`, col2X + col2W - 16, topY + 20);

    const chartX = col2X + 46;
    const chartY = topY + 42;
    const chartW = col2W - 64;
    const chartH = p2TopH - 68;
    const maxGbps = 10;

    // Horizontal gridlines & axis labels
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const val = (maxGbps / 4) * i;
      const gy = chartY + chartH - (val / maxGbps) * chartH;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(chartX, gy);
      ctx.lineTo(chartX + chartW, gy);
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.fillText(`${val.toFixed(1)}`, chartX - 6, gy);
    }

    const drawSeries = (series, strokeColor, fillColor) => {
      if (series.length < 2) return;
      ctx.beginPath();
      for (let i = 0; i < series.length; i++) {
        const px = chartX + (i / (series.length - 1)) * chartW;
        const py = chartY + chartH - clamp(series[i] / maxGbps, 0, 1) * chartH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.lineTo(chartX, chartY + chartH);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
    };

    drawSeries(state.rxHistory, '#38bdf8', 'rgba(56, 189, 248, 0.18)');
    drawSeries(state.txHistory, '#34d399', 'rgba(52, 211, 153, 0.12)');

    // Peak summary footer
    const peakRx = Math.max.apply(null, state.rxHistory);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(`PEAK RX: ${peakRx.toFixed(2)} Gbps   •   LATENCY: 0.42 ms   •   LOSS: 0.00%`, col2X + 16, topY + p2TopH - 13);

    // ── Panel 2 Bottom: UPS Load & Battery Bar ──────────────────────────────
    const upsY = topY + p2TopH + gap;
    drawRoundedRect(ctx, col2X, upsY, col2W, p2BotH, 8);
    ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('UPS POWER & BATTERY STATUS', col2X + 16, upsY + 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#34d399';
    ctx.fillText('AC ONLINE  •  6000 VA', col2X + col2W - 16, upsY + 22);

    const barX = col2X + 16;
    const barW = col2W - 32;
    const drawBar = (y, label, valText, pct, fill) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillText(label, barX, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(valText, barX + barW, y);

      drawRoundedRect(ctx, barX, y + 10, barW, 18, 6);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
      ctx.fill();

      const fillW = Math.max(12, barW * clamp(pct / 100, 0, 1));
      drawRoundedRect(ctx, barX, y + 10, fillW, 18, 6);
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const kw = (state.upsLoad * 0.048).toFixed(2);
    const runtimeMin = Math.round(state.upsBattery * 0.48);
    drawBar(upsY + 48, 'UPS LOAD', `${Math.round(state.upsLoad)}%  (${kw} kW)`, state.upsLoad, state.upsLoad > 82 ? '#f59e0b' : '#38bdf8');
    drawBar(upsY + 98, 'BATTERY RESERVE', `${Math.round(state.upsBattery)}%  (~${runtimeMin} min)`, state.upsBattery, '#34d399');

    // ── Panel 3: Server Rack Thermal Heatmap (18°C–29°C) ────────────────────
    drawRoundedRect(ctx, col3X, topY, col3W, contentH, 8);
    ctx.fillStyle = 'rgba(11, 20, 34, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText('RACK THERMAL HEATMAP', col3X + 16, topY + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('18°C – 29°C', col3X + col3W - 16, topY + 20);

    const hmPad = 16;
    const hmX = col3X + hmPad;
    const hmY = topY + 38;
    const hmW = col3W - hmPad * 2;
    const hmH = contentH - 112;
    const cGap = 7;
    const cellW = (hmW - cGap * (state.rackCols - 1)) / state.rackCols;
    const cellH = (hmH - cGap * (state.rackRows - 1)) / state.rackRows;

    let minT = Infinity;
    let maxT = -Infinity;
    let sumT = 0;
    for (let r = 0; r < state.rackRows; r++) {
      for (let c = 0; c < state.rackCols; c++) {
        const idx = r * state.rackCols + c;
        const temp = state.rackTemps[idx];
        if (temp < minT) minT = temp;
        if (temp > maxT) maxT = temp;
        sumT += temp;

        const cx = hmX + c * (cellW + cGap);
        const cy = hmY + r * (cellH + cGap);
        drawRoundedRect(ctx, cx, cy, cellW, cellH, 5);
        ctx.fillStyle = thermalColor(temp);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(`${temp.toFixed(1)}°`, cx + cellW * 0.5, cy + cellH * 0.5 - 6);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.fillText(`R${r + 1}·N${c + 1}`, cx + cellW * 0.5, cy + cellH * 0.5 + 11);
      }
    }

    // Legend gradient bar (18°C–29°C)
    const legY = hmY + hmH + 18;
    const legGrad = ctx.createLinearGradient(hmX, 0, hmX + hmW, 0);
    legGrad.addColorStop(0.0, thermalColor(18));
    legGrad.addColorStop(0.35, thermalColor(21.8));
    legGrad.addColorStop(0.68, thermalColor(25.5));
    legGrad.addColorStop(1.0, thermalColor(29));
    drawRoundedRect(ctx, hmX, legY, hmW, 12, 6);
    ctx.fillStyle = legGrad;
    ctx.fill();

    const avgT = sumT / (state.rackRows * state.rackCols);
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`MIN ${minT.toFixed(1)}°C`, hmX, legY + 18);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`AVG ${avgT.toFixed(1)}°C`, hmX + hmW * 0.5, legY + 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`MAX ${maxT.toFixed(1)}°C`, hmX + hmW, legY + 18);
  }

  function createTelemetryWallDisplay(THREE, opts) {
    if (!THREE) {
      throw new Error('createTelemetryWallDisplay requires a THREE instance');
    }
    const cfg = Object.assign({}, DEFAULT_OPTS, opts || {});
    const group = new THREE.Group();
    group.name = cfg.name;

    const disposableGeometries = [];
    const disposableMaterials = [];
    const disposableTextures = [];

    const trackGeo = (g) => { disposableGeometries.push(g); return g; };
    const trackMat = (m) => { disposableMaterials.push(m); return m; };
    const trackTex = (t) => { if (t) disposableTextures.push(t); return t; };

    const W = cfg.width;
    const H = cfg.height;
    const bezel = cfg.bezel;
    const screenW = W - bezel * 2;
    const screenH = H - bezel * 2;

    // Materials (ONLY MeshStandardMaterial / MeshBasicMaterial)
    const aluminumMat = trackMat(new THREE.MeshStandardMaterial({
      color: cfg.frameColor,
      metalness: 0.86,
      roughness: 0.28,
    }));

    const innerBezelMat = trackMat(new THREE.MeshStandardMaterial({
      color: cfg.innerBezelColor,
      metalness: 0.25,
      roughness: 0.62,
    }));

    const chassisMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0x18202c,
      metalness: 0.55,
      roughness: 0.48,
    }));

    const bracketMat = trackMat(new THREE.MeshStandardMaterial({
      color: cfg.bracketColor,
      metalness: 0.78,
      roughness: 0.36,
    }));

    const boltMat = trackMat(new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.92,
      roughness: 0.22,
    }));

    const glowBarMat = trackMat(new THREE.MeshBasicMaterial({
      color: cfg.glowColor,
      transparent: true,
      opacity: 0.82,
    }));

    const ledMat = trackMat(new THREE.MeshBasicMaterial({
      color: 0x34d399,
    }));

    // 1. Rear wall-mounted chassis body
    const backZ = cfg.wallStandOff;
    const chassisGeo = trackGeo(new THREE.BoxGeometry(W - 0.04, H - 0.04, cfg.depth));
    const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
    chassisMesh.name = 'telemetry_chassis';
    chassisMesh.position.set(0, 0, backZ + cfg.depth * 0.5);
    chassisMesh.castShadow = cfg.castShadow;
    chassisMesh.receiveShadow = cfg.receiveShadow;
    group.add(chassisMesh);

    // 2. Inner recessed bezel backing
    const bezelBackGeo = trackGeo(new THREE.BoxGeometry(W - 0.018, H - 0.018, 0.014));
    const bezelBackMesh = new THREE.Mesh(bezelBackGeo, innerBezelMat);
    bezelBackMesh.name = 'telemetry_inner_bezel';
    bezelBackMesh.position.set(0, 0, backZ + cfg.depth + 0.004);
    bezelBackMesh.receiveShadow = cfg.receiveShadow;
    group.add(bezelBackMesh);

    // 3. Slim beveled aluminum outer frame
    const frameGeo = trackGeo(createFrameGeometry(THREE, W, H, bezel, cfg.frameDepth));
    const frameMesh = new THREE.Mesh(frameGeo, aluminumMat);
    frameMesh.name = 'telemetry_aluminum_frame';
    frameMesh.position.set(0, 0, backZ + cfg.depth - 0.006);
    frameMesh.castShadow = cfg.castShadow;
    frameMesh.receiveShadow = cfg.receiveShadow;
    group.add(frameMesh);

    // 4. Corner mounting brackets + bolts (4 corners, anchored flush to wall z=0)
    const bracketGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, backZ + 0.016));
    const flangeGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.022, 0.012));
    const boltGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.016, 6));
    const cornerSigns = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    cornerSigns.forEach(([sx, sy], i) => {
      const bx = sx * (W * 0.5 - 0.095);
      const by = sy * (H * 0.5 - 0.095);

      const post = new THREE.Mesh(bracketGeo, bracketMat);
      post.name = `telemetry_corner_bracket_${i}`;
      post.position.set(bx, by, (backZ + 0.016) * 0.5);
      post.castShadow = cfg.castShadow;
      group.add(post);

      // Subtle outer lip/clamp wrapping slightly around corner edge
      const clampBar = new THREE.Mesh(flangeGeo, bracketMat);
      clampBar.name = `telemetry_corner_flange_${i}`;
      clampBar.position.set(sx * (W * 0.5 - 0.072), sy * (H * 0.5 + 0.005), backZ + 0.018);
      group.add(clampBar);

      const bolt = new THREE.Mesh(boltGeo, boltMat);
      bolt.name = `telemetry_corner_bolt_${i}`;
      bolt.rotation.x = Math.PI * 0.5;
      bolt.position.set(sx * (W * 0.5 - 0.072), sy * (H * 0.5 + 0.005), backZ + 0.026);
      group.add(bolt);
    });

    // Horizontal wall-cleat mounting rail behind the chassis
    const railGeo = trackGeo(new THREE.BoxGeometry(W * 0.72, 0.06, backZ));
    const railMeshTop = new THREE.Mesh(railGeo, bracketMat);
    railMeshTop.name = 'telemetry_mount_rail_top';
    railMeshTop.position.set(0, H * 0.28, backZ * 0.5);
    group.add(railMeshTop);

    const railMeshBot = new THREE.Mesh(railGeo, bracketMat);
    railMeshBot.name = 'telemetry_mount_rail_bottom';
    railMeshBot.position.set(0, -H * 0.28, backZ * 0.5);
    group.add(railMeshBot);

    // 5. Subtle Sky Cyan back-glow bars (top + bottom) & rear wall halo
    const glowBarGeo = trackGeo(new THREE.BoxGeometry(W * 0.84, 0.012, 0.012));
    const topGlowBar = new THREE.Mesh(glowBarGeo, glowBarMat);
    topGlowBar.name = 'telemetry_backglow_bar_top';
    topGlowBar.position.set(0, H * 0.5 - 0.026, backZ * 0.65);
    group.add(topGlowBar);

    const botGlowBar = new THREE.Mesh(glowBarGeo, glowBarMat);
    botGlowBar.name = 'telemetry_backglow_bar_bottom';
    botGlowBar.position.set(0, -H * 0.5 + 0.026, backZ * 0.65);
    group.add(botGlowBar);

    const haloTex = trackTex(createGlowTexture(THREE));
    const haloMat = trackMat(new THREE.MeshBasicMaterial({
      color: cfg.glowColor,
      map: haloTex || null,
      transparent: true,
      opacity: haloTex ? 0.52 : 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    const haloGeo = trackGeo(new THREE.PlaneGeometry(W + 0.36, H + 0.28));
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.name = 'telemetry_wall_halo';
    haloMesh.position.set(0, 0, 0.004);
    group.add(haloMesh);

    // Bottom status LED pill
    const ledGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.006, 0.006));
    const ledMesh = new THREE.Mesh(ledGeo, ledMat);
    ledMesh.name = 'telemetry_status_led';
    ledMesh.position.set(W * 0.5 - 0.14, -H * 0.5 + bezel * 0.45, backZ + cfg.depth + cfg.frameDepth + 0.002);
    group.add(ledMesh);

    // 6. Live CanvasTexture Screen (guarded by typeof document !== 'undefined')
    const state = createTelemetryState(cfg);
    let canvas = null;
    let ctx = null;
    let screenTexture = null;

    if (typeof document !== 'undefined') {
      canvas = document.createElement('canvas');
      canvas.width = cfg.canvasWidth;
      canvas.height = cfg.canvasHeight;
      ctx = canvas.getContext('2d');
      if (ctx) {
        renderTelemetryCanvas(ctx, canvas.width, canvas.height, state);
      }
      screenTexture = trackTex(new THREE.CanvasTexture(canvas));
      if ('colorSpace' in screenTexture && THREE.SRGBColorSpace) {
        screenTexture.colorSpace = THREE.SRGBColorSpace;
      }
      screenTexture.anisotropy = 4;
      screenTexture.needsUpdate = true;
    }

    const screenMat = trackMat(screenTexture
      ? new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: screenTexture,
          emissive: 0xffffff,
          emissiveMap: screenTexture,
          emissiveIntensity: 0.78,
          roughness: 0.22,
          metalness: 0.06,
        })
      : new THREE.MeshBasicMaterial({
          color: 0x0a1c2e,
        }));

    const screenGeo = trackGeo(new THREE.PlaneGeometry(screenW, screenH));
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.name = 'telemetry_screen';
    screenMesh.position.set(0, 0, backZ + cfg.depth + 0.013);
    group.add(screenMesh);

    // Optional transform overrides
    if (Array.isArray(cfg.position) && cfg.position.length === 3) {
      group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    }
    if (Array.isArray(cfg.rotation) && cfg.rotation.length === 3) {
      group.rotation.set(cfg.rotation[0], cfg.rotation[1], cfg.rotation[2]);
    }

    const redrawInterval = 1 / Math.max(0.5, cfg.refreshHz);

    function update(t, forceRedraw) {
      const timeSec = Number.isFinite(t) ? t : state.clockSec + redrawInterval;
      // Subtle continuous breathing on the cyan back-glow (zero canvas cost)
      const pulse = 0.72 + 0.16 * Math.sin(timeSec * 1.4);
      glowBarMat.opacity = pulse;
      if (haloTex) {
        haloMat.opacity = 0.42 + 0.12 * Math.sin(timeSec * 1.4);
      }

      const elapsed = Math.abs(timeSec - state.lastDrawT);
      if (forceRedraw || state.lastDrawT === -Infinity || elapsed >= redrawInterval) {
        stepTelemetryState(state, timeSec);
        if (ctx && canvas && screenTexture) {
          renderTelemetryCanvas(ctx, canvas.width, canvas.height, state);
          screenTexture.needsUpdate = true;
        }
        state.lastDrawT = timeSec;
      }
    }

    function dispose() {
      disposableGeometries.forEach((g) => { if (g && g.dispose) g.dispose(); });
      disposableMaterials.forEach((m) => { if (m && m.dispose) m.dispose(); });
      disposableTextures.forEach((tx) => { if (tx && tx.dispose) tx.dispose(); });
    }

    // Initial render timestamp
    update(0, true);

    const api = {
      group,
      update,
      dispose,
      config: {
        width: W,
        height: H,
        refreshHz: cfg.refreshHz,
        canvasWidth: cfg.canvasWidth,
        canvasHeight: cfg.canvasHeight,
      },
      refs: {
        frameMesh,
        chassisMesh,
        screenMesh,
        topGlowBar,
        botGlowBar,
        haloMesh,
        ledMesh,
        screenTexture,
      },
      state,
    };

    group.userData.telemetryDisplay = api;
    group.userData.update = update;
    group.userData.dispose = dispose;
    return api;
  }

  return {
    createTelemetryWallDisplay,
  };
});
