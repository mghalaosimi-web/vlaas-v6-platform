/*
 * V10_06 Infrastructure Module — Part 03: Network, Power & CRAC Precision Cooling
 * Exports: createCoreSwitch, createFirewallAppliance, createUPSUnit, createCRACUnit, createInfraRoomSuite
 * UMD: window.V10_06_INFRA | CommonJS: module.exports
 * Materials: MeshStandardMaterial and MeshBasicMaterial only.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_06_INFRA = factory();
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var hasDOM = typeof document !== 'undefined' && typeof document.createElement === 'function';

  function makeCanvas(width, height) {
    if (!hasDOM) return null;
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function makeCanvasTexture(THREE, canvas, opts) {
    if (!canvas || !THREE || !THREE.CanvasTexture) return null;
    var tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding !== undefined) {
      tex.encoding = THREE.sRGBEncoding;
    }
    if (opts && opts.anisotropy) tex.anisotropy = opts.anisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var radius = Math.min(r, w / 2, h / 2);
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

  function countStats(group) {
    var meshes = 0;
    var triangles = 0;
    var materials = new Set();
    group.traverse(function (obj) {
      if (obj.isMesh && obj.geometry) {
        meshes += 1;
        var g = obj.geometry;
        if (g.index) {
          triangles += g.index.count / 3;
        } else if (g.attributes && g.attributes.position) {
          triangles += g.attributes.position.count / 3;
        }
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(function (m) { materials.add(m); });
          } else {
            materials.add(obj.material);
          }
        }
      }
    });
    return {
      meshes: meshes,
      triangles: Math.round(triangles),
      materials: materials.size
    };
  }

  function addRackEars(THREE, group, bodyW, bodyH, bodyD, earMat, screwMat) {
    var totalW = 0.4826; // Standard 19-inch rack mount width
    var earW = (totalW - bodyW) / 2;
    var earT = 0.004;
    var earGeo = new THREE.BoxGeometry(earW, bodyH, earT);
    var screwGeo = new THREE.CylinderGeometry(0.0028, 0.0028, 0.0045, 10);
    screwGeo.rotateX(Math.PI / 2);

    [-1, 1].forEach(function (side) {
      var ear = new THREE.Mesh(earGeo, earMat);
      ear.position.set(side * (bodyW / 2 + earW / 2), 0, bodyD / 2 - earT / 2);
      ear.castShadow = true;
      ear.receiveShadow = true;
      group.add(ear);

      // Mounting screws (top & bottom)
      var yOffsets = bodyH > 0.06 ? [-bodyH * 0.34, bodyH * 0.34] : [-bodyH * 0.28, bodyH * 0.28];
      yOffsets.forEach(function (sy) {
        var screw = new THREE.Mesh(screwGeo, screwMat);
        screw.position.set(side * (bodyW / 2 + earW * 0.52), sy, bodyD / 2 + 0.0012);
        group.add(screw);
      });
    });
  }

  // =========================================================================
  // 1. CORE SWITCH (2U 48-port SFP+/RJ45)
  // =========================================================================
  function drawCoreSwitchFaceplate(canvas) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.fillStyle = '#181d24';
    ctx.fillRect(0, 0, W, H);

    // Subtle brushed horizontal grain
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (var y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }

    // Top accent bar
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, W, 6);

    // Left brand & status silkscreen
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('NEXUS-CORE 9448', 18, 36);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '13px monospace';
    ctx.fillText('2U L3 48-PORT SFP+/RJ45', 18, 56);

    // Range header labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('Gi0/1–Gi0/48', 220, 26);
    ctx.fillText('Te1/1–Te1/4', 822, 26);

    // MGMT & CONSOLE block (left under brand)
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 18, 72, 174, 102, 6);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // MGMT port graphic
    ctx.fillStyle = '#020617';
    ctx.fillRect(34, 98, 44, 34);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(34, 98, 44, 34);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('MGMT', 40, 152);

    // CONSOLE port graphic
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(108, 98, 44, 34);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(108, 98, 44, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('CONSOLE', 100, 152);

    // 48 RJ45 ports (2 rows of 24, grouped in 6 blocks of 8 ports)
    var startX = 216;
    var portW = 20;
    var portH = 26;
    var gapX = 3;
    var blockGap = 8;

    for (var col = 0; col < 24; col++) {
      var blockOffset = Math.floor(col / 4) * blockGap;
      var px = startX + col * (portW + gapX) + blockOffset;

      // Top row: odd ports Gi0/1, Gi0/3 ... Gi0/47
      var oddNum = col * 2 + 1;
      ctx.fillStyle = '#020617';
      ctx.fillRect(px, 52, portW, portH);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, 52, portW, portH);
      // Gold pins
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px + 4, 56, 12, 4);

      // Odd port label
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(oddNum), px + portW / 2, 46);

      // Bottom row: even ports Gi0/2, Gi0/4 ... Gi0/48
      var evenNum = col * 2 + 2;
      ctx.fillStyle = '#020617';
      ctx.fillRect(px, 108, portW, portH);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(px, 108, portW, portH);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px + 4, 124, 12, 4);

      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(String(evenNum), px + portW / 2, 148);
    }
    ctx.textAlign = 'left';

    // 4 SFP+ 10G uplink cages (Te1/1 - Te1/4)
    var sfpX = 816;
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, sfpX - 8, 38, 198, 134, 6);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (var s = 0; s < 4; s++) {
      var sx = sfpX + s * 46;
      ctx.fillStyle = '#020617';
      ctx.fillRect(sx, 70, 38, 50);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, 70, 38, 50);
      // SFP bail latch indicator
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx + 6, 110, 26, 4);

      ctx.fillStyle = '#e0f2fe';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Te1/' + (s + 1), sx + 19, 138);
    }
    ctx.textAlign = 'left';

    // Bottom legend
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('PWR  SYS  STAT  FAN', 220, 174);
  }

  function createCoreSwitch(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'CoreSwitch_2U_48Port';

    var bodyW = 0.44;
    var bodyH = 0.0889; // 2U
    var bodyD = 0.42;

    var chassisMat = new THREE.MeshStandardMaterial({
      color: 0x1e242c,
      metalness: 0.65,
      roughness: 0.42
    });
    var earMat = new THREE.MeshStandardMaterial({
      color: 0x2b3440,
      metalness: 0.72,
      roughness: 0.38
    });
    var screwMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.88,
      roughness: 0.25
    });
    var bezelMat = new THREE.MeshStandardMaterial({
      color: 0x12171e,
      metalness: 0.4,
      roughness: 0.5
    });

    // Main chassis
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), chassisMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Side ventilation strips
    var ventMat = new THREE.MeshStandardMaterial({ color: 0x0b0e12, metalness: 0.2, roughness: 0.8 });
    [-1, 1].forEach(function (side) {
      var vent = new THREE.Mesh(new THREE.BoxGeometry(0.004, bodyH * 0.56, bodyD * 0.62), ventMat);
      vent.position.set(side * (bodyW / 2 + 0.001), 0, -0.02);
      group.add(vent);
    });

    // Rack ears
    addRackEars(THREE, group, bodyW, bodyH, bodyD, earMat, screwMat);

    // Faceplate canvas texture
    var faceCanvas = makeCanvas(1024, 192);
    drawCoreSwitchFaceplate(faceCanvas);
    var faceTex = makeCanvasTexture(THREE, faceCanvas, { anisotropy: 4 });
    var faceMat = new THREE.MeshStandardMaterial({
      color: faceTex ? 0xffffff : 0x181d24,
      map: faceTex || null,
      metalness: 0.25,
      roughness: 0.55
    });

    var facePlate = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - 0.008, bodyH - 0.006), faceMat);
    facePlate.position.set(0, 0, bodyD / 2 + 0.0015);
    group.add(facePlate);

    // Subtle 3D SFP+ cage collars on the right for physical depth
    var sfpCollarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.78, roughness: 0.3 });
    for (var sc = 0; sc < 4; sc++) {
      var sxNorm = (816 + sc * 46 + 19) / 1024;
      var collarX = (sxNorm - 0.5) * (bodyW - 0.008);
      var collar = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.008), sfpCollarMat);
      collar.position.set(collarX, -0.004, bodyD / 2 + 0.004);
      group.add(collar);
    }

    // Link / Activity LEDs updated in update(t)
    var leds = [];
    var ledGeo = new THREE.BoxGeometry(0.0032, 0.0024, 0.0025);

    // 48 port LEDs mapped to the exact faceplate coordinates
    var startX = 216;
    var portW = 20;
    var gapX = 3;
    var blockGap = 8;
    var planeW = bodyW - 0.008;
    var planeH = bodyH - 0.006;

    for (var col = 0; col < 24; col++) {
      var blockOffset = Math.floor(col / 4) * blockGap;
      var pxNorm = (startX + col * (portW + gapX) + blockOffset + portW / 2) / 1024;
      var lx = (pxNorm - 0.5) * planeW;

      [
        { pyNorm: 88 / 192, portIdx: col * 2 + 1 },
        { pyNorm: 98 / 192, portIdx: col * 2 + 2 }
      ].forEach(function (info) {
        var ly = (0.5 - info.pyNorm) * planeH;
        var active = (info.portIdx % 7 !== 0); // most ports linked
        var mat = new THREE.MeshBasicMaterial({ color: active ? 0x22c55e : 0x1e293b });
        var led = new THREE.Mesh(ledGeo, mat);
        led.position.set(lx, ly, bodyD / 2 + 0.0026);
        group.add(led);
        leds.push({
          mesh: led,
          mat: mat,
          kind: 'rj45',
          active: active,
          phase: info.portIdx * 1.37,
          speed: 2.5 + (info.portIdx % 5) * 0.9
        });
      });
    }

    // 4 SFP+ uplink LEDs
    for (var u = 0; u < 4; u++) {
      var uxNorm = (816 + u * 46 + 19) / 1024;
      var ux = (uxNorm - 0.5) * planeW;
      var uMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      var uLed = new THREE.Mesh(new THREE.BoxGeometry(0.0042, 0.0028, 0.0025), uMat);
      uLed.position.set(ux, 0.015, bodyD / 2 + 0.0028);
      group.add(uLed);
      leds.push({
        mesh: uLed,
        mat: uMat,
        kind: 'sfp',
        active: true,
        phase: u * 2.1,
        speed: 4.0 + u * 0.7
      });
    }

    // System LEDs (PWR, SYS, STAT, FAN)
    var sysSpecs = [
      { x: -0.12, base: 0x22c55e },
      { x: -0.105, base: 0x22c55e },
      { x: -0.09, base: 0x38bdf8 },
      { x: -0.075, base: 0x22c55e }
    ];
    sysSpecs.forEach(function (spec, idx) {
      var sMat = new THREE.MeshBasicMaterial({ color: spec.base });
      var sLed = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.003, 0.0028), sMat);
      sLed.position.set(spec.x, -bodyH * 0.36, bodyD / 2 + 0.0025);
      group.add(sLed);
      leds.push({
        mesh: sLed,
        mat: sMat,
        kind: 'sys',
        base: spec.base,
        phase: idx * 0.8,
        speed: idx === 2 ? 3.5 : 0.8
      });
    });

    // Rear dual power supply modules
    var psuGeo = new THREE.BoxGeometry(0.09, bodyH * 0.72, 0.018);
    [-0.14, 0.14].forEach(function (px) {
      var psu = new THREE.Mesh(psuGeo, bezelMat);
      psu.position.set(px, 0, -bodyD / 2 - 0.008);
      group.add(psu);
    });

    function update(t) {
      var time = typeof t === 'number' ? t : 0;
      for (var i = 0; i < leds.length; i++) {
        var l = leds[i];
        if (l.kind === 'rj45') {
          if (!l.active) {
            l.mat.color.setHex(0x1f2937);
          } else {
            var pulse = Math.sin(time * l.speed + l.phase);
            if (pulse > 0.65) {
              l.mat.color.setHex(0x86efac); // bright tx/rx burst
            } else if (pulse > -0.55) {
              l.mat.color.setHex(0x22c55e); // steady link
            } else {
              l.mat.color.setHex(0x15803d); // dim tick
            }
          }
        } else if (l.kind === 'sfp') {
          var sPulse = Math.sin(time * l.speed + l.phase);
          l.mat.color.setHex(sPulse > 0.25 ? 0x38bdf8 : 0x0284c7);
        } else if (l.kind === 'sys') {
          if (l.base === 0x38bdf8) {
            l.mat.color.setHex(Math.sin(time * l.speed) > 0 ? 0x38bdf8 : 0x0369a1);
          } else {
            l.mat.color.setHex(l.base);
          }
        }
      }
    }

    var baseStats = countStats(group);
    return {
      group: group,
      update: update,
      stats: {
        name: 'CoreSwitch',
        rackUnits: 2,
        ports: 48,
        uplinks: 4,
        dimensions: { width: 0.4826, height: bodyH, depth: bodyD },
        meshes: baseStats.meshes,
        triangles: baseStats.triangles,
        materials: baseStats.materials
      }
    };
  }

  // =========================================================================
  // 2. FIREWALL APPLIANCE (1U Next-Gen)
  // =========================================================================
  function drawFirewallFaceplate(canvas) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.fillStyle = '#1b191d';
    ctx.fillRect(0, 0, W, H);

    // Security-crimson top stripe & gold lower accent
    ctx.fillStyle = '#a81c2b';
    ctx.fillRect(0, 0, W, 12);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(0, 12, W, 4);
    ctx.fillStyle = '#a81c2b';
    ctx.fillRect(0, H - 6, W, 6);

    // Branding
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('AEGIS NGFW-5000', 18, 46);
    ctx.fillStyle = '#d4af37';
    ctx.font = '12px monospace';
    ctx.fillText('NEXT-GEN SECURITY APPLIANCE', 18, 66);

    // Port definitions: WAN, LAN, DMZ, HA-SYNC, MGMT
    var ports = [
      { label: 'WAN', color: '#ef4444', x: 350 },
      { label: 'LAN', color: '#22c55e', x: 438 },
      { label: 'DMZ', color: '#f59e0b', x: 526 },
      { label: 'HA-SYNC', color: '#38bdf8', x: 614 },
      { label: 'MGMT', color: '#d4af37', x: 702 }
    ];

    ports.forEach(function (p) {
      ctx.fillStyle = '#09090b';
      drawRoundedRect(ctx, p.x, 34, 60, 44, 4);
      ctx.fill();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner RJ45 slot
      ctx.fillStyle = '#18181b';
      ctx.fillRect(p.x + 12, 42, 36, 26);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(p.x + 18, 46, 24, 5);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x + 30, 96);
    });
    ctx.textAlign = 'left';

    // Space reserved on right for live LCD screen (x: 785..1005)
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(784, 24, 218, 76);

    // Status LED labels left side
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('PWR   HA   SEC   ALM', 18, 96);
  }

  function updateFirewallLCD(canvas, t) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.fillStyle = '#071923';
    ctx.fillRect(0, 0, W, H);

    // Subtle scanline frame
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    var gbps = (14.2 + Math.sin(t * 1.1) * 1.4).toFixed(1);
    var blocked = 1284 + Math.floor(t * 0.4) % 50;
    var blink = Math.sin(t * 4.0) > 0 ? '●' : '○';

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('NGFW ACTIVE ' + blink, 12, 24);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('THR: ' + gbps + ' Gbps', 12, 48);

    ctx.fillStyle = '#fb7185';
    ctx.font = '13px monospace';
    ctx.fillText('BLK: ' + blocked + '  HA: OK', 12, 70);

    // Tiny activity bar
    var barW = W - 24;
    var fillRatio = 0.42 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.7));
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(12, 80, barW, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, 80, barW * fillRatio, 8);
  }

  function createFirewallAppliance(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'FirewallAppliance_1U_NGFW';

    var bodyW = 0.44;
    var bodyH = 0.04445; // 1U
    var bodyD = 0.38;

    var chassisMat = new THREE.MeshStandardMaterial({
      color: 0x201d22,
      metalness: 0.62,
      roughness: 0.4
    });
    var crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xa81c2b,
      metalness: 0.45,
      roughness: 0.38
    });
    var goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.8,
      roughness: 0.28
    });
    var earMat = new THREE.MeshStandardMaterial({
      color: 0x2d2930,
      metalness: 0.72,
      roughness: 0.35
    });
    var screwMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.22
    });

    // Main 1U chassis
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), chassisMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    // Physical security-crimson & gold accent trim strip across front top edge
    var crimsonStrip = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.002, 0.0045, 0.005), crimsonMat);
    crimsonStrip.position.set(0, bodyH / 2 - 0.0022, bodyD / 2 + 0.0012);
    group.add(crimsonStrip);

    var goldStrip = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.002, 0.0022, 0.0052), goldMat);
    goldStrip.position.set(0, bodyH / 2 - 0.0052, bodyD / 2 + 0.0013);
    group.add(goldStrip);

    // Rack ears
    addRackEars(THREE, group, bodyW, bodyH, bodyD, earMat, screwMat);

    // Faceplate canvas texture
    var faceCanvas = makeCanvas(1024, 112);
    drawFirewallFaceplate(faceCanvas);
    var faceTex = makeCanvasTexture(THREE, faceCanvas, { anisotropy: 4 });
    var faceMat = new THREE.MeshStandardMaterial({
      color: faceTex ? 0xffffff : 0x1b191d,
      map: faceTex || null,
      metalness: 0.25,
      roughness: 0.55
    });
    var facePlate = new THREE.Mesh(new THREE.PlaneGeometry(bodyW - 0.006, bodyH - 0.002), faceMat);
    facePlate.position.set(0, 0, bodyD / 2 + 0.0016);
    group.add(facePlate);

    // Live LCD screen canvas
    var lcdCanvas = makeCanvas(256, 96);
    updateFirewallLCD(lcdCanvas, 0);
    var lcdTex = makeCanvasTexture(THREE, lcdCanvas);
    var lcdMat = new THREE.MeshBasicMaterial({
      color: lcdTex ? 0xffffff : 0x0ea5e9,
      map: lcdTex || null
    });
    var lcdW = (218 / 1024) * (bodyW - 0.006);
    var lcdH = (76 / 112) * (bodyH - 0.002);
    var lcdX = ((784 + 109) / 1024 - 0.5) * (bodyW - 0.006);
    var lcdY = (0.5 - (24 + 38) / 112) * (bodyH - 0.002);
    var lcdMesh = new THREE.Mesh(new THREE.PlaneGeometry(lcdW, lcdH), lcdMat);
    lcdMesh.position.set(lcdX, lcdY, bodyD / 2 + 0.0024);
    group.add(lcdMesh);

    // Status LEDs (PWR, HA, SEC, ALM + 5 port activity LEDs)
    var leds = [];
    var ledGeo = new THREE.BoxGeometry(0.004, 0.0028, 0.0025);
    var statusColors = [0x22c55e, 0x38bdf8, 0xd4af37, 0xef4444];
    statusColors.forEach(function (colHex, i) {
      var m = new THREE.MeshBasicMaterial({ color: colHex });
      var mesh = new THREE.Mesh(ledGeo, m);
      mesh.position.set(-0.205 + i * 0.017, -0.011, bodyD / 2 + 0.0025);
      group.add(mesh);
      leds.push({ mat: m, base: colHex, kind: i === 3 ? 'alarm' : (i === 1 ? 'pulse' : 'solid'), phase: i * 1.1 });
    });

    var portXs = [350, 438, 526, 614, 702];
    portXs.forEach(function (px, idx) {
      var normX = (px + 30) / 1024;
      var lx = (normX - 0.5) * (bodyW - 0.006);
      var m = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.0024, 0.0025), m);
      mesh.position.set(lx, 0.009, bodyD / 2 + 0.0026);
      group.add(mesh);
      leds.push({ mat: m, base: idx === 0 ? 0xf59e0b : 0x22c55e, kind: 'traffic', phase: idx * 1.7 });
    });

    var lastLcdUpdate = -1;
    function update(t) {
      var time = typeof t === 'number' ? t : 0;
      if (lcdCanvas && lcdTex && Math.abs(time - lastLcdUpdate) > 0.25) {
        updateFirewallLCD(lcdCanvas, time);
        lcdTex.needsUpdate = true;
        lastLcdUpdate = time;
      }
      for (var i = 0; i < leds.length; i++) {
        var l = leds[i];
        if (l.kind === 'alarm') {
          l.mat.color.setHex(0x3b1218); // healthy / off
        } else if (l.kind === 'pulse') {
          l.mat.color.setHex(Math.sin(time * 2.5 + l.phase) > 0 ? l.base : 0x0c4a6e);
        } else if (l.kind === 'traffic') {
          var v = Math.sin(time * 6.0 + l.phase);
          l.mat.color.setHex(v > 0.2 ? l.base : 0x1e293b);
        }
      }
    }

    var baseStats = countStats(group);
    return {
      group: group,
      update: update,
      stats: {
        name: 'FirewallAppliance',
        rackUnits: 1,
        ports: ['WAN', 'LAN', 'DMZ', 'HA-SYNC', 'MGMT'],
        dimensions: { width: 0.4826, height: bodyH, depth: bodyD },
        meshes: baseStats.meshes,
        triangles: baseStats.triangles,
        materials: baseStats.materials
      }
    };
  }

  // =========================================================================
  // 3. UPS UNIT (Tower/Rack Online Double-Conversion)
  // =========================================================================
  function updateUPSLCD(canvas, t) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.fillStyle = '#071426';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // Header
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('ONLINE DOUBLE-CONV', 22, 38);
    var dot = Math.sin(t * 3.0) > 0 ? '#22c55e' : '#166534';
    ctx.fillStyle = dot;
    ctx.beginPath();
    ctx.arc(W - 32, 30, 8, 0, Math.PI * 2);
    ctx.fill();

    // Primary telemetry lines
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px monospace';
    ctx.fillText('LOAD 62%', 22, 96);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('BATT 100%', 22, 144);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 32px monospace';
    ctx.fillText('220V / 50Hz', 22, 190);

    // Animated power bar at bottom
    var barX = 22;
    var barY = 208;
    var barW = W - 44;
    var barH = 26;
    ctx.fillStyle = '#0f2942';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#1e40af';
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barW, barH);

    var segments = 20;
    var loadRatio = 0.62 + Math.sin(t * 1.4) * 0.03;
    var lit = Math.round(loadRatio * segments);
    var segW = (barW - 8) / segments;
    for (var s = 0; s < segments; s++) {
      var sx = barX + 4 + s * segW;
      if (s < lit) {
        var shimmer = ((Math.floor(t * 6) % lit) === s);
        ctx.fillStyle = shimmer ? '#a7f3d0' : (s > 15 ? '#f59e0b' : '#22c55e');
      } else {
        ctx.fillStyle = '#1e293b';
      }
      ctx.fillRect(sx + 1, barY + 4, segW - 3, barH - 8);
    }
  }

  function createUPSUnit(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'UPSUnit_OnlineDoubleConversion';

    var bodyW = 0.44;
    var bodyH = 0.85;
    var bodyD = 0.62;
    var footH = 0.03;

    var chassisMat = new THREE.MeshStandardMaterial({
      color: 0x1a1f26,
      metalness: 0.58,
      roughness: 0.44
    });
    var bezelMat = new THREE.MeshStandardMaterial({
      color: 0x101419,
      metalness: 0.35,
      roughness: 0.5
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.6,
      roughness: 0.3
    });
    var ventMat = new THREE.MeshStandardMaterial({
      color: 0x070a0d,
      metalness: 0.2,
      roughness: 0.85
    });
    var footMat = new THREE.MeshStandardMaterial({
      color: 0x262c34,
      metalness: 0.4,
      roughness: 0.7
    });

    // Leveling feet
    var footGeo = new THREE.CylinderGeometry(0.025, 0.028, footH, 12);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pair) {
      var foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(pair[0] * (bodyW * 0.38), footH / 2, pair[1] * (bodyD * 0.38));
      foot.castShadow = true;
      foot.receiveShadow = true;
      group.add(foot);
    });

    // Main cabinet body
    var body = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), chassisMat);
    body.position.set(0, footH + bodyH / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Front bezel frame
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.014, bodyH - 0.018, 0.028), bezelMat);
    bezel.position.set(0, footH + bodyH / 2, bodyD / 2 + 0.01);
    bezel.castShadow = true;
    bezel.receiveShadow = true;
    group.add(bezel);

    // Subtle vertical side trim stripes
    [-1, 1].forEach(function (side) {
      var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.006, bodyH - 0.08, 0.006), trimMat);
      stripe.position.set(side * (bodyW / 2 - 0.022), footH + bodyH / 2, bodyD / 2 + 0.023);
      group.add(stripe);
    });

    // Recessed lower & upper vent banks
    var louverGeo = new THREE.BoxGeometry(bodyW - 0.09, 0.012, 0.014);
    for (var v = 0; v < 12; v++) {
      var ly = footH + 0.09 + v * 0.026;
      var slat = new THREE.Mesh(louverGeo, ventMat);
      slat.position.set(0, ly, bodyD / 2 + 0.022);
      slat.rotation.x = 0.25;
      group.add(slat);
    }
    for (var tv = 0; tv < 4; tv++) {
      var ty = footH + bodyH - 0.06 - tv * 0.024;
      var tSlat = new THREE.Mesh(louverGeo, ventMat);
      tSlat.position.set(0, ty, bodyD / 2 + 0.022);
      tSlat.rotation.x = 0.25;
      group.add(tSlat);
    }

    // Live LCD Telemetry Panel
    var lcdCanvas = makeCanvas(512, 256);
    updateUPSLCD(lcdCanvas, 0);
    var lcdTex = makeCanvasTexture(THREE, lcdCanvas);
    var lcdMat = new THREE.MeshBasicMaterial({
      color: lcdTex ? 0xffffff : 0x0ea5e9,
      map: lcdTex || null
    });

    var lcdBacking = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.16, 0.012), new THREE.MeshStandardMaterial({
      color: 0x090d12,
      metalness: 0.4,
      roughness: 0.4
    }));
    lcdBacking.position.set(0, footH + bodyH * 0.67, bodyD / 2 + 0.021);
    group.add(lcdBacking);

    var lcdScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.268, 0.134), lcdMat);
    lcdScreen.position.set(0, footH + bodyH * 0.67, bodyD / 2 + 0.0285);
    group.add(lcdScreen);

    // Status LEDs (ONLINE, BATT, BYPASS, FAULT)
    var ledColors = [0x22c55e, 0xf59e0b, 0x38bdf8, 0x3b1218];
    var ledMats = [];
    ledColors.forEach(function (c, i) {
      var m = new THREE.MeshBasicMaterial({ color: c });
      var dot = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 12), m);
      dot.rotation.x = Math.PI / 2;
      dot.position.set(-0.09 + i * 0.06, footH + bodyH * 0.54, bodyD / 2 + 0.026);
      group.add(dot);
      ledMats.push({ mat: m, base: c, idx: i });
    });

    // Tactile navigation buttons
    var btnMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.45 });
    for (var b = 0; b < 4; b++) {
      var btn = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.014, 0.006), btnMat);
      btn.position.set(-0.075 + b * 0.05, footH + bodyH * 0.495, bodyD / 2 + 0.025);
      group.add(btn);
    }

    var lastUpdate = -1;
    function update(t) {
      var time = typeof t === 'number' ? t : 0;
      if (lcdCanvas && lcdTex && Math.abs(time - lastUpdate) > 0.2) {
        updateUPSLCD(lcdCanvas, time);
        lcdTex.needsUpdate = true;
        lastUpdate = time;
      }
      // Subtle heartbeat on ONLINE LED
      if (ledMats[0]) {
        ledMats[0].mat.color.setHex(Math.sin(time * 2.2) > -0.2 ? 0x22c55e : 0x15803d);
      }
    }

    var baseStats = countStats(group);
    return {
      group: group,
      update: update,
      stats: {
        name: 'UPSUnit',
        topology: 'Online Double-Conversion',
        rating: '220V / 50Hz',
        loadPercent: 62,
        batteryPercent: 100,
        dimensions: { width: bodyW, height: bodyH + footH, depth: bodyD },
        meshes: baseStats.meshes,
        triangles: baseStats.triangles,
        materials: baseStats.materials
      }
    };
  }

  // =========================================================================
  // 4. CRAC PRECISION COOLING UNIT (0.9m W × 2.1m H × 0.8m D)
  // =========================================================================
  function updateCRACThermostat(canvas, t) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;

    ctx.fillStyle = '#061822';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CRAC PRECISION COOLING', 20, 34);

    // Exact required thermostat reading
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('18.5°C / 45% RH', 20, 86);

    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 18px monospace';
    var fanRpm = 1440 + Math.round(Math.sin(t * 2.0) * 12);
    ctx.fillText('FAN: ' + fanRpm + ' RPM   MODE: AUTO', 20, 116);
  }

  function createTurbineFan(THREE, radius, bladeMat, hubMat) {
    var fanGroup = new THREE.Group();
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.04, 16), hubMat);
    hub.rotation.x = Math.PI / 2;
    fanGroup.add(hub);

    var bladeCount = 7;
    var bladeGeo = new THREE.BoxGeometry(radius * 0.72, radius * 0.16, 0.012);
    for (var i = 0; i < bladeCount; i++) {
      var angle = (i / bladeCount) * Math.PI * 2;
      var bladeHolder = new THREE.Group();
      bladeHolder.rotation.z = angle;

      var blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(radius * 0.52, 0, 0);
      blade.rotation.x = 0.42; // pitch angle
      bladeHolder.add(blade);
      fanGroup.add(bladeHolder);
    }

    // Outer shroud ring
    var ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.03, 0.014, 10, 28), hubMat);
    fanGroup.add(ring);
    return fanGroup;
  }

  function createCRACUnit(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'CRACUnit_PrecisionCooling';

    // Exact required dimensions: 0.9m W × 2.1m H × 0.8m D
    var W = 0.9;
    var H = 2.1;
    var D = 0.8;

    var cabinetMat = new THREE.MeshStandardMaterial({
      color: 0xd0d7de,
      metalness: 0.35,
      roughness: 0.48
    });
    var frameMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.6,
      roughness: 0.42
    });
    var darkInteriorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1218,
      metalness: 0.2,
      roughness: 0.9
    });
    var louverMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.65,
      roughness: 0.38
    });
    var bladeMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.55,
      roughness: 0.35
    });
    var hubMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.35
    });

    // Main tall industrial cabinet
    var cabinet = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), cabinetMat);
    cabinet.position.set(0, H / 2, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    group.add(cabinet);

    // Base plinth
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.01, 0.08, D + 0.01), frameMat);
    plinth.position.set(0, 0.04, 0);
    group.add(plinth);

    // Front recessed plenum chamber (dark backing behind louvers & turbine fans)
    var upperRecess = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.76, 0.04), darkInteriorMat);
    upperRecess.position.set(0, 1.56, D / 2 - 0.015);
    group.add(upperRecess);

    var lowerRecess = new THREE.Mesh(new THREE.BoxGeometry(W - 0.14, 0.52, 0.04), darkInteriorMat);
    lowerRecess.position.set(0, 0.42, D / 2 - 0.015);
    group.add(lowerRecess);

    // 2 Internal spinning turbine fans visible in the upper supply opening
    var fan1 = createTurbineFan(THREE, 0.165, bladeMat, hubMat);
    fan1.position.set(-0.20, 1.56, D / 2 - 0.002);
    group.add(fan1);

    var fan2 = createTurbineFan(THREE, 0.165, bladeMat, hubMat);
    fan2.position.set(0.20, 1.56, D / 2 - 0.002);
    group.add(fan2);

    // Louvered supply grille (upper — spaced so the 2 spinning fans remain clearly visible)
    var upperSlatGeo = new THREE.BoxGeometry(W - 0.12, 0.01, 0.022);
    for (var us = 0; us < 9; us++) {
      var uSlat = new THREE.Mesh(upperSlatGeo, louverMat);
      uSlat.position.set(0, 1.24 + us * 0.08, D / 2 + 0.014);
      uSlat.rotation.x = -0.32;
      group.add(uSlat);
    }

    // Louvered condenser/return grille (lower)
    var lowerSlatGeo = new THREE.BoxGeometry(W - 0.12, 0.011, 0.022);
    for (var ls = 0; ls < 12; ls++) {
      var lSlat = new THREE.Mesh(lowerSlatGeo, louverMat);
      lSlat.position.set(0, 0.20 + ls * 0.04, D / 2 + 0.014);
      lSlat.rotation.x = 0.35;
      group.add(lSlat);
    }

    // Side cabinet accent strips & door handle
    var handle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.14, 0.028), frameMat);
    handle.position.set(W / 2 - 0.055, 0.98, D / 2 + 0.015);
    group.add(handle);

    // Digital thermostat display (18.5°C / 45% RH)
    var tCanvas = makeCanvas(420, 140);
    updateCRACThermostat(tCanvas, 0);
    var tTex = makeCanvasTexture(THREE, tCanvas);
    var tMat = new THREE.MeshBasicMaterial({
      color: tTex ? 0xffffff : 0x0ea5e9,
      map: tTex || null
    });

    var bezel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.15, 0.02), frameMat);
    bezel.position.set(-0.08, 0.98, D / 2 + 0.008);
    group.add(bezel);

    var display = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.13), tMat);
    display.position.set(-0.08, 0.98, D / 2 + 0.0195);
    group.add(display);

    // Condensate warning LED (amber/orange pulsing) + Power/Cooling LEDs
    var condensateMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    var condensateLed = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 16), condensateMat);
    condensateLed.rotation.x = Math.PI / 2;
    condensateLed.position.set(0.21, 1.005, D / 2 + 0.012);
    group.add(condensateLed);

    var runLedMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    var runLed = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.01, 16), runLedMat);
    runLed.rotation.x = Math.PI / 2;
    runLed.position.set(0.21, 0.955, D / 2 + 0.012);
    group.add(runLed);

    // Top airflow exhaust collar
    var exhaustCollar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.04, D * 0.56), frameMat);
    exhaustCollar.position.set(0, H + 0.02, 0);
    group.add(exhaustCollar);

    var lastDispUpdate = -1;
    function update(t) {
      var time = typeof t === 'number' ? t : 0;
      fan1.rotation.z = time * 8.5;
      fan2.rotation.z = -time * 8.5;

      // Condensate warning LED pulse
      var warn = Math.sin(time * 4.2);
      condensateMat.color.setHex(warn > 0 ? 0xf59e0b : 0x78350f);

      if (tCanvas && tTex && Math.abs(time - lastDispUpdate) > 0.5) {
        updateCRACThermostat(tCanvas, time);
        tTex.needsUpdate = true;
        lastDispUpdate = time;
      }
    }

    var baseStats = countStats(group);
    return {
      group: group,
      update: update,
      stats: {
        name: 'CRACUnit',
        temperatureC: 18.5,
        humidityRH: 45,
        fans: 2,
        dimensions: { width: W, height: H, depth: D },
        meshes: baseStats.meshes,
        triangles: baseStats.triangles,
        materials: baseStats.materials
      }
    };
  }

  // =========================================================================
  // 5. INFRA ROOM SUITE (Core Switch + Firewall + UPS + CRAC)
  // =========================================================================
  function createInfraRoomSuite(THREE, opts) {
    opts = opts || {};
    var group = new THREE.Group();
    group.name = 'V10_06_InfraRoomSuite';

    var frameMat = new THREE.MeshStandardMaterial({
      color: 0x242a33,
      metalness: 0.7,
      roughness: 0.42
    });
    var floorMat = new THREE.MeshStandardMaterial({
      color: 0x1e242b,
      metalness: 0.25,
      roughness: 0.65
    });

    // Subtle raised-floor cluster pad
    var pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 1.35), floorMat);
    pad.position.set(0, -0.01, 0);
    pad.receiveShadow = true;
    group.add(pad);

    // Lightweight open-frame 19" equipment rack on the left for Switch + Firewall
    var rackX = -0.82;
    var rackH = 1.65;
    var rackW = 0.56;
    var rackD = 0.52;
    var postGeo = new THREE.BoxGeometry(0.032, rackH, 0.032);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (pair) {
      var post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(rackX + pair[0] * (rackW / 2 - 0.016), rackH / 2, pair[1] * (rackD / 2 - 0.016));
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    });
    // Top & bottom crossbars
    var barXGeo = new THREE.BoxGeometry(rackW, 0.03, 0.03);
    [0.015, rackH - 0.015].forEach(function (y) {
      [-1, 1].forEach(function (zSide) {
        var bx = new THREE.Mesh(barXGeo, frameMat);
        bx.position.set(rackX, y, zSide * (rackD / 2 - 0.016));
        group.add(bx);
      });
    });

    // Instantiate all 4 core units
    var coreSwitch = createCoreSwitch(THREE, opts);
    coreSwitch.group.position.set(rackX, 1.24, 0.02);
    group.add(coreSwitch.group);

    var firewall = createFirewallAppliance(THREE, opts);
    firewall.group.position.set(rackX, 1.12, 0.04);
    group.add(firewall.group);

    var ups = createUPSUnit(THREE, opts);
    ups.group.position.set(-0.18, 0, 0.0);
    group.add(ups.group);

    var crac = createCRACUnit(THREE, opts);
    crac.group.position.set(0.68, 0, -0.02);
    group.add(crac.group);

    // Subtle floor power conduit connecting UPS toward the network rack
    var conduitMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.55 });
    var conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.64, 10), conduitMat);
    conduit.rotation.z = Math.PI / 2;
    conduit.position.set(-0.5, 0.012, -0.26);
    group.add(conduit);

    function update(t) {
      coreSwitch.update(t);
      firewall.update(t);
      ups.update(t);
      crac.update(t);
    }

    var totalStats = countStats(group);
    return {
      group: group,
      update: update,
      stats: {
        suite: 'V10_06_InfraRoomSuite',
        units: 4,
        meshes: totalStats.meshes,
        triangles: totalStats.triangles,
        materials: totalStats.materials,
        components: {
          coreSwitch: coreSwitch.stats,
          firewall: firewall.stats,
          ups: ups.stats,
          crac: crac.stats
        }
      }
    };
  }

  return {
    createCoreSwitch: createCoreSwitch,
    createFirewallAppliance: createFirewallAppliance,
    createUPSUnit: createUPSUnit,
    createCRACUnit: createCRACUnit,
    createInfraRoomSuite: createInfraRoomSuite
  };
});
