(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_06_WORKSTATIONS = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var PALETTE = {
    royalNavy: 0x0f2958,
    deepNavy: 0x081833,
    skyCyan: 0x0ea5e9,
    heritageGold: 0xd4af37,
    chassisDark: 0x111827,
    chassisMid: 0x1e293b,
    aluminum: 0x94a3b8,
    darkMetal: 0x263244,
    matteBlack: 0x0b0f17,
    pcbGreenDark: 0x0b1d2e,
    copper: 0xb87333,
    whiteLed: 0xe0f2fe
  };

  function flipCylinderUV(geo) {
    var uv = geo.attributes.uv;
    if (!uv) return geo;
    for (var i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
    }
    uv.needsUpdate = true;
    return geo;
  }

  function makeRoundedPanel(THREE, w, h, d, mat, name) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (name) mesh.name = name;
    return mesh;
  }

  function drawUbuntuScreen(ctx, w, h, t, blinkOn) {
    // Desktop background: Ubuntu 24.04 inspired deep navy / aubergine / cyan accent
    var bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#081833');
    bg.addColorStop(0.45, '#1f163b');
    bg.addColorStop(0.82, '#3a1a3e');
    bg.addColorStop(1, '#0f2958');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric wallpaper rings
    ctx.save();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.34, h * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.12)';
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.34, h * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Top GNOME bar
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('Activities', 14, 19);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Ubuntu 24.04.1 LTS', 98, 19);
    ctx.textAlign = 'center';
    ctx.fillText('Dec 29  20:41', w / 2, 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0ea5e9';
    ctx.fillText('ETH ●  CPU 18%  RAM 6.4G', w - 16, 19);
    ctx.textAlign = 'left';

    // Left Ubuntu dock
    ctx.fillStyle = 'rgba(8, 14, 28, 0.88)';
    ctx.fillRect(0, 28, 46, h - 28);
    var dockColors = ['#e95420', '#0ea5e9', '#38bdf8', '#d4af37', '#22c55e', '#a855f7', '#64748b'];
    for (var i = 0; i < dockColors.length; i++) {
      var dy = 48 + i * 48;
      ctx.fillStyle = dockColors[i];
      ctx.fillRect(10, dy, 26, 26);
      if (i === 1) {
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(2, dy + 8, 4, 10);
      }
    }

    // VS Code main window
    var vx = 68;
    var vy = 48;
    var vw = w - 92;
    var vh = h - 72;
    ctx.fillStyle = '#0d1526';
    ctx.fillRect(vx, vy, vw, vh);
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, vw, vh);

    // Window title bar
    ctx.fillStyle = '#111d33';
    ctx.fillRect(vx, vy, vw, 26);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.fillText('Visual Studio Code  —  packet_engine.c  [Al-Manar CS Lab]', vx + 54, vy + 17);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(vx + 16, vy + 13, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.arc(vx + 30, vy + 13, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(vx + 44, vy + 13, 5, 0, Math.PI * 2); ctx.fill();

    // VS Code left activity + file explorer
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(vx, vy + 26, 175, vh - 46);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('EXPLORER', vx + 12, vy + 46);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px monospace';
    var files = ['▾ src/', '  • main.c', '  • packet_engine.c', '  • ring_buffer.h', '▾ tests/', '  • bench_net.c', '  Makefile', '  README.md'];
    for (var f = 0; f < files.length; f++) {
      ctx.fillStyle = f === 2 ? '#0ea5e9' : '#94a3b8';
      ctx.fillText(files[f], vx + 12, vy + 66 + f * 19);
    }

    // Editor area
    var ex = vx + 186;
    var ey = vy + 46;
    var codeLines = [
      ['#include', ' <stdio.h>', '#c084fc', '#38bdf8'],
      ['#include', ' <stdint.h>', '#c084fc', '#38bdf8'],
      ['#define', ' RING_SIZE 4096', '#c084fc', '#d4af37'],
      ['', '', '#e2e8f0', '#e2e8f0'],
      ['int', ' process_frame(const uint8_t *buf, size_t len) {', '#60a5fa', '#e2e8f0'],
      ['    if', ' (!buf || len < 14) return -1;', '#f472b6', '#cbd5e1'],
      ['    uint16_t', ' eth_type = (buf[12] << 8) | buf[13];', '#38bdf8', '#e2e8f0'],
      ['    printf', '("[OK] eth=0x%04x bytes=%zu\\n", eth_type, len);', '#4ade80', '#fde047'],
      ['    return', ' 0;', '#f472b6', '#d4af37'],
      ['}', '', '#e2e8f0', '#e2e8f0']
    ];
    ctx.font = '13px monospace';
    for (var c = 0; c < codeLines.length; c++) {
      var ly = ey + c * 21;
      ctx.fillStyle = '#475569';
      ctx.fillText(String(c + 1).padStart(2, ' '), ex, ly);
      ctx.fillStyle = codeLines[c][2];
      ctx.fillText(codeLines[c][0], ex + 26, ly);
      var kwW = ctx.measureText(codeLines[c][0]).width;
      ctx.fillStyle = codeLines[c][3];
      ctx.fillText(codeLines[c][1], ex + 26 + kwW, ly);
    }

    // Integrated GCC terminal panel
    var ty = vy + vh - 160;
    ctx.fillStyle = '#070d19';
    ctx.fillRect(vx + 175, ty, vw - 175, 140);
    ctx.strokeStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.moveTo(vx + 175, ty);
    ctx.lineTo(vx + vw, ty);
    ctx.stroke();

    ctx.fillStyle = '#0ea5e9';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('TERMINAL  —  bash (gcc 13.2.0)', vx + 188, ty + 18);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('student@almanar-lab:~/net$ ', vx + 188, ty + 42);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('gcc -O2 -Wall packet_engine.c -o engine && ./engine', vx + 382, ty + 42);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('[OK] eth=0x0800 bytes=1480   latency=0.14ms', vx + 188, ty + 64);
    ctx.fillText('[OK] eth=0x86dd bytes=1280   latency=0.11ms', vx + 188, ty + 84);
    ctx.fillStyle = '#d4af37';
    var frameNum = Math.floor(t * 24) % 9000 + 1000;
    ctx.fillText('[STATS] frames=' + frameNum + '  drops=0  build=PASS', vx + 188, ty + 104);
    ctx.fillStyle = '#4ade80';
    ctx.fillText('student@almanar-lab:~/net$ ', vx + 188, ty + 126);
    if (blinkOn) {
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(vx + 382, ty + 114, 8, 14);
    }

    // VS Code bottom status bar
    ctx.fillStyle = '#0f2958';
    ctx.fillRect(vx, vy + vh - 20, vw, 20);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '11px monospace';
    ctx.fillText('main*  |  0 errors  0 warnings  |  Ln 7, Col 24  |  UTF-8  |  GCC C17', vx + 12, vy + vh - 6);

    // Subtle moving scanline
    var scanY = (t * 60) % h;
    var scanGrad = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
    scanGrad.addColorStop(0, 'rgba(14,165,233,0)');
    scanGrad.addColorStop(0.5, 'rgba(14,165,233,0.06)');
    scanGrad.addColorStop(1, 'rgba(14,165,233,0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 12, w, 24);
  }

  function drawKaliScreen(ctx, w, h, t, blinkOn) {
    // Dark tactical Kali background
    ctx.fillStyle = '#050b16';
    ctx.fillRect(0, 0, w, h);

    // Top bar
    ctx.fillStyle = '#081833';
    ctx.fillRect(0, 0, w, 28);
    ctx.fillStyle = '#0ea5e9';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('KALI LINUX  //  SEC-LAB NODE 01', 14, 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d4af37';
    ctx.fillText('eth0: 10.42.0.14   MONITOR: ACTIVE', w - 16, 19);
    ctx.textAlign = 'left';

    // Top pane: nmap scan
    ctx.fillStyle = '#071120';
    ctx.fillRect(14, 40, w - 28, h * 0.45);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(14, 40, w - 28, h * 0.45);

    ctx.fillStyle = '#0ea5e9';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('┌──(kali㉿almanar)-[~]  nmap -sV -sC 10.42.0.0/24', 26, 62);
    ctx.font = '12px monospace';
    var nmapLines = [
      ['Starting Nmap 7.95 ( https://nmap.org )', '#94a3b8'],
      ['Nmap scan report for gateway.lab.local (10.42.0.1)', '#e2e8f0'],
      ['PORT     STATE  SERVICE  VERSION', '#d4af37'],
      ['22/tcp   open   ssh      OpenSSH 9.6p1 Ubuntu', '#4ade80'],
      ['80/tcp   open   http     nginx 1.24.0', '#4ade80'],
      ['443/tcp  open   ssl/http TLSv1.3 (ALPN h2)', '#4ade80'],
      ['5432/tcp filtered postgresql', '#f59e0b'],
      ['8443/tcp open   https-alt Al-Manar Telemetry API', '#38bdf8'],
      ['Nmap done: 256 IP addresses (14 hosts up) scanned in 2.41s', '#94a3b8']
    ];
    for (var i = 0; i < nmapLines.length; i++) {
      ctx.fillStyle = nmapLines[i][1];
      ctx.fillText(nmapLines[i][0], 26, 86 + i * 19);
    }

    // Bottom pane: wireshark / packet stats
    var py = Math.floor(h * 0.51);
    var ph = h - py - 18;
    ctx.fillStyle = '#060e1c';
    ctx.fillRect(14, py, w - 28, ph);
    ctx.strokeStyle = '#1e3a5f';
    ctx.strokeRect(14, py, w - 28, ph);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('WIRESHARK LIVE CAPTURE  —  eth0  |  BPF: tcp or dns', 26, py + 22);
    ctx.fillStyle = '#d4af37';
    ctx.font = '11px monospace';
    ctx.fillText('NO.    TIME       SOURCE         DESTINATION    PROTO  LEN  INFO', 26, py + 44);

    var tick = Math.floor(t * 2);
    var protos = ['TCP', 'TLSv1.3', 'DNS', 'ICMP', 'SSHv2', 'HTTP/2'];
    var infos = [
      '443 → 52140 [ACK] Seq=1421 Win=65535',
      'Application Data [encrypted]',
      'Standard query A lab.almanar.edu',
      'Echo (ping) reply id=0x1f0a ttl=64',
      'Server: Encrypted packet (len=124)',
      'HEADERS[15]: GET /api/v1/status'
    ];
    var pColors = ['#38bdf8', '#a78bfa', '#4ade80', '#f472b6', '#fbbf24', '#2dd4bf'];
    for (var p = 0; p < 7; p++) {
      var idx = (tick + p) % protos.length;
      var pktNo = 18400 + tick * 3 + p;
      var sec = (12.4 + (tick * 0.17 + p * 0.09)).toFixed(3);
      var ry = py + 66 + p * 20;
      ctx.fillStyle = p === 6 ? 'rgba(14,165,233,0.16)' : (p % 2 === 0 ? 'rgba(15,41,88,0.22)' : 'transparent');
      ctx.fillRect(20, ry - 13, w - 40, 18);
      ctx.fillStyle = pColors[idx];
      var rowText =
        String(pktNo).padEnd(7, ' ') +
        sec.padEnd(11, ' ') +
        ('10.42.0.' + (10 + idx)).padEnd(15, ' ') +
        '10.42.0.1      ' +
        protos[idx].padEnd(7, ' ') +
        String(64 + ((pktNo * 13) % 900)).padEnd(5, ' ') +
        infos[idx];
      ctx.fillText(rowText, 26, ry);
    }

    // Prompt + blinking cursor
    ctx.fillStyle = '#0ea5e9';
    ctx.font = '12px monospace';
    ctx.fillText('└─# tshark -i eth0 -q -z io,stat,1', 26, py + ph - 14);
    if (blinkOn) {
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(284, py + ph - 26, 8, 14);
    }

    // Scanline
    var scanY = (t * 80) % h;
    var scanGrad = ctx.createLinearGradient(0, scanY - 10, 0, scanY + 10);
    scanGrad.addColorStop(0, 'rgba(14,165,233,0)');
    scanGrad.addColorStop(0.5, 'rgba(14,165,233,0.08)');
    scanGrad.addColorStop(1, 'rgba(14,165,233,0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 10, w, 20);
  }

  function createScreenTexture(THREE, mode) {
    if (typeof document === 'undefined') {
      return null;
    }
    var canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 432;
    var ctx = canvas.getContext('2d');
    if (mode === 'ubuntu') {
      drawUbuntuScreen(ctx, canvas.width, canvas.height, 0, true);
    } else {
      drawKaliScreen(ctx, canvas.width, canvas.height, 0, true);
    }
    var texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return {
      canvas: canvas,
      ctx: ctx,
      texture: texture,
      mode: mode,
      lastDraw: -1
    };
  }

  function buildCurvedMonitor(THREE, opts) {
    var mode = opts.mode || 'ubuntu';
    var bezelMat = opts.bezelMat;
    var backMat = opts.backMat;
    var accentMat = opts.accentMat;
    var metalMat = opts.metalMat;

    var monGroup = new THREE.Group();
    monGroup.name = mode === 'ubuntu' ? 'Monitor_A_Ubuntu_27in' : 'Monitor_B_Kali_27in';

    // 27" 16:9 curved monitor dimensions
    var width = 0.598;
    var height = 0.336;
    var radius = 1.15;
    var arc = width / radius; // ~0.52 rad

    // Screen arc surface facing +Z (concave toward viewer)
    var screenGeo = new THREE.CylinderGeometry(radius, radius, height, 32, 1, true, -arc / 2, arc);
    flipCylinderUV(screenGeo);

    var screenHandle = createScreenTexture(THREE, mode);
    var screenMat;
    if (screenHandle && screenHandle.texture) {
      screenMat = new THREE.MeshStandardMaterial({
        map: screenHandle.texture,
        emissive: 0xffffff,
        emissiveMap: screenHandle.texture,
        emissiveIntensity: 0.72,
        roughness: 0.22,
        metalness: 0.05,
        side: THREE.BackSide
      });
    } else {
      screenMat = new THREE.MeshStandardMaterial({
        color: mode === 'ubuntu' ? 0x162447 : 0x061325,
        emissive: mode === 'ubuntu' ? 0x0ea5e9 : 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.1,
        side: THREE.BackSide
      });
    }

    var screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.name = mode === 'ubuntu' ? 'Monitor_A_Screen' : 'Monitor_B_Screen';
    screenMesh.rotation.y = Math.PI;
    screenMesh.position.z = radius;
    monGroup.add(screenMesh);

    // Outer curved back shell slightly behind the screen
    var shellGeo = new THREE.CylinderGeometry(radius + 0.022, radius + 0.022, height + 0.024, 32, 1, true, -(arc + 0.014) / 2, arc + 0.014);
    var shellMesh = new THREE.Mesh(shellGeo, backMat);
    shellMesh.name = mode + '_RearShell';
    shellMesh.rotation.y = Math.PI;
    shellMesh.position.z = radius + 0.002;
    monGroup.add(shellMesh);

    // Curved inner back-cap plate so looking from behind looks solid
    var innerBackGeo = new THREE.CylinderGeometry(radius + 0.006, radius + 0.006, height + 0.016, 24, 1, true, -arc / 2, arc);
    var innerBackMesh = new THREE.Mesh(innerBackGeo, backMat);
    innerBackMesh.rotation.y = Math.PI;
    innerBackMesh.position.z = radius + 0.002;
    monGroup.add(innerBackMesh);

    // Top, bottom, left, right thin curved bezel strips
    var topBezelGeo = new THREE.CylinderGeometry(radius - 0.001, radius + 0.023, 0.011, 28, 1, true, -(arc + 0.014) / 2, arc + 0.014);
    var topBezel = new THREE.Mesh(topBezelGeo, bezelMat);
    topBezel.rotation.y = Math.PI;
    topBezel.position.set(0, height / 2 + 0.006, radius);
    monGroup.add(topBezel);

    var botBezel = new THREE.Mesh(topBezelGeo, bezelMat);
    botBezel.rotation.y = Math.PI;
    botBezel.position.set(0, -(height / 2 + 0.006), radius);
    monGroup.add(botBezel);

    // Bottom chin bar with subtle cyan/gold accent strip
    var chinW = width * 0.99;
    var chin = makeRoundedPanel(THREE, chinW, 0.016, 0.018, bezelMat, mode + '_Chin');
    chin.position.set(0, -(height / 2 + 0.009), radius * (1 - Math.cos(arc / 2)) * 0.45);
    monGroup.add(chin);

    var ledStrip = makeRoundedPanel(THREE, 0.036, 0.003, 0.004, accentMat, mode + '_PowerLED');
    ledStrip.position.set(0, -(height / 2 + 0.012), radius * (1 - Math.cos(arc / 2)) * 0.45 + 0.01);
    monGroup.add(ledStrip);

    // Left & right side bezel caps
    var sideEdgeZ = radius - Math.cos(arc / 2) * (radius + 0.011);
    var sideEdgeX = Math.sin(arc / 2) * (radius + 0.006);
    [-1, 1].forEach(function (dir) {
      var sideCap = makeRoundedPanel(THREE, 0.011, height + 0.024, 0.026, bezelMat, mode + '_SideBezel');
      sideCap.position.set(dir * sideEdgeX, 0, sideEdgeZ + 0.006);
      sideCap.rotation.y = -dir * (arc / 2);
      monGroup.add(sideCap);
    });

    // Rear VESA mount boss + housing bump
    var vesaPlate = makeRoundedPanel(THREE, 0.115, 0.115, 0.016, metalMat, mode + '_VESAPlate');
    vesaPlate.position.set(0, 0, -0.026);
    monGroup.add(vesaPlate);

    var vesaBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 16), bezelMat);
    vesaBoss.rotation.x = Math.PI / 2;
    vesaBoss.position.set(0, 0, -0.042);
    monGroup.add(vesaBoss);

    return {
      group: monGroup,
      screenHandle: screenHandle
    };
  }

  function buildDualMonitorArm(THREE, metalMat, darkMat, accentCyanMat, accentGoldMat) {
    var armGroup = new THREE.Group();
    armGroup.name = 'Dual_GasSpring_Monitor_Arm';

    // Weighted desk clamp base anchored at rear edge of desk (z = -0.34)
    var clampBase = new THREE.Group();
    clampBase.position.set(-0.08, 0, -0.34);

    // Top weighted plate sitting flush on desk y = 0
    var topPlate = makeRoundedPanel(THREE, 0.13, 0.018, 0.12, darkMat, 'Clamp_TopPlate');
    topPlate.position.set(0, 0.009, 0.02);
    clampBase.add(topPlate);

    var trimBand = makeRoundedPanel(THREE, 0.132, 0.004, 0.122, accentCyanMat, 'Clamp_AccentTrim');
    trimBand.position.set(0, 0.016, 0.02);
    clampBase.add(trimBand);

    // Rear C-clamp bracket wrapping below desk edge
    var backBracket = makeRoundedPanel(THREE, 0.10, 0.12, 0.022, metalMat, 'Clamp_RearSpine');
    backBracket.position.set(0, -0.048, -0.038);
    clampBase.add(backBracket);

    var bottomJaw = makeRoundedPanel(THREE, 0.10, 0.016, 0.08, metalMat, 'Clamp_BottomJaw');
    bottomJaw.position.set(0, -0.102, -0.008);
    clampBase.add(bottomJaw);

    var clampScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.07, 12), accentGoldMat);
    clampScrew.position.set(0, -0.068, 0.012);
    clampBase.add(clampScrew);

    // Vertical main pole
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.023, 0.34, 18), metalMat);
    pole.name = 'Arm_MainPole';
    pole.position.set(0, 0.18, 0);
    clampBase.add(pole);

    // Collar hub + gold ring
    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.055, 20), darkMat);
    collar.position.set(0, 0.19, 0);
    clampBase.add(collar);

    var goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0355, 0.0355, 0.006, 20), accentGoldMat);
    goldRing.position.set(0, 0.215, 0);
    clampBase.add(goldRing);

    // Dual articulated gas-spring arms (left & right)
    [-1, 1].forEach(function (side) {
      var sideArm = new THREE.Group();
      sideArm.name = side < 0 ? 'Arm_Left_GasSpring' : 'Arm_Right_GasSpring';
      sideArm.position.set(0, 0.19, 0);

      // Lower arm segment angling outward and upward
      var lowerPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.044, 14), metalMat);
      lowerPivot.position.set(side * 0.038, 0, 0.01);
      sideArm.add(lowerPivot);

      var lowerArm = makeRoundedPanel(THREE, 0.22, 0.03, 0.03, darkMat, 'Arm_LowerStrut');
      lowerArm.position.set(side * 0.13, 0.065, 0.035);
      lowerArm.rotation.z = side * 0.48;
      lowerArm.rotation.y = -side * 0.18;
      sideArm.add(lowerArm);

      // Hydraulic gas-spring piston cylinder parallel to lower arm
      var piston = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.18, 12), metalMat);
      piston.position.set(side * 0.13, 0.042, 0.046);
      piston.rotation.z = Math.PI / 2 - side * 0.48;
      piston.rotation.y = -side * 0.18;
      sideArm.add(piston);

      // Elbow joint
      var elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.046, 14), accentGoldMat);
      elbow.position.set(side * 0.225, 0.118, 0.056);
      sideArm.add(elbow);

      // Upper arm segment reaching toward VESA mount
      var upperArm = makeRoundedPanel(THREE, 0.14, 0.026, 0.026, darkMat, 'Arm_UpperStrut');
      upperArm.position.set(side * 0.275, 0.145, 0.075);
      upperArm.rotation.z = side * 0.28;
      upperArm.rotation.y = -side * 0.28;
      sideArm.add(upperArm);

      // Rear cable management clip
      var clip = makeRoundedPanel(THREE, 0.026, 0.018, 0.034, accentCyanMat, 'Arm_CableClip');
      clip.position.set(side * 0.15, 0.05, 0.015);
      sideArm.add(clip);

      clampBase.add(sideArm);
    });

    armGroup.add(clampBase);
    return armGroup;
  }

  function buildMechanicalKeyboard(THREE, chassisMat, aluMat, keyMat, cyanMat, goldMat) {
    var kb = new THREE.Group();
    kb.name = 'Mechanical_RGB_Keyboard';

    var kw = 0.445;
    var kd = 0.142;

    // Angled chassis base
    var base = makeRoundedPanel(THREE, kw, 0.022, kd, chassisMat, 'KB_Chassis');
    base.position.set(0, 0.011, 0);
    kb.add(base);

    // Brushed aluminum top deck
    var deck = makeRoundedPanel(THREE, kw - 0.008, 0.004, kd - 0.008, aluMat, 'KB_AluminumDeck');
    deck.position.set(0, 0.023, 0);
    kb.add(deck);

    // RGB backlit glow plate beneath keycaps
    var glowMat = new THREE.MeshStandardMaterial({
      color: PALETTE.skyCyan,
      emissive: PALETTE.skyCyan,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.1
    });
    var glowPlate = makeRoundedPanel(THREE, kw - 0.022, 0.003, kd - 0.024, glowMat, 'KB_RGBBacklight');
    glowPlate.position.set(0, 0.025, -0.002);
    kb.add(glowPlate);

    // Raised keycap bank grid (6 rows: Fn + 5 typing rows across main + nav + numpad)
    var mainX = -kw / 2 + 0.016;
    var rowStartZ = -kd / 2 + 0.018;
    var rowZStep = 0.02;

    for (var r = 0; r < 6; r++) {
      var cols = r === 5 ? 9 : 15;
      var zPos = rowStartZ + r * rowZStep;
      var cursorX = mainX;
      for (var c = 0; c < cols; c++) {
        var keyW = 0.0175;
        if (r === 5 && c === 3) keyW = 0.112; // spacebar
        else if (r === 5 && c < 3) keyW = 0.022;
        else if (r === 5 && c > 3) keyW = 0.022;
        else if (r === 2 && c === 14) keyW = 0.024;
        else if (r === 3 && c === 0) keyW = 0.026;
        else if (r === 4 && (c === 0 || c === 14)) keyW = 0.026;

        var mat = (r === 0 && c === 0) ? goldMat : ((r === 3 && c === 14) ? cyanMat : keyMat);
        var keyH = r === 0 ? 0.009 : 0.011;
        var cap = new THREE.Mesh(new THREE.BoxGeometry(keyW, keyH, 0.0165), mat);
        cap.position.set(cursorX + keyW / 2, 0.029, zPos);
        kb.add(cap);
        cursorX += keyW + 0.0022;
      }
    }

    // Navigation / arrow cluster
    var navX = 0.095;
    for (var nr = 0; nr < 3; nr++) {
      for (var nc = 0; nc < 3; nc++) {
        var nCap = new THREE.Mesh(new THREE.BoxGeometry(0.0165, 0.01, 0.0165), keyMat);
        nCap.position.set(navX + nc * 0.019, 0.029, rowStartZ + (nr + 1) * rowZStep);
        kb.add(nCap);
      }
    }
    // Arrow keys
    var arrowCoords = [[1, 4], [0, 5], [1, 5], [2, 5]];
    arrowCoords.forEach(function (ac) {
      var aCap = new THREE.Mesh(new THREE.BoxGeometry(0.0165, 0.01, 0.0165), cyanMat);
      aCap.position.set(navX + ac[0] * 0.019, 0.029, rowStartZ + ac[1] * rowZStep);
      kb.add(aCap);
    });

    // Numpad bank
    var numX = 0.16;
    for (var pr = 0; pr < 5; pr++) {
      for (var pc = 0; pc < 4; pc++) {
        var pCap = new THREE.Mesh(new THREE.BoxGeometry(0.0155, 0.01, 0.016), (pr === 4 && pc === 3) ? goldMat : keyMat);
        pCap.position.set(numX + pc * 0.0175, 0.029, rowStartZ + (pr + 1) * rowZStep);
        kb.add(pCap);
      }
    }

    // Ergonomic tilted wrist rest
    var wristRest = makeRoundedPanel(THREE, kw, 0.014, 0.068, new THREE.MeshStandardMaterial({
      color: PALETTE.deepNavy,
      roughness: 0.78,
      metalness: 0.08
    }), 'KB_WristRest');
    wristRest.position.set(0, 0.007, kd / 2 + 0.036);
    wristRest.rotation.x = 0.04;
    kb.add(wristRest);

    // Subtle keyboard angle toward user
    kb.rotation.x = 0.06;

    return {
      group: kb,
      glowMat: glowMat
    };
  }

  function buildDeskMatAndMouse(THREE, navyMat, cyanMat, darkMat, goldMat) {
    var group = new THREE.Group();
    group.name = 'DeskMat_And_Mouse';

    // Large stitched dark-navy desk mat with cyan border
    var mw = 0.82;
    var md = 0.34;
    var matBase = makeRoundedPanel(THREE, mw, 0.004, md, navyMat, 'DeskMat_Surface');
    matBase.position.set(-0.04, 0.002, 0.08);
    group.add(matBase);

    // Stitched cyan border rails
    var borderT = 0.004;
    var borderH = 0.0045;
    var topB = makeRoundedPanel(THREE, mw, borderH, borderT, cyanMat, 'DeskMat_Stitch_N');
    topB.position.set(-0.04, 0.0022, 0.08 - md / 2 + borderT / 2);
    group.add(topB);
    var botB = makeRoundedPanel(THREE, mw, borderH, borderT, cyanMat, 'DeskMat_Stitch_S');
    botB.position.set(-0.04, 0.0022, 0.08 + md / 2 - borderT / 2);
    group.add(botB);
    var leftB = makeRoundedPanel(THREE, borderT, borderH, md, cyanMat, 'DeskMat_Stitch_W');
    leftB.position.set(-0.04 - mw / 2 + borderT / 2, 0.0022, 0.08);
    group.add(leftB);
    var rightB = makeRoundedPanel(THREE, borderT, borderH, md, cyanMat, 'DeskMat_Stitch_E');
    rightB.position.set(-0.04 + mw / 2 - borderT / 2, 0.0022, 0.08);
    group.add(rightB);

    // Ergonomic gaming/workstation mouse
    var mouse = new THREE.Group();
    mouse.name = 'Ergonomic_Mouse';
    mouse.position.set(0.24, 0.004, 0.10);

    var body = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      darkMat
    );
    body.scale.set(0.95, 0.92, 1.85);
    mouse.add(body);

    var scrollWheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.008, 12),
      goldMat
    );
    scrollWheel.rotation.z = Math.PI / 2;
    scrollWheel.position.set(0, 0.024, -0.022);
    mouse.add(scrollWheel);

    var rearGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.003, 0.012),
      cyanMat
    );
    rearGlow.position.set(0, 0.015, 0.046);
    mouse.add(rearGlow);

    group.add(mouse);
    return group;
  }

  function buildFanAssembly(THREE, radius, bladeCount, frameMat, bladeMat, ringColor) {
    var fanGroup = new THREE.Group();

    // Outer square-ish frame ring
    var ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, radius * 0.11, 8, 20),
      frameMat
    );
    fanGroup.add(ring);

    // RGB LED halo ring
    var ledMat = new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: ringColor,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.1
    });
    var halo = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, radius * 0.055, 6, 20),
      ledMat
    );
    fanGroup.add(halo);

    // Spinning rotor hub + angled blades
    var rotor = new THREE.Group();
    rotor.name = 'Fan_Rotor';
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, radius * 0.22, 14),
      frameMat
    );
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    for (var i = 0; i < bladeCount; i++) {
      var angle = (i / bladeCount) * Math.PI * 2;
      var blade = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.56, radius * 0.18, radius * 0.04),
        bladeMat
      );
      var bx = Math.cos(angle) * radius * 0.5;
      var by = Math.sin(angle) * radius * 0.5;
      blade.position.set(bx, by, 0);
      blade.rotation.z = angle;
      blade.rotation.y = 0.42;
      rotor.add(blade);
    }

    fanGroup.add(rotor);
    return { assembly: fanGroup, rotor: rotor, ledMat: ledMat };
  }

  function buildPCTower(THREE, fansOut) {
    var tower = new THREE.Group();
    tower.name = 'RGB_MidTower_PC';

    var cw = 0.215; // width (X)
    var ch = 0.455; // height (Y)
    var cd = 0.45;  // depth (Z)

    var caseMat = new THREE.MeshStandardMaterial({
      color: PALETTE.deepNavy,
      roughness: 0.48,
      metalness: 0.55
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: PALETTE.royalNavy,
      roughness: 0.42,
      metalness: 0.62
    });
    var darkFrameMat = new THREE.MeshStandardMaterial({
      color: PALETTE.matteBlack,
      roughness: 0.55,
      metalness: 0.45
    });
    var pcbMat = new THREE.MeshStandardMaterial({
      color: PALETTE.pcbGreenDark,
      roughness: 0.62,
      metalness: 0.25
    });
    var aluMat = new THREE.MeshStandardMaterial({
      color: PALETTE.aluminum,
      roughness: 0.3,
      metalness: 0.85
    });
    var cyanLedMat = new THREE.MeshStandardMaterial({
      color: PALETTE.skyCyan,
      emissive: PALETTE.skyCyan,
      emissiveIntensity: 1.0,
      roughness: 0.2,
      metalness: 0.1
    });
    var goldMat = new THREE.MeshStandardMaterial({
      color: PALETTE.heritageGold,
      emissive: PALETTE.heritageGold,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.88
    });
    var bladeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.15
    });

    // 4 rubber/chrome case feet
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pair) {
      var foot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.018, 12), darkFrameMat);
      foot.position.set(pair[0] * (cw / 2 - 0.028), 0.009, pair[1] * (cd / 2 - 0.04));
      tower.add(foot);
    });

    var baseY = 0.018;

    // Bottom panel
    var bottomPanel = makeRoundedPanel(THREE, cw, 0.012, cd, caseMat, 'PC_Bottom');
    bottomPanel.position.set(0, baseY + 0.006, 0);
    tower.add(bottomPanel);

    // Top panel + magnetic dust filter + power button
    var topPanel = makeRoundedPanel(THREE, cw, 0.016, cd, caseMat, 'PC_Top');
    topPanel.position.set(0, baseY + ch - 0.008, 0);
    tower.add(topPanel);

    var topFilter = makeRoundedPanel(THREE, cw * 0.68, 0.004, cd * 0.62, darkFrameMat, 'PC_TopFilter');
    topFilter.position.set(0, baseY + ch + 0.001, -0.02);
    tower.add(topFilter);

    // Power LED & HDD LED on top front I/O
    var pwrLedMat = new THREE.MeshStandardMaterial({
      color: PALETTE.skyCyan,
      emissive: PALETTE.skyCyan,
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    var hddLedMat = new THREE.MeshStandardMaterial({
      color: PALETTE.heritageGold,
      emissive: PALETTE.heritageGold,
      emissiveIntensity: 0.9,
      roughness: 0.2
    });
    var pwrBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 12), pwrLedMat);
    pwrBtn.name = 'PC_PowerLED';
    pwrBtn.position.set(0.035, baseY + ch + 0.002, cd / 2 - 0.045);
    tower.add(pwrBtn);

    var hddLed = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.004, 0.007), hddLedMat);
    hddLed.name = 'PC_HDDLED';
    hddLed.position.set(0.012, baseY + ch + 0.002, cd / 2 - 0.045);
    tower.add(hddLed);

    // Right solid steel side panel (+X)
    var rightPanel = makeRoundedPanel(THREE, 0.01, ch, cd, caseMat, 'PC_RightSide');
    rightPanel.position.set(cw / 2 - 0.005, baseY + ch / 2, 0);
    tower.add(rightPanel);

    // Rear panel (-Z)
    var rearPanel = makeRoundedPanel(THREE, cw, ch, 0.01, caseMat, 'PC_Rear');
    rearPanel.position.set(0, baseY + ch / 2, -cd / 2 + 0.005);
    tower.add(rearPanel);

    // Front vented frame bezel (+Z) with left/right rails so front fans remain clearly visible
    var railW = 0.028;
    [-1, 1].forEach(function (dir) {
      var frontRail = makeRoundedPanel(THREE, railW, ch, 0.024, trimMat, 'PC_FrontRail');
      frontRail.position.set(dir * (cw / 2 - railW / 2), baseY + ch / 2, cd / 2 - 0.012);
      tower.add(frontRail);
    });
    var frontTop = makeRoundedPanel(THREE, cw, 0.032, 0.024, trimMat, 'PC_FrontTop');
    frontTop.position.set(0, baseY + ch - 0.016, cd / 2 - 0.012);
    tower.add(frontTop);
    var frontBot = makeRoundedPanel(THREE, cw, 0.032, 0.024, trimMat, 'PC_FrontBot');
    frontBot.position.set(0, baseY + 0.016, cd / 2 - 0.012);
    tower.add(frontBot);

    // Accent strip along front edge
    var frontGlow = makeRoundedPanel(THREE, 0.006, ch - 0.07, 0.006, cyanLedMat, 'PC_FrontAccentStrip');
    frontGlow.position.set(-cw / 2 + 0.004, baseY + ch / 2, cd / 2 - 0.002);
    tower.add(frontGlow);

    // Internal PSU shroud (bottom compartment)
    var psuShroud = makeRoundedPanel(THREE, cw - 0.022, 0.105, cd - 0.04, darkFrameMat, 'PC_PSUShroud');
    psuShroud.position.set(0, baseY + 0.062, -0.008);
    tower.add(psuShroud);

    var psuBadge = makeRoundedPanel(THREE, 0.004, 0.022, 0.085, goldMat, 'PC_PSUBadge');
    psuBadge.position.set(-cw / 2 + 0.012, baseY + 0.062, -0.05);
    tower.add(psuBadge);

    // Motherboard PCB (mounted vertically against right internal tray)
    var moboX = cw / 2 - 0.026;
    var mobo = makeRoundedPanel(THREE, 0.008, 0.275, 0.235, pcbMat, 'PC_MotherboardPCB');
    mobo.position.set(moboX, baseY + 0.265, -0.065);
    tower.add(mobo);

    // VRM heatsinks & I/O shroud
    var vrmHeat = makeRoundedPanel(THREE, 0.028, 0.085, 0.036, aluMat, 'PC_VRMHeatsink');
    vrmHeat.position.set(moboX - 0.016, baseY + 0.34, -0.155);
    tower.add(vrmHeat);
    var vrmTop = makeRoundedPanel(THREE, 0.026, 0.024, 0.095, aluMat, 'PC_VRMTop');
    vrmTop.position.set(moboX - 0.015, baseY + 0.382, -0.075);
    tower.add(vrmTop);

    // 4 RAM sticks with glowing RGB light bars
    for (var r = 0; r < 4; r++) {
      var ramZ = -0.015 + r * 0.013;
      var ram = makeRoundedPanel(THREE, 0.042, 0.11, 0.006, darkFrameMat, 'PC_RAM_' + r);
      ram.position.set(moboX - 0.024, baseY + 0.31, ramZ);
      tower.add(ram);

      var ramLed = makeRoundedPanel(THREE, 0.005, 0.106, 0.005, r % 2 === 0 ? cyanLedMat : goldMat, 'PC_RAM_LED_' + r);
      ramLed.position.set(moboX - 0.046, baseY + 0.31, ramZ);
      tower.add(ramLed);
    }

    // Tower CPU cooler (heatsink fin stack + copper pipes + front fan shroud)
    var coolerBody = makeRoundedPanel(THREE, 0.095, 0.092, 0.072, aluMat, 'PC_CPUCooler');
    coolerBody.position.set(moboX - 0.056, baseY + 0.31, -0.095);
    tower.add(coolerBody);

    var coolerCap = makeRoundedPanel(THREE, 0.006, 0.094, 0.074, darkFrameMat, 'PC_CPUCoolerCap');
    coolerCap.position.set(moboX - 0.105, baseY + 0.31, -0.095);
    tower.add(coolerCap);

    var coolerGlow = makeRoundedPanel(THREE, 0.004, 0.04, 0.04, cyanLedMat, 'PC_CPUCoolerGlow');
    coolerGlow.position.set(moboX - 0.108, baseY + 0.31, -0.095);
    tower.add(coolerGlow);

    // Dual-fan GPU with illuminated Sky Cyan / Gold side strip
    var gpu = new THREE.Group();
    gpu.name = 'PC_DualFan_GPU';
    var gpuBody = makeRoundedPanel(THREE, 0.115, 0.046, 0.265, darkFrameMat, 'GPU_Shroud');
    gpuBody.position.set(moboX - 0.062, baseY + 0.195, -0.052);
    gpu.add(gpuBody);

    var gpuBackplate = makeRoundedPanel(THREE, 0.115, 0.005, 0.265, aluMat, 'GPU_Backplate');
    gpuBackplate.position.set(moboX - 0.062, baseY + 0.22, -0.052);
    gpu.add(gpuBackplate);

    var gpuCyanStrip = makeRoundedPanel(THREE, 0.005, 0.009, 0.145, cyanLedMat, 'GPU_Strip_Cyan');
    gpuCyanStrip.position.set(moboX - 0.121, baseY + 0.206, -0.015);
    gpu.add(gpuCyanStrip);

    var gpuGoldStrip = makeRoundedPanel(THREE, 0.005, 0.006, 0.095, goldMat, 'GPU_Strip_Gold');
    gpuGoldStrip.position.set(moboX - 0.121, baseY + 0.194, -0.115);
    gpu.add(gpuGoldStrip);

    // Dual fans underneath GPU
    [-0.11, 0.01].forEach(function (fz, idx) {
      var gFan = buildFanAssembly(THREE, 0.044, 7, darkFrameMat, bladeMat, idx === 0 ? PALETTE.skyCyan : PALETTE.heritageGold);
      gFan.assembly.rotation.x = Math.PI / 2;
      gFan.assembly.position.set(moboX - 0.062, baseY + 0.171, fz);
      gpu.add(gFan.assembly);
    });
    tower.add(gpu);

    // 3 spinning front RGB fans (+Z face)
    var frontFanY = [baseY + 0.135, baseY + 0.255, baseY + 0.375];
    var frontColors = [PALETTE.skyCyan, PALETTE.heritageGold, PALETTE.skyCyan];
    for (var fi = 0; fi < 3; fi++) {
      var fFan = buildFanAssembly(THREE, 0.052, 7, darkFrameMat, bladeMat, frontColors[fi]);
      fFan.assembly.name = 'PC_FrontFan_' + fi;
      fFan.assembly.position.set(0, frontFanY[fi], cd / 2 - 0.028);
      tower.add(fFan.assembly);
      fansOut.push(fFan.rotor);
    }

    // 1 spinning rear RGB exhaust fan (-Z face)
    var rearFan = buildFanAssembly(THREE, 0.048, 7, darkFrameMat, bladeMat, PALETTE.skyCyan);
    rearFan.assembly.name = 'PC_RearFan';
    rearFan.assembly.position.set(-0.015, baseY + 0.335, -cd / 2 + 0.022);
    tower.add(rearFan.assembly);
    fansOut.push(rearFan.rotor);

    // Transparent left side panel (-X) using ONLY MeshStandardMaterial
    var sideGlassMat = new THREE.MeshStandardMaterial({
      color: 0xbfe7ff,
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.18,
      depthWrite: false
    });
    var leftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.006, ch - 0.024, cd - 0.03), sideGlassMat);
    leftGlass.name = 'PC_TransparentSidePanel';
    leftGlass.position.set(-cw / 2 + 0.004, baseY + ch / 2, -0.005);
    tower.add(leftGlass);

    // 4 thumbscrews securing the side panel
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pair) {
      var screw = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 10), goldMat);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(-cw / 2 + 0.001, baseY + ch / 2 + pair[0] * (ch / 2 - 0.035), pair[1] * (cd / 2 - 0.035));
      tower.add(screw);
    });

    return {
      group: tower,
      pwrLedMat: pwrLedMat,
      hddLedMat: hddLedMat
    };
  }

  function createDualMonitorWorkstation(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = opts.name || 'DualMonitor_Workstation';

    var fans = [];
    var screens = [];

    var bezelMat = new THREE.MeshStandardMaterial({
      color: PALETTE.chassisDark,
      roughness: 0.45,
      metalness: 0.4
    });
    var backMat = new THREE.MeshStandardMaterial({
      color: PALETTE.deepNavy,
      roughness: 0.5,
      metalness: 0.45
    });
    var metalMat = new THREE.MeshStandardMaterial({
      color: PALETTE.aluminum,
      roughness: 0.32,
      metalness: 0.85
    });
    var darkMetalMat = new THREE.MeshStandardMaterial({
      color: PALETTE.darkMetal,
      roughness: 0.45,
      metalness: 0.65
    });
    var navyMat = new THREE.MeshStandardMaterial({
      color: PALETTE.deepNavy,
      roughness: 0.88,
      metalness: 0.05
    });
    var cyanMat = new THREE.MeshStandardMaterial({
      color: PALETTE.skyCyan,
      emissive: PALETTE.skyCyan,
      emissiveIntensity: 0.78,
      roughness: 0.25,
      metalness: 0.15
    });
    var goldMat = new THREE.MeshStandardMaterial({
      color: PALETTE.heritageGold,
      emissive: PALETTE.heritageGold,
      emissiveIntensity: 0.22,
      roughness: 0.3,
      metalness: 0.85
    });
    var keyMat = new THREE.MeshStandardMaterial({
      color: 0x172033,
      roughness: 0.55,
      metalness: 0.15
    });

    // Articulated gas-spring dual monitor arm + weighted clamp
    var arm = buildDualMonitorArm(THREE, metalMat, darkMetalMat, cyanMat, goldMat);
    group.add(arm);

    // Monitor A (left): Ubuntu 24.04 LTS
    var monA = buildCurvedMonitor(THREE, {
      mode: 'ubuntu',
      bezelMat: bezelMat,
      backMat: backMat,
      accentMat: cyanMat,
      metalMat: metalMat
    });
    monA.group.position.set(-0.385, 0.345, -0.22);
    monA.group.rotation.y = 0.24;
    group.add(monA.group);
    if (monA.screenHandle) screens.push(monA.screenHandle);

    // Monitor B (right): Kali Linux
    var monB = buildCurvedMonitor(THREE, {
      mode: 'kali',
      bezelMat: bezelMat,
      backMat: backMat,
      accentMat: goldMat,
      metalMat: metalMat
    });
    monB.group.position.set(0.225, 0.345, -0.22);
    monB.group.rotation.y = -0.24;
    group.add(monB.group);
    if (monB.screenHandle) screens.push(monB.screenHandle);

    // Desk mat & ergonomic mouse
    var matAndMouse = buildDeskMatAndMouse(THREE, navyMat, cyanMat, bezelMat, goldMat);
    group.add(matAndMouse);

    // Full-size mechanical RGB keyboard
    var kb = buildMechanicalKeyboard(THREE, darkMetalMat, metalMat, keyMat, cyanMat, goldMat);
    kb.group.position.set(-0.11, 0.004, 0.08);
    group.add(kb.group);

    // Mid-tower transparent-side-panel RGB PC case on right side
    var pc = buildPCTower(THREE, fans);
    pc.group.position.set(0.62, 0, -0.04);
    pc.group.rotation.y = -0.14;
    group.add(pc.group);

    // Optional workstation placement offset
    if (opts.position) {
      group.position.set(opts.position.x || 0, opts.position.y || 0, opts.position.z || 0);
    }

    function update(t) {
      var time = typeof t === 'number' ? t : 0;

      // Spin 3 front + 1 rear RGB case fans
      for (var i = 0; i < fans.length; i++) {
        fans[i].rotation.z = time * (9.5 + i * 0.65);
      }

      // Subtle LED activity
      if (pc.pwrLedMat) {
        pc.pwrLedMat.emissiveIntensity = 1.0 + Math.sin(time * 2.2) * 0.2;
      }
      if (pc.hddLedMat) {
        pc.hddLedMat.emissiveIntensity = Math.sin(time * 13.7) > 0.35 ? 1.4 : 0.25;
      }

      // Subtle RGB keyboard backlight breathing
      if (kb.glowMat) {
        kb.glowMat.emissiveIntensity = 0.72 + Math.sin(time * 1.8) * 0.18;
      }

      // Live CanvasTexture updates (throttled for smooth performance)
      if (typeof document !== 'undefined') {
        var blinkOn = Math.floor(time * 2) % 2 === 0;
        for (var s = 0; s < screens.length; s++) {
          var scr = screens[s];
          if (Math.abs(time - scr.lastDraw) >= 0.12) {
            scr.lastDraw = time;
            if (scr.mode === 'ubuntu') {
              drawUbuntuScreen(scr.ctx, scr.canvas.width, scr.canvas.height, time, blinkOn);
            } else {
              drawKaliScreen(scr.ctx, scr.canvas.width, scr.canvas.height, time, blinkOn);
            }
            scr.texture.needsUpdate = true;
          }
        }
      }
    }

    return {
      group: group,
      fans: fans,
      update: update
    };
  }

  function createWorkstationRow(THREE, opts) {
    opts = opts || {};
    var count = typeof opts.count === 'number' && opts.count > 0 ? Math.floor(opts.count) : 4;
    var spacing = typeof opts.spacing === 'number' ? opts.spacing : 1.72;
    var rowGroup = new THREE.Group();
    rowGroup.name = opts.name || 'Workstation_Row';

    var units = [];
    var totalWidth = (count - 1) * spacing;
    var startX = -totalWidth / 2;

    for (var i = 0; i < count; i++) {
      var unitOpts = Object.assign({}, opts, {
        name: 'Workstation_Unit_' + (i + 1),
        position: { x: startX + i * spacing, y: 0, z: 0 }
      });
      var unit = createDualMonitorWorkstation(THREE, unitOpts);
      rowGroup.add(unit.group);
      units.push(unit);
    }

    function update(t) {
      var time = typeof t === 'number' ? t : 0;
      for (var i = 0; i < units.length; i++) {
        // Stagger animation slightly per station so screens & fans look organic
        units[i].update(time + i * 0.37);
      }
    }

    return {
      group: rowGroup,
      count: count,
      update: update
    };
  }

  return {
    createDualMonitorWorkstation: createDualMonitorWorkstation,
    createWorkstationRow: createWorkstationRow
  };
});
