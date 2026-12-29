(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else {
    root.V10_02_SCREENS = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var CANVAS_WIDTH = 512;
  var CANVAS_HEIGHT = 320;

  var SCREEN_NAME_RE = /screen|monitor|display|crt|lcd|pc_screen/i;
  var EXCLUDE_NAME_RE = /bezel|frame|stand|base|body|case|tower|chassis|keyboard|mouse|desk|table|leg|chair|cable|wire/i;
  var PC_GROUP_RE = /pc|computer|workstation|monitor|terminal|lab_pc|desktop/i;

  var VALID_STATES = {
    grub: true,
    booting: true,
    desktop: true
  };

  var OS_PROFILES = {
    ubuntu: {
      id: 'ubuntu',
      label: 'Ubuntu 24.04 LTS',
      shortName: 'Ubuntu',
      badge: 'UBU',
      accent: '#E95420',
      accentSoft: '#F68D5B',
      bgTop: '#300A24',
      bgMid: '#5E2750',
      bgBottom: '#77216F',
      panelBg: 'rgba(20, 10, 22, 0.88)',
      termBg: 'rgba(48, 10, 36, 0.94)',
      termHeader: '#2C001E',
      textColor: '#FFFFFF',
      subnet: '10.10.10',
      grubEntry: 'Ubuntu GNU/Linux (6.8.0-generic)',
      commands: [
        'uname -srm',
        'Linux 6.8.0-45-generic x86_64',
        'ls /lab/modules',
        'net-config.sh  docker-lab  ssh-keys',
        'systemctl is-active ssh',
        'active'
      ]
    },
    kali: {
      id: 'kali',
      label: 'Kali Linux 2024.3',
      shortName: 'Kali',
      badge: 'KAL',
      accent: '#367BF0',
      accentSoft: '#5AA2FF',
      bgTop: '#07111F',
      bgMid: '#0D213B',
      bgBottom: '#103152',
      panelBg: 'rgba(9, 14, 24, 0.90)',
      termBg: 'rgba(10, 17, 28, 0.94)',
      termHeader: '#131F33',
      textColor: '#E6F1FF',
      subnet: '10.10.20',
      grubEntry: 'Kali GNU/Linux (6.8.11-amd64)',
      commands: [
        'nmap -sn 10.10.20.0/24',
        'Starting Nmap 7.94SVN at AlManar Lab',
        'Host is up (0.0012s latency).',
        'Nmap done: 256 IP addresses (12 hosts up)',
        'whoami',
        'student'
      ]
    },
    debian: {
      id: 'debian',
      label: 'Debian 12 Bookworm',
      shortName: 'Debian',
      badge: 'DEB',
      accent: '#D70A53',
      accentSoft: '#F05B8E',
      bgTop: '#1E1122',
      bgMid: '#3C1430',
      bgBottom: '#6A0F3B',
      panelBg: 'rgba(22, 16, 26, 0.88)',
      termBg: 'rgba(26, 18, 28, 0.94)',
      termHeader: '#2B1626',
      textColor: '#FBF2F6',
      subnet: '10.10.30',
      grubEntry: 'Debian GNU/Linux (6.1.0-amd64)',
      commands: [
        'cat /etc/debian_version',
        '12.7 (bookworm)',
        'apt list --installed 2>/dev/null | wc -l',
        '1428',
        'ip -br addr show eth0',
        'eth0  UP  10.10.30.12/24'
      ]
    },
    rocky: {
      id: 'rocky',
      label: 'Rocky Linux 9.4',
      shortName: 'Rocky',
      badge: 'RKY',
      accent: '#10B981',
      accentSoft: '#4FD1A5',
      bgTop: '#071B17',
      bgMid: '#0F332B',
      bgBottom: '#155041',
      panelBg: 'rgba(8, 22, 19, 0.90)',
      termBg: 'rgba(11, 27, 23, 0.94)',
      termHeader: '#12382F',
      textColor: '#E8FFF7',
      subnet: '10.10.40',
      grubEntry: 'Rocky Linux (5.14.0-427.el9.x86_64)',
      commands: [
        'cat /etc/redhat-release',
        'Rocky Linux release 9.4 (Blue Onyx)',
        'dnf repolist --enabled',
        'appstream  baseos  extras',
        'getenforce',
        'Enforcing'
      ]
    }
  };

  var OS_ORDER = ['ubuntu', 'kali', 'debian', 'rocky'];

  var BOOT_LOG_LINES = [
    '[  OK  ] Started Journal Service.',
    '[  OK  ] Mounted Kernel Configuration File System.',
    '[  OK  ] Reached target Local File Systems.',
    '[  OK  ] Started D-Bus System Message Bus.',
    '[  OK  ] Started Network Manager.',
    '[  OK  ] Reached target Network is Online.',
    '[  OK  ] Started OpenSSH server daemon.',
    '[  OK  ] Started AlManar Lab Sync Agent.',
    '[  OK  ] Started Display Manager.',
    '[  OK  ] Reached target Graphical Interface.'
  ];

  function normalizeOsId(osId) {
    if (!osId) return 'ubuntu';
    var key = String(osId).trim().toLowerCase();
    if (OS_PROFILES[key]) return key;
    if (key.indexOf('kali') !== -1) return 'kali';
    if (key.indexOf('deb') !== -1) return 'debian';
    if (key.indexOf('rock') !== -1 || key.indexOf('rhel') !== -1 || key.indexOf('centos') !== -1) return 'rocky';
    return 'ubuntu';
  }

  function normalizeBootState(state) {
    if (!state) return 'desktop';
    var key = String(state).trim().toLowerCase();
    if (VALID_STATES[key]) return key;
    if (key.indexOf('grub') !== -1 || key.indexOf('menu') !== -1) return 'grub';
    if (key.indexOf('boot') !== -1 || key.indexOf('init') !== -1 || key.indexOf('load') !== -1) return 'booting';
    return 'desktop';
  }

  function formatWorkstationId(index) {
    var num = index < 10 ? '0' + index : String(index);
    return 'PC-' + num;
  }

  function extractIndexNumber(workstationId) {
    var m = String(workstationId || '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 1;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatClock(elapsedSec) {
    var now = new Date();
    if (typeof elapsedSec === 'number' && isFinite(elapsedSec) && elapsedSec >= 0) {
      var totalSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
      var hh = Math.floor(totalSec / 3600) % 24;
      var mm = Math.floor((totalSec % 3600) / 60);
      var ss = totalSec % 60;
      return pad2(hh) + ':' + pad2(mm) + ':' + pad2(ss);
    }
    return pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + ':' + pad2(now.getSeconds());
  }

  function hasDomCanvas() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  function hasAncestorMatching(obj, regex) {
    var cur = obj ? obj.parent : null;
    var depth = 0;
    while (cur && depth < 8) {
      if (cur.userData && (cur.userData.isPC || cur.userData.isWorkstation || cur.userData.v10WorkstationId)) {
        return true;
      }
      if (cur.name && regex.test(cur.name)) {
        return true;
      }
      cur = cur.parent;
      depth++;
    }
    return false;
  }

  function getGeometryDimensions(mesh) {
    if (!mesh || !mesh.geometry) return null;
    var geom = mesh.geometry;
    if (!geom.boundingBox && typeof geom.computeBoundingBox === 'function') {
      geom.computeBoundingBox();
    }
    var box = geom.boundingBox;
    if (!box || !box.min || !box.max) return null;
    var sx = mesh.scale ? Math.abs(mesh.scale.x || 1) : 1;
    var sy = mesh.scale ? Math.abs(mesh.scale.y || 1) : 1;
    var sz = mesh.scale ? Math.abs(mesh.scale.z || 1) : 1;
    var dims = [
      Math.abs(box.max.x - box.min.x) * sx,
      Math.abs(box.max.y - box.min.y) * sy,
      Math.abs(box.max.z - box.min.z) * sz
    ].sort(function (a, b) { return b - a; });
    return { major: dims[0], mid: dims[1], minor: dims[2] };
  }

  function isGlowingMaterial(material) {
    if (!material) return false;
    var mat = Array.isArray(material) ? material[0] : material;
    if (!mat) return false;
    if (mat.isMeshBasicMaterial) return true;
    if (typeof mat.emissiveIntensity === 'number' && mat.emissiveIntensity > 0.15) return true;
    if (mat.emissive && typeof mat.emissive.r === 'number') {
      var lum = mat.emissive.r + mat.emissive.g + mat.emissive.b;
      if (lum > 0.25) return true;
    }
    return false;
  }

  function isMonitorScreenCandidate(mesh) {
    if (!mesh || !mesh.isMesh) return false;
    var ud = mesh.userData || {};
    if (ud.isMonitorScreen === true || ud.v10WorkstationId) return true;

    var name = mesh.name || '';
    if (EXCLUDE_NAME_RE.test(name) && !/screen|display|lcd|crt|pc_screen/i.test(name)) {
      return false;
    }
    if (SCREEN_NAME_RE.test(name)) {
      return true;
    }

    if (hasAncestorMatching(mesh, PC_GROUP_RE) && isGlowingMaterial(mesh.material)) {
      var dims = getGeometryDimensions(mesh);
      if (dims && dims.mid > 0.08 && dims.major > 0.12) {
        var aspect = dims.major / dims.mid;
        var flatness = dims.minor / dims.major;
        if (aspect >= 1.15 && aspect <= 2.35 && flatness <= 0.12) {
          return true;
        }
      }
    }

    return false;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawDesktopScreen(ctx, profile, state, clockStr) {
    var w = CANVAS_WIDTH;
    var h = CANVAS_HEIGHT;

    // Wallpaper gradient
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, profile.bgTop);
    grad.addColorStop(0.55, profile.bgMid);
    grad.addColorStop(1, profile.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric wallpaper glow
    var glow = ctx.createRadialGradient(w * 0.78, h * 0.42, 10, w * 0.78, h * 0.42, 175);
    glow.addColorStop(0, profile.accent + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Top panel
    ctx.fillStyle = profile.panelBg;
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = profile.accent;
    ctx.fillRect(0, 23, w, 1);

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = profile.textColor;
    ctx.fillText('Activities', 10, 16);

    var ipText = state.ip || (profile.subnet + '.10');
    ctx.font = '11px monospace';
    ctx.fillStyle = '#CBD5E1';
    var centerText = clockStr + '  |  ' + ipText;
    var centerWidth = ctx.measureText(centerText).width;
    ctx.fillText(centerText, Math.max(95, (w - centerWidth) * 0.5), 16);

    ctx.fillStyle = profile.accentSoft;
    var rightBadge = state.workstationId || 'LAB';
    var rightWidth = ctx.measureText(rightBadge).width;
    ctx.fillText(rightBadge, w - rightWidth - 10, 16);

    // Desktop icons on left
    var icons = ['Home', 'Lab Files', 'Terminal', 'Network'];
    for (var i = 0; i < icons.length; i++) {
      var ix = 16;
      var iy = 42 + i * 62;
      drawRoundedRect(ctx, ix + 6, iy, 28, 26, 5);
      ctx.fillStyle = i === 2 ? '#111827' : 'rgba(255,255,255,0.16)';
      ctx.fill();
      ctx.strokeStyle = i === 2 ? profile.accent : 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = i === 2 ? profile.accentSoft : '#F8FAFC';
      ctx.font = 'bold 11px monospace';
      if (i === 0) ctx.fillText('~', ix + 16, iy + 17);
      else if (i === 1) ctx.fillText('[]', ix + 13, iy + 17);
      else if (i === 2) ctx.fillText('>_', ix + 12, iy + 17);
      else ctx.fillText('<>', ix + 12, iy + 17);

      ctx.font = '10px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(icons[i], ix, iy + 40);
    }

    // Distro name/logo badge (top-right area)
    drawRoundedRect(ctx, w - 166, 36, 150, 44, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fill();
    ctx.strokeStyle = profile.accent + 'AA';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(w - 144, 58, 13, 0, Math.PI * 2);
    ctx.fillStyle = profile.accent;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 9px monospace';
    ctx.fillText(profile.badge, w - 153, 61);

    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(profile.shortName, w - 124, 54);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(profile.label.replace(profile.shortName + ' ', ''), w - 124, 68);

    // Mini Terminal window
    var tx = 86;
    var ty = 92;
    var tw = 408;
    var th = 198;
    drawRoundedRect(ctx, tx, ty, tw, th, 7);
    ctx.fillStyle = profile.termBg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Terminal title bar
    drawRoundedRect(ctx, tx, ty, tw, 24, 7);
    ctx.fillStyle = profile.termHeader;
    ctx.fill();
    ctx.fillRect(tx, ty + 16, tw, 8);

    var dots = ['#EF4444', '#F59E0B', '#10B981'];
    for (var d = 0; d < dots.length; d++) {
      ctx.beginPath();
      ctx.arc(tx + 14 + d * 14, ty + 12, 4, 0, Math.PI * 2);
      ctx.fillStyle = dots[d];
      ctx.fill();
    }

    var promptHost = 'almanar-' + profile.id;
    var user = state.user || 'student';
    ctx.font = '10px monospace';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(user + '@' + promptHost + ': ~', tx + 62, ty + 16);

    // Terminal output lines
    var lines = state.commandLines && state.commandLines.length ? state.commandLines : profile.commands;
    var promptPrefix = user + '@' + promptHost + ':~$ ';
    var ly = ty + 46;
    ctx.font = '11px monospace';
    for (var l = 0; l < lines.length && ly < ty + th - 26; l++) {
      if (l % 2 === 0) {
        ctx.fillStyle = profile.accentSoft;
        ctx.fillText(promptPrefix, tx + 12, ly);
        var pw = ctx.measureText(promptPrefix).width;
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(lines[l], tx + 12 + pw, ly);
      } else {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(lines[l], tx + 12, ly);
      }
      ly += 19;
    }

    // Active prompt with blinking cursor feel
    ctx.fillStyle = profile.accentSoft;
    ctx.fillText(promptPrefix, tx + 12, ly);
    var curX = tx + 12 + ctx.measureText(promptPrefix).width;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(curX, ly - 10, 7, 12);

    // Bottom status bar
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText('AlManar College Lab  •  ' + profile.label + '  •  Synced', 10, h - 6);
  }

  function drawGrubScreen(ctx, profile, state) {
    var w = CANVAS_WIDTH;
    var h = CANVAS_HEIGHT;

    ctx.fillStyle = '#0B0D12';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '13px monospace';
    var title = 'GNU GRUB  version 2.12 — AlManar Lab Boot';
    ctx.fillText(title, (w - ctx.measureText(title).width) * 0.5, 32);

    // Main border box
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 52, w - 48, 200);

    var y = 80;
    for (var i = 0; i < OS_ORDER.length; i++) {
      var osKey = OS_ORDER[i];
      var osInfo = OS_PROFILES[osKey];
      var isSelected = osKey === profile.id;
      if (isSelected) {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(30, y - 16, w - 60, 26);
        ctx.fillStyle = '#0B0D12';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('* ' + osInfo.grubEntry, 40, y + 1);
      } else {
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '12px monospace';
        ctx.fillText('  ' + osInfo.grubEntry, 40, y + 1);
      }
      y += 32;
    }

    ctx.fillStyle = '#64748B';
    ctx.font = '11px monospace';
    ctx.fillText('  Advanced options for ' + profile.shortName, 40, y + 1);
    ctx.fillText('  UEFI Firmware Settings', 40, y + 26);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px monospace';
    ctx.fillText('Use ↑ and ↓ keys to select entry. Press Enter to boot.', 28, 276);
    var autoText = 'Target: ' + (state.workstationId || 'LAB') + '  (' + profile.shortName + ')';
    ctx.fillStyle = profile.accentSoft;
    ctx.fillText(autoText, 28, 296);
  }

  function drawBootingScreen(ctx, profile, state, elapsedSec) {
    var w = CANVAS_WIDTH;
    var h = CANVAS_HEIGHT;

    ctx.fillStyle = '#05070A';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = profile.accentSoft;
    ctx.font = 'bold 12px monospace';
    ctx.fillText('Booting ' + profile.label + ' on ' + (state.workstationId || 'almanar-node') + '...', 14, 24);

    ctx.fillStyle = '#334155';
    ctx.fillRect(14, 32, w - 28, 1);

    var progress = typeof state.bootProgress === 'number'
      ? Math.max(0, Math.min(1, state.bootProgress))
      : Math.max(0.25, Math.min(1, ((elapsedSec || 0) % 6) / 6));
    var visibleLines = Math.max(3, Math.ceil(progress * BOOT_LOG_LINES.length));

    ctx.font = '11px monospace';
    var y = 56;
    for (var i = 0; i < visibleLines && i < BOOT_LOG_LINES.length; i++) {
      var line = BOOT_LOG_LINES[i];
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('[  ', 14, y);
      ctx.fillStyle = '#22C55E';
      ctx.fillText('OK', 34, y);
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText('  ] ' + line.slice(9), 50, y);
      y += 22;
    }

    // Progress bar at bottom
    var barX = 14;
    var barY = h - 30;
    var barW = w - 28;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(barX, barY, barW, 10);
    ctx.fillStyle = profile.accent;
    ctx.fillRect(barX, barY, Math.round(barW * progress), 10);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px monospace';
    ctx.fillText('systemd v255  •  ' + Math.round(progress * 100) + '%', barX, barY - 6);
  }

  function createScreenSyncManager(THREE, options) {
    var opts = options || {};
    var minUpdateIntervalMs = typeof opts.minUpdateIntervalMs === 'number' ? opts.minUpdateIntervalMs : 1000;
    var defaultOsId = normalizeOsId(opts.defaultOsId || 'ubuntu');
    var defaultBootState = normalizeBootState(opts.defaultBootState || 'desktop');
    var materialType = opts.materialType === 'standard' ? 'standard' : 'basic';
    var sharePool = opts.sharePool !== false;
    var idPrefix = opts.idPrefix || 'PC-';

    var workstations = new Map();
    var meshToId = new Map();
    var canvasPool = new Map();
    var createdMaterials = [];
    var createdTextures = [];
    var nextSeqIndex = 1;
    var lastClockTickMs = 0;
    var disposed = false;

    function nextWorkstationId() {
      var candidate;
      do {
        var num = nextSeqIndex < 10 ? '0' + nextSeqIndex : String(nextSeqIndex);
        candidate = idPrefix + num;
        nextSeqIndex++;
      } while (workstations.has(candidate));
      return candidate;
    }

    function getPoolKey(state) {
      if (!sharePool) return 'ws:' + state.workstationId;
      return state.osId + ':' + state.bootState;
    }

    function getOrCreateSurface(poolKey) {
      if (!hasDomCanvas()) {
        return null;
      }
      var existing = canvasPool.get(poolKey);
      if (existing) {
        return existing;
      }
      var canvas = document.createElement('canvas');
      canvas.width = CANVAS_WIDTH;
      canvas.height = CANVAS_HEIGHT;
      var ctx = canvas.getContext('2d');

      var texture = null;
      if (THREE && typeof THREE.CanvasTexture === 'function') {
        texture = new THREE.CanvasTexture(canvas);
        if (THREE.SRGBColorSpace && 'colorSpace' in texture) {
          texture.colorSpace = THREE.SRGBColorSpace;
        }
        texture.needsUpdate = true;
        createdTextures.push(texture);
      }

      var surface = {
        key: poolKey,
        canvas: canvas,
        ctx: ctx,
        texture: texture,
        dirty: true,
        lastRenderMs: 0,
        lastClockStr: '',
        osId: null,
        bootState: null,
        refState: null
      };
      canvasPool.set(poolKey, surface);
      return surface;
    }

    function renderSurface(surface, state, elapsedSec, force) {
      if (!surface || !surface.ctx || disposed) return false;
      var nowMs = Date.now();
      var clockStr = state.clockText || formatClock(elapsedSec);
      var stateChanged = surface.osId !== state.osId || surface.bootState !== state.bootState;

      if (!force && !surface.dirty && !stateChanged) {
        if (state.bootState === 'grub') return false;
        if (nowMs - surface.lastRenderMs < minUpdateIntervalMs && clockStr === surface.lastClockStr) {
          return false;
        }
        if (nowMs - surface.lastRenderMs < minUpdateIntervalMs) {
          return false;
        }
      }

      var profile = OS_PROFILES[state.osId] || OS_PROFILES.ubuntu;
      var ctx = surface.ctx;

      if (state.bootState === 'grub') {
        drawGrubScreen(ctx, profile, state);
      } else if (state.bootState === 'booting') {
        drawBootingScreen(ctx, profile, state, elapsedSec);
      } else {
        drawDesktopScreen(ctx, profile, state, clockStr);
      }

      surface.dirty = false;
      surface.lastRenderMs = nowMs;
      surface.lastClockStr = clockStr;
      surface.osId = state.osId;
      surface.bootState = state.bootState;
      surface.refState = state;

      if (surface.texture) {
        surface.texture.needsUpdate = true;
      }
      return true;
    }

    function applyMaterialToMesh(mesh, surface) {
      if (!mesh || !THREE || disposed) return;
      var tex = surface ? surface.texture : null;

      if (mesh.material && mesh.material.userData && mesh.material.userData.v10ScreenSync) {
        if (materialType === 'standard') {
          mesh.material.map = tex;
          mesh.material.emissiveMap = tex;
        } else {
          mesh.material.map = tex;
        }
        mesh.material.needsUpdate = true;
        return;
      }

      var mat = null;
      if (materialType === 'standard' && typeof THREE.MeshStandardMaterial === 'function') {
        mat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          emissive: 0xffffff,
          emissiveMap: tex,
          emissiveIntensity: typeof opts.emissiveIntensity === 'number' ? opts.emissiveIntensity : 0.85,
          roughness: 0.25,
          metalness: 0.05
        });
      } else if (typeof THREE.MeshBasicMaterial === 'function') {
        mat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          map: tex
        });
      }

      if (mat) {
        mat.userData = mat.userData || {};
        mat.userData.v10ScreenSync = true;
        mesh.material = mat;
        createdMaterials.push(mat);
      }
    }

    function registerScreen(mesh, workstationId) {
      if (!mesh || disposed) return null;

      var existingId = meshToId.get(mesh);
      var id = workstationId || (mesh.userData && mesh.userData.v10WorkstationId) || existingId || nextWorkstationId();

      mesh.userData = mesh.userData || {};
      mesh.userData.v10WorkstationId = id;
      mesh.userData.isMonitorScreen = true;

      var idxNum = extractIndexNumber(id);
      var osId = defaultOsId;
      if (opts.autoAssignOsRotation) {
        osId = OS_ORDER[(idxNum - 1) % OS_ORDER.length];
      }
      var profile = OS_PROFILES[osId] || OS_PROFILES.ubuntu;

      var record = workstations.get(id);
      if (!record) {
        record = {
          workstationId: id,
          meshes: [],
          osId: osId,
          bootState: defaultBootState,
          ip: profile.subnet + '.' + (10 + (idxNum % 200)),
          hostname: 'almanar-' + osId + '-' + (idxNum < 10 ? '0' + idxNum : idxNum),
          user: 'student',
          commandLines: null,
          bootProgress: null,
          clockText: null,
          dirty: true,
          surfaceKey: null
        };
        workstations.set(id, record);
      }

      if (record.meshes.indexOf(mesh) === -1) {
        record.meshes.push(mesh);
      }
      meshToId.set(mesh, id);

      var poolKey = getPoolKey(record);
      record.surfaceKey = poolKey;
      var surface = getOrCreateSurface(poolKey);
      if (surface) {
        renderSurface(surface, record, 0, true);
        applyMaterialToMesh(mesh, surface);
      }

      return record;
    }

    function scanScene(root) {
      var found = [];
      if (!root || typeof root.traverse !== 'function' || disposed) {
        return found;
      }

      root.traverse(function (obj) {
        if (!isMonitorScreenCandidate(obj)) return;
        var assignedId = (obj.userData && obj.userData.v10WorkstationId) || undefined;
        var record = registerScreen(obj, assignedId);
        if (record && found.indexOf(record) === -1) {
          found.push(record);
        }
      });

      return found;
    }

    function setWorkstationState(workstationId, state) {
      if (disposed || !workstationId) return null;
      var record = workstations.get(workstationId);
      if (!record) return null;

      var patch = {};
      if (typeof state === 'string') {
        var lower = state.trim().toLowerCase();
        if (VALID_STATES[lower]) {
          patch.bootState = lower;
        } else if (OS_PROFILES[lower]) {
          patch.osId = lower;
        }
      } else if (state && typeof state === 'object') {
        patch = state;
      }

      var prevOs = record.osId;
      var prevBoot = record.bootState;

      if (patch.osId !== undefined || patch.os !== undefined) {
        record.osId = normalizeOsId(patch.osId !== undefined ? patch.osId : patch.os);
        var prof = OS_PROFILES[record.osId];
        if (!patch.ip) {
          var idxNum = extractIndexNumber(record.workstationId);
          record.ip = prof.subnet + '.' + (10 + (idxNum % 200));
        }
        if (!patch.hostname) {
          var hNum = extractIndexNumber(record.workstationId);
          record.hostname = 'almanar-' + record.osId + '-' + (hNum < 10 ? '0' + hNum : hNum);
        }
      }

      if (patch.bootState !== undefined || patch.state !== undefined || patch.mode !== undefined) {
        record.bootState = normalizeBootState(
          patch.bootState !== undefined ? patch.bootState :
          (patch.state !== undefined ? patch.state : patch.mode)
        );
      }

      if (patch.ip !== undefined) record.ip = patch.ip;
      if (patch.hostname !== undefined) record.hostname = patch.hostname;
      if (patch.user !== undefined) record.user = patch.user;
      if (Array.isArray(patch.commandLines)) record.commandLines = patch.commandLines.slice();
      if (typeof patch.bootProgress === 'number') record.bootProgress = patch.bootProgress;
      if (patch.clockText !== undefined) record.clockText = patch.clockText;

      var stateChanged = prevOs !== record.osId || prevBoot !== record.bootState;
      record.dirty = true;

      var poolKey = getPoolKey(record);
      record.surfaceKey = poolKey;
      var surface = getOrCreateSurface(poolKey);
      if (surface) {
        surface.dirty = true;
        renderSurface(surface, record, 0, stateChanged || true);
        for (var i = 0; i < record.meshes.length; i++) {
          applyMaterialToMesh(record.meshes[i], surface);
        }
      }

      return {
        workstationId: record.workstationId,
        osId: record.osId,
        bootState: record.bootState,
        ip: record.ip,
        hostname: record.hostname,
        meshCount: record.meshes.length
      };
    }

    function setAllWorkstationsOS(osId, bootState) {
      var normalizedOs = normalizeOsId(osId);
      var updated = [];
      workstations.forEach(function (_, wsId) {
        var patch = { osId: normalizedOs };
        if (bootState !== undefined) {
          patch.bootState = normalizeBootState(bootState);
        }
        var info = setWorkstationState(wsId, patch);
        if (info) updated.push(info);
      });
      return updated;
    }

    function getWorkstations() {
      var list = [];
      workstations.forEach(function (record) {
        list.push({
          workstationId: record.workstationId,
          osId: record.osId,
          bootState: record.bootState,
          ip: record.ip,
          hostname: record.hostname,
          meshCount: record.meshes.length
        });
      });
      list.sort(function (a, b) {
        return a.workstationId.localeCompare(b.workstationId);
      });
      return list;
    }

    function update(elapsedSec) {
      if (disposed || !hasDomCanvas()) return 0;
      var nowMs = Date.now();
      var dueClockRefresh = (nowMs - lastClockTickMs) >= minUpdateIntervalMs;
      var renderedCount = 0;

      canvasPool.forEach(function (surface) {
        if (!surface.refState) return;
        var st = surface.refState;
        if (surface.dirty || (dueClockRefresh && st.bootState !== 'grub')) {
          if (renderSurface(surface, st, elapsedSec, surface.dirty)) {
            renderedCount++;
          }
        }
      });

      if (dueClockRefresh) {
        lastClockTickMs = nowMs;
      }

      return renderedCount;
    }

    function findWorkstationFromObject(obj) {
      var cur = obj;
      var depth = 0;
      while (cur && depth < 12) {
        if (meshToId.has(cur)) {
          return meshToId.get(cur);
        }
        if (cur.userData && cur.userData.v10WorkstationId) {
          return cur.userData.v10WorkstationId;
        }
        cur = cur.parent;
        depth++;
      }
      return null;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;

      for (var i = 0; i < createdTextures.length; i++) {
        if (createdTextures[i] && typeof createdTextures[i].dispose === 'function') {
          createdTextures[i].dispose();
        }
      }
      createdTextures.length = 0;

      for (var j = 0; j < createdMaterials.length; j++) {
        if (createdMaterials[j] && typeof createdMaterials[j].dispose === 'function') {
          createdMaterials[j].dispose();
        }
      }
      createdMaterials.length = 0;

      canvasPool.clear();
      meshToId.clear();
      workstations.clear();
    }

    return {
      scanScene: scanScene,
      registerScreen: registerScreen,
      setWorkstationState: setWorkstationState,
      setAllWorkstationsOS: setAllWorkstationsOS,
      getWorkstations: getWorkstations,
      update: update,
      findWorkstationFromObject: findWorkstationFromObject,
      dispose: dispose
    };
  }

  return {
    createScreenSyncManager: createScreenSyncManager,
    OS_PROFILES: OS_PROFILES,
    OS_ORDER: OS_ORDER,
    CANVAS_WIDTH: CANVAS_WIDTH,
    CANVAS_HEIGHT: CANVAS_HEIGHT,
    formatWorkstationId: formatWorkstationId
  };
});
