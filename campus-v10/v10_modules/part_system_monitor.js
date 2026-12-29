/**
 * V10_04 System Monitor — Offline, self-contained Ubuntu GNOME / Yaru dark UI
 * Vanilla JavaScript, zero external CDNs, Node.js headless-safe.
 */
(function (root) {
  'use strict';

  var HISTORY_LEN = 60;
  var STYLE_ID = 'v10-sm-yaru-styles';

  var COLORS = {
    bg: '#242424',
    surface: '#2e2e2e',
    surfaceAlt: '#363636',
    border: '#3e3e3e',
    borderLight: '#4a4a4a',
    text: '#f2f2f2',
    textMuted: '#a6a6a6',
    textDim: '#7d7d7d',
    orange: '#e95420',
    blue: '#3584e4',
    green: '#26a269',
    yellow: '#f6d32d',
    purple: '#9141ac',
    red: '#e01b24',
    cyan: '#33d17a',
    grid: 'rgba(255, 255, 255, 0.06)'
  };

  var CORE_COLORS = [COLORS.orange, COLORS.blue, COLORS.green, COLORS.yellow];

  function hasDOM() {
    return typeof window !== 'undefined' && typeof document !== 'undefined' && !!document.createElement;
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function createSeededRandom(seed) {
    var s = (seed >>> 0) || 1337;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createInitialProcesses() {
    return [
      { pid: 1, name: 'systemd', command: '/sbin/init splash', user: 'root', cpu: 0.4, mem: 0.09, status: 'Sleeping', threads: 1, protected: true, cpuWeights: [0.25, 0.25, 0.25, 0.25] },
      { pid: 412, name: 'systemd-journald', command: '/lib/systemd/systemd-journald', user: 'root', cpu: 0.2, mem: 0.14, status: 'Sleeping', threads: 1, protected: true, cpuWeights: [0.3, 0.2, 0.3, 0.2] },
      { pid: 785, name: 'sshd', command: 'sshd: /usr/sbin/sshd -D', user: 'root', cpu: 0.1, mem: 0.06, status: 'Sleeping', threads: 1, protected: false, cpuWeights: [0.1, 0.4, 0.3, 0.2] },
      { pid: 1024, name: 'pulseaudio', command: '/usr/bin/pulseaudio --daemonize=no', user: 'ubuntu', cpu: 1.4, mem: 0.28, status: 'Running', threads: 4, protected: false, cpuWeights: [0.15, 0.35, 0.35, 0.15] },
      { pid: 1188, name: 'Xwayland', command: '/usr/bin/Xwayland :0 -rootless', user: 'ubuntu', cpu: 4.8, mem: 0.62, status: 'Running', threads: 3, protected: false, cpuWeights: [0.4, 0.25, 0.2, 0.15] },
      { pid: 1250, name: 'gnome-shell', command: '/usr/bin/gnome-shell --mode=ubuntu', user: 'ubuntu', cpu: 8.6, mem: 1.18, status: 'Running', threads: 12, protected: false, cpuWeights: [0.35, 0.3, 0.2, 0.15] },
      { pid: 1642, name: 'nautilus', command: '/usr/bin/nautilus --gapplication-service', user: 'ubuntu', cpu: 1.2, mem: 0.41, status: 'Sleeping', threads: 6, protected: false, cpuWeights: [0.2, 0.2, 0.3, 0.3] },
      { pid: 2104, name: 'code-oss', command: '/usr/share/code-oss/code-oss --no-sandbox', user: 'ubuntu', cpu: 11.4, mem: 2.34, status: 'Running', threads: 28, protected: false, cpuWeights: [0.3, 0.25, 0.25, 0.2] },
      { pid: 2480, name: 'node vlaas_server.js', command: 'node /opt/vlaas/vlaas_server.js --port 8080', user: 'ubuntu', cpu: 6.2, mem: 1.05, status: 'Running', threads: 11, protected: false, cpuWeights: [0.2, 0.35, 0.15, 0.3] },
      { pid: 2719, name: 'python3 lab_sim.py', command: 'python3 /home/ubuntu/workspace/lab_sim.py --cores 4', user: 'ubuntu', cpu: 18.5, mem: 2.68, status: 'Running', threads: 8, protected: false, cpuWeights: [0.28, 0.26, 0.24, 0.22] },
      { pid: 2945, name: 'almanar-docs', command: '/opt/almanar/almanar-docs --serve --local', user: 'ubuntu', cpu: 3.1, mem: 0.74, status: 'Sleeping', threads: 7, protected: false, cpuWeights: [0.15, 0.2, 0.35, 0.3] }
    ];
  }

  function createFileSystems() {
    return [
      { device: '/dev/nvme0n1p2', directory: '/', type: 'ext4', totalGiB: 120.0, usedGiB: 48.6 },
      { device: '/dev/nvme0n1p1', directory: '/boot/efi', type: 'vfat', totalGiB: 0.51, usedGiB: 0.04 },
      { device: 'tmpfs', directory: '/dev/shm', type: 'tmpfs', totalGiB: 8.0, usedGiB: 0.32 },
      { device: 'vlaas-fs', directory: '/home/ubuntu/workspace', type: 'fuse.vlaas', totalGiB: 64.0, usedGiB: 21.4 },
      { device: '/dev/loop0', directory: '/snap/core22', type: 'squashfs', totalGiB: 0.07, usedGiB: 0.07 },
      { device: '/dev/sdb1', directory: '/mnt/lab-data', type: 'ext4', totalGiB: 256.0, usedGiB: 112.8 }
    ];
  }

  function detectGpuProxy() {
    if (!hasDOM()) {
      return { renderer: 'Headless Proxy (No WebGL)', isSoftware: true, vramTotalMiB: 2048 };
    }
    try {
      var canvas = document.createElement('canvas');
      var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        return { renderer: 'SwiftShader Proxy (Fallback)', isSoftware: true, vramTotalMiB: 2048 };
      }
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      var renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER) || 'WebGL Device');
      var isSoftware = /swiftshader|llvmpipe|software|mesa/i.test(renderer);
      return {
        renderer: renderer,
        isSoftware: isSoftware,
        vramTotalMiB: isSoftware ? 2048 : 4096
      };
    } catch (e) {
      return { renderer: 'SwiftShader Proxy (Restricted)', isSoftware: true, vramTotalMiB: 2048 };
    }
  }

  function injectStyles() {
    if (!hasDOM() || document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.v10-sm-root{font-family:"Ubuntu","Noto Sans Arabic","Segoe UI",system-ui,-apple-system,sans-serif;background:' + COLORS.bg + ';color:' + COLORS.text + ';border:1px solid ' + COLORS.border + ';border-radius:12px;overflow:hidden;display:flex;flex-direction:column;min-height:480px;box-sizing:border-box;box-shadow:0 12px 32px rgba(0,0,0,0.45);}',
      '.v10-sm-root *,.v10-sm-root *::before,.v10-sm-root *::after{box-sizing:border-box;}',
      '.v10-sm-header{background:#1e1e1e;border-bottom:1px solid ' + COLORS.border + ';padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
      '.v10-sm-title-wrap{display:flex;align-items:center;gap:10px;}',
      '.v10-sm-win-dots{display:flex;align-items:center;gap:6px;}',
      '.v10-sm-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}',
      '.v10-sm-dot.orange{background:' + COLORS.orange + ';}',
      '.v10-sm-dot.gray{background:#5c5c5c;}',
      '.v10-sm-title{font-size:14px;font-weight:700;letter-spacing:0.2px;color:' + COLORS.text + ';}',
      '.v10-sm-subtitle{font-size:11px;color:' + COLORS.textMuted + ';direction:ltr;unicode-bidi:isolate;}',
      '.v10-sm-tabs{display:flex;align-items:center;background:#2a2a2a;border:1px solid ' + COLORS.border + ';border-radius:8px;padding:3px;gap:2px;}',
      '.v10-sm-tab{appearance:none;border:none;background:transparent;color:' + COLORS.textMuted + ';font-size:12px;font-weight:600;padding:6px 12px;border-radius:6px;cursor:pointer;transition:background 0.15s,color 0.15s;white-space:nowrap;}',
      '.v10-sm-tab:hover{color:' + COLORS.text + ';background:rgba(255,255,255,0.06);}',
      '.v10-sm-tab.active{background:' + COLORS.orange + ';color:#fff;}',
      '.v10-sm-body{padding:14px;flex:1;overflow:auto;display:flex;flex-direction:column;gap:12px;}',
      '.v10-sm-panel{display:none;flex-direction:column;gap:12px;}',
      '.v10-sm-panel.active{display:flex;}',
      '.v10-sm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}',
      '@media (max-width:780px){.v10-sm-grid{grid-template-columns:1fr;}}',
      '.v10-sm-card{background:' + COLORS.surface + ';border:1px solid ' + COLORS.border + ';border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.v10-sm-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.v10-sm-card-title{font-size:13px;font-weight:700;color:' + COLORS.text + ';}',
      '.v10-sm-card-value{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate;}',
      '.v10-sm-canvas-wrap{position:relative;width:100%;height:128px;background:#1c1c1c;border:1px solid ' + COLORS.border + ';border-radius:7px;overflow:hidden;}',
      '.v10-sm-canvas{display:block;width:100%;height:100%;}',
      '.v10-sm-legend{display:flex;flex-wrap:wrap;gap:10px;font-size:11px;color:' + COLORS.textMuted + ';direction:ltr;}',
      '.v10-sm-legend-item{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;}',
      '.v10-sm-swatch{width:9px;height:9px;border-radius:2px;display:inline-block;}',
      '.v10-sm-meta-row{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:' + COLORS.textMuted + ';flex-wrap:wrap;}',
      '.v10-sm-ltr{direction:ltr;unicode-bidi:isolate;}',
      '.v10-sm-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.v10-sm-search{background:#1b1b1b;border:1px solid ' + COLORS.borderLight + ';border-radius:7px;color:' + COLORS.text + ';padding:6px 10px;font-size:12px;min-width:220px;outline:none;}',
      '.v10-sm-search:focus{border-color:' + COLORS.orange + ';}',
      '.v10-sm-table-wrap{background:' + COLORS.surface + ';border:1px solid ' + COLORS.border + ';border-radius:10px;overflow-x:auto;}',
      '.v10-sm-table{width:100%;border-collapse:collapse;font-size:12px;text-align:left;}',
      '.v10-sm-table th,.v10-sm-table td{padding:8px 10px;border-bottom:1px solid ' + COLORS.border + ';white-space:nowrap;}',
      '.v10-sm-table th{background:#292929;color:' + COLORS.textMuted + ';font-weight:600;user-select:none;}',
      '.v10-sm-table th.sortable{cursor:pointer;}',
      '.v10-sm-table th.sortable:hover{color:' + COLORS.text + ';}',
      '.v10-sm-table th.sort-active{color:' + COLORS.orange + ';}',
      '.v10-sm-table tbody tr:hover{background:rgba(255,255,255,0.035);}',
      '.v10-sm-table tbody tr:last-child td{border-bottom:none;}',
      '.v10-sm-num{text-align:right;font-variant-numeric:tabular-nums;direction:ltr;}',
      '.v10-sm-badge{display:inline-block;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:600;background:#3a3a3a;color:' + COLORS.textMuted + ';}',
      '.v10-sm-badge.running{background:rgba(38,162,105,0.18);color:#57e389;}',
      '.v10-sm-btn-end{appearance:none;border:1px solid rgba(233,84,32,0.55);background:rgba(233,84,32,0.14);color:#ff8a65;border-radius:6px;padding:4px 9px;font-size:11px;font-weight:600;cursor:pointer;transition:background 0.15s,color 0.15s;}',
      '.v10-sm-btn-end:hover:not(:disabled){background:' + COLORS.orange + ';color:#fff;border-color:' + COLORS.orange + ';}',
      '.v10-sm-btn-end:disabled{opacity:0.4;cursor:not-allowed;border-color:' + COLORS.borderLight + ';background:transparent;color:' + COLORS.textDim + ';}',
      '.v10-sm-bar-bg{width:110px;height:8px;background:#1c1c1c;border-radius:4px;overflow:hidden;border:1px solid ' + COLORS.border + ';display:inline-block;vertical-align:middle;}',
      '.v10-sm-bar-fill{height:100%;border-radius:3px;transition:width 0.25s ease;}',
      '.v10-sm-footer{background:#1e1e1e;border-top:1px solid ' + COLORS.border + ';padding:7px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:11px;color:' + COLORS.textMuted + ';flex-wrap:wrap;}',
      '.v10-sm-status-dot{width:7px;height:7px;border-radius:50%;display:inline-block;margin-right:6px;background:' + COLORS.green + ';}',
      '.v10-sm-status-dot.stopped{background:' + COLORS.textDim + ';}',
      '.v10-sm-toast{font-size:11px;color:' + COLORS.yellow + ';min-height:15px;}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function formatGiB(v) {
    return v.toFixed(2) + ' GiB';
  }

  function formatPct(v) {
    return v.toFixed(1) + '%';
  }

  function pushSample(arr, value) {
    arr.push(value);
    if (arr.length > HISTORY_LEN) {
      arr.splice(0, arr.length - HISTORY_LEN);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createV10SystemMonitor(container, options) {
    var opts = options || {};
    var intervalMs = typeof opts.intervalMs === 'number' && opts.intervalMs >= 100 ? opts.intervalMs : 1000;
    var totalRamGiB = typeof opts.totalRamGiB === 'number' && opts.totalRamGiB > 0 ? opts.totalRamGiB : 16.0;
    var totalSwapGiB = typeof opts.totalSwapGiB === 'number' && opts.totalSwapGiB > 0 ? opts.totalSwapGiB : 4.0;
    var rand = createSeededRandom(typeof opts.seed === 'number' ? opts.seed : 20261229);
    var gpuInfo = detectGpuProxy();

    var state = {
      activeTab: opts.initialTab === 'processes' || opts.initialTab === 'filesystems' ? opts.initialTab : 'resources',
      running: false,
      disposed: false,
      tickCount: 0,
      processes: createInitialProcesses(),
      fileSystems: createFileSystems(),
      searchQuery: '',
      sortBy: 'cpu',
      sortDir: 'desc',
      lastMessage: '',
      cpuCores: [0, 0, 0, 0],
      cpuTotal: 0,
      ramUsedGiB: 0,
      ramPct: 0,
      swapUsedGiB: 0,
      swapPct: 0,
      gpuLoadPct: 0,
      gpuVramUsedMiB: 0,
      gpuVramTotalMiB: gpuInfo.vramTotalMiB,
      gpuRenderer: gpuInfo.renderer,
      netRxKBs: 0,
      netTxKBs: 0,
      history: {
        cpuCores: [[], [], [], []],
        cpuTotal: [],
        ramPct: [],
        swapPct: [],
        gpuPct: [],
        netRx: [],
        netTx: []
      }
    };

    var timerId = null;
    var resizeObserver = null;
    var onWindowResize = null;
    var dom = null;

    function computeMetrics(advanceNoise) {
      var coreSums = [1.8, 1.5, 1.4, 1.3];
      var ramSum = 1.15; // kernel + desktop cache overhead

      for (var i = 0; i < state.processes.length; i++) {
        var p = state.processes[i];
        if (advanceNoise) {
          var jitter = (rand() - 0.48) * (p.status === 'Running' ? 2.4 : 0.4);
          var baseMin = p.protected ? 0.1 : 0.05;
          var baseMax = p.name.indexOf('lab_sim') !== -1 ? 42 : (p.name === 'code-oss' ? 28 : 20);
          p.cpu = round1(clamp(p.cpu + jitter, baseMin, baseMax));
          var memJitter = (rand() - 0.5) * 0.02;
          p.mem = round2(clamp(p.mem + memJitter, 0.03, 6.0));
        }
        for (var c = 0; c < 4; c++) {
          var w = p.cpuWeights && p.cpuWeights[c] != null ? p.cpuWeights[c] : 0.25;
          coreSums[c] += p.cpu * w * 1.45;
        }
        ramSum += p.mem;
      }

      var totalCpu = 0;
      for (var k = 0; k < 4; k++) {
        var coreJitter = advanceNoise ? (rand() - 0.5) * 3.8 : 0;
        var val = round1(clamp(coreSums[k] + coreJitter, 1.5, 99.2));
        state.cpuCores[k] = val;
        totalCpu += val;
      }
      state.cpuTotal = round1(totalCpu / 4);

      state.ramUsedGiB = round2(clamp(ramSum, 0.8, totalRamGiB));
      state.ramPct = round1((state.ramUsedGiB / totalRamGiB) * 100);

      var swapTarget = state.ramPct > 62 ? (state.ramPct - 58) * 0.065 : 0.18 + state.ramPct * 0.008;
      state.swapUsedGiB = round2(clamp(swapTarget, 0.08, totalSwapGiB));
      state.swapPct = round1((state.swapUsedGiB / totalSwapGiB) * 100);

      var gpuBase = state.cpuTotal * 0.42 + (hasProcess('gnome-shell') ? 8 : 0) + (hasProcess('Xwayland') ? 5 : 0) + (hasProcess('python3 lab_sim.py') ? 14 : 0);
      var gpuJitter = advanceNoise ? (rand() - 0.5) * 6.5 : 0;
      state.gpuLoadPct = round1(clamp(gpuBase + gpuJitter, 2.0, 98.0));
      state.gpuVramUsedMiB = Math.round(clamp(180 + (state.gpuLoadPct / 100) * (state.gpuVramTotalMiB * 0.62) + (state.processes.length * 24), 128, state.gpuVramTotalMiB));

      var netFactor = 0.35;
      if (hasProcess('node vlaas_server.js')) netFactor += 0.55;
      if (hasProcess('almanar-docs')) netFactor += 0.25;
      if (hasProcess('code-oss')) netFactor += 0.2;
      var rxVal = advanceNoise ? (42 + rand() * 320 * netFactor) : 86 * netFactor;
      var txVal = advanceNoise ? (18 + rand() * 140 * netFactor) : 34 * netFactor;
      state.netRxKBs = round1(clamp(rxVal, 1.2, 2400));
      state.netTxKBs = round1(clamp(txVal, 0.6, 1600));
    }

    function hasProcess(name) {
      for (var i = 0; i < state.processes.length; i++) {
        if (state.processes[i].name === name) return true;
      }
      return false;
    }

    function recordHistory() {
      for (var c = 0; c < 4; c++) {
        pushSample(state.history.cpuCores[c], state.cpuCores[c]);
      }
      pushSample(state.history.cpuTotal, state.cpuTotal);
      pushSample(state.history.ramPct, state.ramPct);
      pushSample(state.history.swapPct, state.swapPct);
      pushSample(state.history.gpuPct, state.gpuLoadPct);
      pushSample(state.history.netRx, state.netRxKBs);
      pushSample(state.history.netTx, state.netTxKBs);
    }

    // Seed initial rolling history so graphs render full curves immediately
    for (var s = 0; s < HISTORY_LEN; s++) {
      computeMetrics(true);
      recordHistory();
    }

    function getFilteredSortedProcesses() {
      var q = state.searchQuery.trim().toLowerCase();
      var list = state.processes.filter(function (p) {
        if (!q) return true;
        return (
          p.name.toLowerCase().indexOf(q) !== -1 ||
          p.command.toLowerCase().indexOf(q) !== -1 ||
          p.user.toLowerCase().indexOf(q) !== -1 ||
          String(p.pid).indexOf(q) !== -1
        );
      });
      var key = state.sortBy;
      var dir = state.sortDir === 'asc' ? 1 : -1;
      list.sort(function (a, b) {
        var av = a[key];
        var bv = b[key];
        if (typeof av === 'number' && typeof bv === 'number') {
          return (av - bv) * dir;
        }
        return String(av).localeCompare(String(bv)) * dir;
      });
      return list;
    }

    function killProcess(pid) {
      var numPid = Number(pid);
      var idx = -1;
      for (var i = 0; i < state.processes.length; i++) {
        if (state.processes[i].pid === numPid) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return false;
      var proc = state.processes[idx];
      if (proc.protected) {
        state.lastMessage = 'Cannot terminate protected system process: ' + proc.name;
        renderFooter();
        return false;
      }
      state.processes.splice(idx, 1);
      state.lastMessage = 'Ended ' + proc.name + ' (PID ' + proc.pid + ')';
      computeMetrics(false);
      recordHistory();
      renderAll();
      return true;
    }

    function syncCanvasSize(canvas) {
      if (!hasDOM() || !canvas) return null;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.floor(rect.width || canvas.parentElement.clientWidth || 300));
      var h = Math.max(1, Math.floor(rect.height || canvas.parentElement.clientHeight || 128));
      var targetW = Math.floor(w * dpr);
      var targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      var ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx: ctx, w: w, h: h };
    }

    function drawGrid(ctx, w, h, maxLabel, midLabel) {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;

      var rows = 4;
      for (var r = 1; r < rows; r++) {
        var y = Math.round((h / rows) * r) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      var cols = 6;
      for (var c = 1; c < cols; c++) {
        var x = Math.round((w / cols) * c) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      if (maxLabel || midLabel) {
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        if (maxLabel) ctx.fillText(maxLabel, 6, 4);
        if (midLabel) {
          ctx.textBaseline = 'middle';
          ctx.fillText(midLabel, 6, h / 2);
        }
      }
    }

    function drawSeries(ctx, w, h, values, maxVal, color, fillAlpha, lineWidth) {
      if (!values || values.length < 2) return;
      var padTop = 6;
      var padBot = 4;
      var usableH = Math.max(10, h - padTop - padBot);
      var stepX = w / (HISTORY_LEN - 1);
      var startIdx = HISTORY_LEN - values.length;

      ctx.beginPath();
      for (var i = 0; i < values.length; i++) {
        var x = (startIdx + i) * stepX;
        var norm = clamp(values[i] / (maxVal || 1), 0, 1);
        var y = padTop + usableH * (1 - norm);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth || 1.75;
      ctx.lineJoin = 'round';
      ctx.stroke();

      if (fillAlpha > 0) {
        var lastX = (startIdx + values.length - 1) * stepX;
        var firstX = startIdx * stepX;
        ctx.lineTo(lastX, h);
        ctx.lineTo(firstX, h);
        ctx.closePath();
        ctx.save();
        ctx.globalAlpha = fillAlpha;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }
    }

    function renderCharts() {
      if (!dom || state.activeTab !== 'resources') return;

      // CPU 4-core + total
      var cpu = syncCanvasSize(dom.cpuCanvas);
      if (cpu) {
        drawGrid(cpu.ctx, cpu.w, cpu.h, '100%', '50%');
        for (var c = 0; c < 4; c++) {
          drawSeries(cpu.ctx, cpu.w, cpu.h, state.history.cpuCores[c], 100, CORE_COLORS[c], 0, 1.5);
        }
        drawSeries(cpu.ctx, cpu.w, cpu.h, state.history.cpuTotal, 100, '#ffffff', 0.06, 2);
      }

      // RAM & Swap
      var mem = syncCanvasSize(dom.memCanvas);
      if (mem) {
        drawGrid(mem.ctx, mem.w, mem.h, '100%', '50%');
        drawSeries(mem.ctx, mem.w, mem.h, state.history.ramPct, 100, COLORS.blue, 0.22, 2);
        drawSeries(mem.ctx, mem.w, mem.h, state.history.swapPct, 100, COLORS.yellow, 0.12, 1.75);
      }

      // GPU
      var gpu = syncCanvasSize(dom.gpuCanvas);
      if (gpu) {
        drawGrid(gpu.ctx, gpu.w, gpu.h, '100%', '50%');
        drawSeries(gpu.ctx, gpu.w, gpu.h, state.history.gpuPct, 100, COLORS.green, 0.22, 2);
      }

      // Network RX / TX
      var net = syncCanvasSize(dom.netCanvas);
      if (net) {
        var maxNet = 250;
        for (var i = 0; i < state.history.netRx.length; i++) {
          if (state.history.netRx[i] > maxNet) maxNet = state.history.netRx[i];
          if (state.history.netTx[i] > maxNet) maxNet = state.history.netTx[i];
        }
        var niceMax = Math.ceil(maxNet / 100) * 100;
        drawGrid(net.ctx, net.w, net.h, niceMax + ' KB/s', Math.round(niceMax / 2) + ' KB/s');
        drawSeries(net.ctx, net.w, net.h, state.history.netRx, niceMax, COLORS.orange, 0.2, 2);
        drawSeries(net.ctx, net.w, net.h, state.history.netTx, niceMax, COLORS.blue, 0.14, 1.75);
      }
    }

    function renderReadouts() {
      if (!dom) return;
      dom.cpuValue.textContent = formatPct(state.cpuTotal);
      for (var c = 0; c < 4; c++) {
        dom.coreVals[c].textContent = 'CPU' + (c + 1) + ': ' + formatPct(state.cpuCores[c]);
      }
      dom.memValue.textContent = formatPct(state.ramPct);
      dom.ramMeta.textContent = 'RAM: ' + formatGiB(state.ramUsedGiB) + ' / ' + formatGiB(totalRamGiB);
      dom.swapMeta.textContent = 'Swap: ' + formatGiB(state.swapUsedGiB) + ' / ' + formatGiB(totalSwapGiB) + ' (' + formatPct(state.swapPct) + ')';

      dom.gpuValue.textContent = formatPct(state.gpuLoadPct);
      dom.gpuVramMeta.textContent = 'VRAM Est.: ' + state.gpuVramUsedMiB + ' / ' + state.gpuVramTotalMiB + ' MiB';
      dom.gpuRendererMeta.textContent = state.gpuRenderer;

      dom.netValue.textContent = '↓ ' + state.netRxKBs.toFixed(1) + '  ↑ ' + state.netTxKBs.toFixed(1) + ' KB/s';
      dom.netRxMeta.textContent = 'RX: ' + state.netRxKBs.toFixed(1) + ' KB/s';
      dom.netTxMeta.textContent = 'TX: ' + state.netTxKBs.toFixed(1) + ' KB/s';
    }

    function renderProcessesTable() {
      if (!dom) return;
      var rows = getFilteredSortedProcesses();
      dom.procCount.textContent = rows.length + ' / ' + state.processes.length + ' processes';

      var sortHeaders = dom.root.querySelectorAll('th[data-sort]');
      for (var h = 0; h < sortHeaders.length; h++) {
        var th = sortHeaders[h];
        var key = th.getAttribute('data-sort');
        var arrow = '';
        if (state.sortBy === key) {
          th.classList.add('sort-active');
          arrow = state.sortDir === 'asc' ? ' ▲' : ' ▼';
        } else {
          th.classList.remove('sort-active');
        }
        th.textContent = th.getAttribute('data-label') + arrow;
      }

      if (rows.length === 0) {
        dom.procTbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:' + COLORS.textMuted + ';padding:18px;">No matching processes</td></tr>';
        return;
      }

      var html = [];
      for (var i = 0; i < rows.length; i++) {
        var p = rows[i];
        var badgeCls = p.status === 'Running' ? 'v10-sm-badge running' : 'v10-sm-badge';
        html.push(
          '<tr>' +
            '<td class="v10-sm-ltr" title="' + escapeHtml(p.command) + '"><strong>' + escapeHtml(p.name) + '</strong></td>' +
            '<td class="v10-sm-ltr">' + escapeHtml(p.user) + '</td>' +
            '<td><span class="' + badgeCls + '">' + escapeHtml(p.status) + '</span></td>' +
            '<td class="v10-sm-num">' + p.cpu.toFixed(1) + '%</td>' +
            '<td class="v10-sm-num">' + p.mem.toFixed(2) + ' GiB</td>' +
            '<td class="v10-sm-num">' + p.pid + '</td>' +
            '<td><button type="button" class="v10-sm-btn-end" data-kill-pid="' + p.pid + '"' + (p.protected ? ' disabled title="Protected system process"' : '') + '>End Process</button></td>' +
          '</tr>'
        );
      }
      dom.procTbody.innerHTML = html.join('');
    }

    function renderFileSystems() {
      if (!dom) return;
      var html = [];
      for (var i = 0; i < state.fileSystems.length; i++) {
        var fs = state.fileSystems[i];
        var free = Math.max(0, fs.totalGiB - fs.usedGiB);
        var pct = fs.totalGiB > 0 ? clamp((fs.usedGiB / fs.totalGiB) * 100, 0, 100) : 0;
        var barColor = pct >= 85 ? COLORS.orange : (pct >= 65 ? COLORS.yellow : COLORS.green);
        html.push(
          '<tr>' +
            '<td class="v10-sm-ltr">' + escapeHtml(fs.device) + '</td>' +
            '<td class="v10-sm-ltr"><strong>' + escapeHtml(fs.directory) + '</strong></td>' +
            '<td class="v10-sm-ltr">' + escapeHtml(fs.type) + '</td>' +
            '<td class="v10-sm-num">' + fs.totalGiB.toFixed(2) + ' GiB</td>' +
            '<td class="v10-sm-num">' + free.toFixed(2) + ' GiB</td>' +
            '<td class="v10-sm-num">' + fs.usedGiB.toFixed(2) + ' GiB</td>' +
            '<td class="v10-sm-ltr"><span class="v10-sm-bar-bg"><span class="v10-sm-bar-fill" style="width:' + pct.toFixed(1) + '%;background:' + barColor + ';"></span></span> <span style="font-size:11px;color:' + COLORS.textMuted + ';margin-left:6px;">' + pct.toFixed(0) + '%</span></td>' +
          '</tr>'
        );
      }
      dom.fsTbody.innerHTML = html.join('');
    }

    function renderFooter() {
      if (!dom) return;
      dom.statusDot.className = 'v10-sm-status-dot' + (state.running ? '' : ' stopped');
      dom.statusText.textContent = state.running ? 'Live (1s interval)' : 'Paused';
      dom.toast.textContent = state.lastMessage;
    }

    function renderTabs() {
      if (!dom) return;
      var btns = dom.root.querySelectorAll('.v10-sm-tab');
      for (var i = 0; i < btns.length; i++) {
        var tab = btns[i].getAttribute('data-tab');
        btns[i].classList.toggle('active', tab === state.activeTab);
      }
      var panels = dom.root.querySelectorAll('.v10-sm-panel');
      for (var j = 0; j < panels.length; j++) {
        var pTab = panels[j].getAttribute('data-panel');
        panels[j].classList.toggle('active', pTab === state.activeTab);
      }
      if (state.activeTab === 'resources') {
        renderCharts();
      }
    }

    function renderAll() {
      if (!dom || state.disposed) return;
      renderReadouts();
      renderCharts();
      renderProcessesTable();
      renderFooter();
    }

    function mountDOM(target) {
      if (!hasDOM() || !target) return;
      injectStyles();

      target.innerHTML = [
        '<div class="v10-sm-root" data-v10-system-monitor="1">',
        '  <div class="v10-sm-header">',
        '    <div class="v10-sm-title-wrap">',
        '      <div class="v10-sm-win-dots"><span class="v10-sm-dot orange"></span><span class="v10-sm-dot gray"></span><span class="v10-sm-dot gray"></span></div>',
        '      <div>',
        '        <div class="v10-sm-title">مراقب النظام — System Monitor</div>',
        '        <div class="v10-sm-subtitle">Ubuntu 24.04 LTS · GNOME / Yaru Dark</div>',
        '      </div>',
        '    </div>',
        '    <div class="v10-sm-tabs" role="tablist">',
        '      <button type="button" class="v10-sm-tab" data-tab="resources" role="tab">الموارد (Resources)</button>',
        '      <button type="button" class="v10-sm-tab" data-tab="processes" role="tab">العمليات (Processes)</button>',
        '      <button type="button" class="v10-sm-tab" data-tab="filesystems" role="tab">نظام الملفات (File Systems)</button>',
        '    </div>',
        '  </div>',
        '  <div class="v10-sm-body">',
        '    <div class="v10-sm-panel" data-panel="resources">',
        '      <div class="v10-sm-grid">',
        '        <div class="v10-sm-card">',
        '          <div class="v10-sm-card-head"><span class="v10-sm-card-title">CPU History (4 Cores)</span><span class="v10-sm-card-value" data-ref="cpuValue" style="color:' + COLORS.orange + ';">0.0%</span></div>',
        '          <div class="v10-sm-canvas-wrap"><canvas class="v10-sm-canvas" data-ref="cpuCanvas"></canvas></div>',
        '          <div class="v10-sm-legend">',
        '            <span class="v10-sm-legend-item"><span class="v10-sm-swatch" style="background:' + CORE_COLORS[0] + ';"></span><span data-ref="core0">CPU1: 0%</span></span>',
        '            <span class="v10-sm-legend-item"><span class="v10-sm-swatch" style="background:' + CORE_COLORS[1] + ';"></span><span data-ref="core1">CPU2: 0%</span></span>',
        '            <span class="v10-sm-legend-item"><span class="v10-sm-swatch" style="background:' + CORE_COLORS[2] + ';"></span><span data-ref="core2">CPU3: 0%</span></span>',
        '            <span class="v10-sm-legend-item"><span class="v10-sm-swatch" style="background:' + CORE_COLORS[3] + ';"></span><span data-ref="core3">CPU4: 0%</span></span>',
        '          </div>',
        '        </div>',
        '        <div class="v10-sm-card">',
        '          <div class="v10-sm-card-head"><span class="v10-sm-card-title">Memory &amp; Swap</span><span class="v10-sm-card-value" data-ref="memValue" style="color:' + COLORS.blue + ';">0.0%</span></div>',
        '          <div class="v10-sm-canvas-wrap"><canvas class="v10-sm-canvas" data-ref="memCanvas"></canvas></div>',
        '          <div class="v10-sm-meta-row">',
        '            <span class="v10-sm-legend-item v10-sm-ltr"><span class="v10-sm-swatch" style="background:' + COLORS.blue + ';"></span><span data-ref="ramMeta">RAM</span></span>',
        '            <span class="v10-sm-legend-item v10-sm-ltr"><span class="v10-sm-swatch" style="background:' + COLORS.yellow + ';"></span><span data-ref="swapMeta">Swap</span></span>',
        '          </div>',
        '        </div>',
        '        <div class="v10-sm-card">',
        '          <div class="v10-sm-card-head"><span class="v10-sm-card-title">GPU (WebGL / SwiftShader Proxy)</span><span class="v10-sm-card-value" data-ref="gpuValue" style="color:' + COLORS.green + ';">0.0%</span></div>',
        '          <div class="v10-sm-canvas-wrap"><canvas class="v10-sm-canvas" data-ref="gpuCanvas"></canvas></div>',
        '          <div class="v10-sm-meta-row">',
        '            <span class="v10-sm-ltr" data-ref="gpuVramMeta">VRAM</span>',
        '            <span class="v10-sm-ltr" data-ref="gpuRendererMeta" style="max-width:58%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>',
        '          </div>',
        '        </div>',
        '        <div class="v10-sm-card">',
        '          <div class="v10-sm-card-head"><span class="v10-sm-card-title">Network (RX / TX)</span><span class="v10-sm-card-value" data-ref="netValue" style="color:' + COLORS.orange + ';">0.0 KB/s</span></div>',
        '          <div class="v10-sm-canvas-wrap"><canvas class="v10-sm-canvas" data-ref="netCanvas"></canvas></div>',
        '          <div class="v10-sm-meta-row">',
        '            <span class="v10-sm-legend-item v10-sm-ltr"><span class="v10-sm-swatch" style="background:' + COLORS.orange + ';"></span><span data-ref="netRxMeta">RX</span></span>',
        '            <span class="v10-sm-legend-item v10-sm-ltr"><span class="v10-sm-swatch" style="background:' + COLORS.blue + ';"></span><span data-ref="netTxMeta">TX</span></span>',
        '          </div>',
        '        </div>',
        '      </div>',
        '    </div>',
        '    <div class="v10-sm-panel" data-panel="processes">',
        '      <div class="v10-sm-toolbar">',
        '        <input type="search" class="v10-sm-search" data-ref="searchInput" placeholder="Search processes (name, command, PID)...">',
        '        <span class="v10-sm-ltr" data-ref="procCount" style="font-size:12px;color:' + COLORS.textMuted + ';"></span>',
        '      </div>',
        '      <div class="v10-sm-table-wrap">',
        '        <table class="v10-sm-table">',
        '          <thead><tr>',
        '            <th>Process Name</th>',
        '            <th>User</th>',
        '            <th>Status</th>',
        '            <th class="sortable v10-sm-num" data-sort="cpu" data-label="CPU %">CPU %</th>',
        '            <th class="sortable v10-sm-num" data-sort="mem" data-label="Memory">Memory</th>',
        '            <th class="sortable v10-sm-num" data-sort="pid" data-label="PID">PID</th>',
        '            <th>Action</th>',
        '          </tr></thead>',
        '          <tbody data-ref="procTbody"></tbody>',
        '        </table>',
        '      </div>',
        '    </div>',
        '    <div class="v10-sm-panel" data-panel="filesystems">',
        '      <div class="v10-sm-table-wrap">',
        '        <table class="v10-sm-table">',
        '          <thead><tr>',
        '            <th>Device</th>',
        '            <th>Directory</th>',
        '            <th>Type</th>',
        '            <th class="v10-sm-num">Total</th>',
        '            <th class="v10-sm-num">Free</th>',
        '            <th class="v10-sm-num">Used</th>',
        '            <th>Usage</th>',
        '          </tr></thead>',
        '          <tbody data-ref="fsTbody"></tbody>',
        '        </table>',
        '      </div>',
        '    </div>',
        '  </div>',
        '  <div class="v10-sm-footer">',
        '    <span class="v10-sm-ltr"><span class="v10-sm-status-dot" data-ref="statusDot"></span><span data-ref="statusText">Paused</span> · 60-sample rolling window</span>',
        '    <span class="v10-sm-toast v10-sm-ltr" data-ref="toast"></span>',
        '  </div>',
        '</div>'
      ].join('\n');

      var rootEl = target.querySelector('.v10-sm-root');
      function ref(name) {
        return rootEl.querySelector('[data-ref="' + name + '"]');
      }

      dom = {
        container: target,
        root: rootEl,
        cpuValue: ref('cpuValue'),
        cpuCanvas: ref('cpuCanvas'),
        coreVals: [ref('core0'), ref('core1'), ref('core2'), ref('core3')],
        memValue: ref('memValue'),
        memCanvas: ref('memCanvas'),
        ramMeta: ref('ramMeta'),
        swapMeta: ref('swapMeta'),
        gpuValue: ref('gpuValue'),
        gpuCanvas: ref('gpuCanvas'),
        gpuVramMeta: ref('gpuVramMeta'),
        gpuRendererMeta: ref('gpuRendererMeta'),
        netValue: ref('netValue'),
        netCanvas: ref('netCanvas'),
        netRxMeta: ref('netRxMeta'),
        netTxMeta: ref('netTxMeta'),
        searchInput: ref('searchInput'),
        procCount: ref('procCount'),
        procTbody: ref('procTbody'),
        fsTbody: ref('fsTbody'),
        statusDot: ref('statusDot'),
        statusText: ref('statusText'),
        toast: ref('toast')
      };

      // Tab switching
      var tabBtns = rootEl.querySelectorAll('.v10-sm-tab');
      for (var i = 0; i < tabBtns.length; i++) {
        tabBtns[i].addEventListener('click', function () {
          state.activeTab = this.getAttribute('data-tab');
          renderTabs();
        });
      }

      // Search input
      dom.searchInput.addEventListener('input', function () {
        state.searchQuery = this.value || '';
        renderProcessesTable();
      });

      // Column sorting
      var sortHeaders = rootEl.querySelectorAll('th[data-sort]');
      for (var sIdx = 0; sIdx < sortHeaders.length; sIdx++) {
        sortHeaders[sIdx].addEventListener('click', function () {
          var key = this.getAttribute('data-sort');
          if (state.sortBy === key) {
            state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
          } else {
            state.sortBy = key;
            state.sortDir = key === 'pid' ? 'asc' : 'desc';
          }
          renderProcessesTable();
        });
      }

      // End Process delegation
      dom.procTbody.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-kill-pid]') : null;
        if (!btn || btn.disabled) return;
        killProcess(btn.getAttribute('data-kill-pid'));
      });

      // Resize guard
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(function () {
          if (!state.disposed && state.activeTab === 'resources') {
            renderCharts();
          }
        });
        resizeObserver.observe(rootEl);
      } else {
        onWindowResize = function () {
          if (!state.disposed && state.activeTab === 'resources') {
            renderCharts();
          }
        };
        window.addEventListener('resize', onWindowResize);
      }

      renderFileSystems();
      renderTabs();
      renderAll();
    }

    function tick() {
      if (state.disposed) return getSnapshot();
      state.tickCount += 1;
      computeMetrics(true);
      recordHistory();
      renderAll();
      return getSnapshot();
    }

    function start() {
      if (state.disposed || state.running) return;
      state.running = true;
      if (hasDOM()) {
        renderFooter();
      }
      timerId = setInterval(tick, intervalMs);
    }

    function stop() {
      state.running = false;
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
      if (hasDOM()) {
        renderFooter();
      }
    }

    function getSnapshot() {
      return {
        tickCount: state.tickCount,
        running: state.running,
        disposed: state.disposed,
        activeTab: state.activeTab,
        cpu: {
          total: state.cpuTotal,
          cores: state.cpuCores.slice()
        },
        memory: {
          ramUsedGiB: state.ramUsedGiB,
          ramTotalGiB: totalRamGiB,
          ramPct: state.ramPct,
          swapUsedGiB: state.swapUsedGiB,
          swapTotalGiB: totalSwapGiB,
          swapPct: state.swapPct
        },
        gpu: {
          loadPct: state.gpuLoadPct,
          vramUsedMiB: state.gpuVramUsedMiB,
          vramTotalMiB: state.gpuVramTotalMiB,
          renderer: state.gpuRenderer
        },
        network: {
          rxKBs: state.netRxKBs,
          txKBs: state.netTxKBs
        },
        processCount: state.processes.length,
        processes: state.processes.map(function (p) {
          return {
            pid: p.pid,
            name: p.name,
            user: p.user,
            status: p.status,
            cpu: p.cpu,
            mem: p.mem,
            protected: !!p.protected
          };
        }),
        fileSystems: state.fileSystems.map(function (fs) {
          return {
            device: fs.device,
            directory: fs.directory,
            type: fs.type,
            totalGiB: fs.totalGiB,
            usedGiB: fs.usedGiB,
            freeGiB: round2(Math.max(0, fs.totalGiB - fs.usedGiB))
          };
        }),
        historyLength: state.history.cpuTotal.length
      };
    }

    function dispose() {
      if (state.disposed) return;
      stop();
      state.disposed = true;
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (onWindowResize && hasDOM()) {
        window.removeEventListener('resize', onWindowResize);
        onWindowResize = null;
      }
      if (dom && dom.container) {
        dom.container.innerHTML = '';
      }
      dom = null;
    }

    if (container && hasDOM()) {
      mountDOM(container);
    }

    if (opts.autoStart === true) {
      start();
    }

    return {
      start: start,
      stop: stop,
      tick: tick,
      getSnapshot: getSnapshot,
      dispose: dispose,
      killProcess: killProcess
    };
  }

  var api = { createV10SystemMonitor: createV10SystemMonitor };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.V10_04_SYSTEM_MONITOR = api;
  } else if (root && root !== this) {
    root.V10_04_SYSTEM_MONITOR = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
