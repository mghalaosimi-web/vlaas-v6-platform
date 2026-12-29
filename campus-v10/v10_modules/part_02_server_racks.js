(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.V10_06_RACKS = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  var U_HEIGHT = 0.04445; // Standard 1U = 1.75 in = 0.04445 m
  var TOTAL_U = 42;
  var RACK_WIDTH = 0.65;
  var RACK_HEIGHT = 2.05;
  var RACK_DEPTH = 1.05;
  var FOOT_HEIGHT = 0.045;
  var FRAME_BOTTOM_Y = FOOT_HEIGHT;
  var FRAME_HEIGHT = RACK_HEIGHT - FOOT_HEIGHT; // 2.005 m
  var USABLE_HEIGHT = TOTAL_U * U_HEIGHT; // 1.8669 m
  var RAIL_BASE_Y = FRAME_BOTTOM_Y + 0.068; // Bottom of U1
  var INNER_WIDTH = 0.4826; // Standard 19-inch rack opening
  var POST_SIZE = 0.042;
  var MAX_BLADE_SLIDE = 0.58; // Meters a server slides forward on rails

  function createRng(seed) {
    var s = (typeof seed === 'number' && isFinite(seed)) ? Math.floor(seed) >>> 0 : 4206;
    if (s === 0) s = 4206;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function clamp01(v) {
    if (typeof v !== 'number' || !isFinite(v)) return 0;
    return Math.max(0, Math.min(1, v));
  }

  function makeRailNumberTexture(THREE) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 1024;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#181c24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle mounting hole strip along inner edge
    for (var u = 1; u <= TOTAL_U; u++) {
      var rowTop = canvas.height - (u / TOTAL_U) * canvas.height;
      var rowH = canvas.height / TOTAL_U;

      // Divider tick
      ctx.fillStyle = (u % 5 === 0) ? '#6e7f98' : '#353e4e';
      ctx.fillRect(0, Math.floor(rowTop), canvas.width, (u % 5 === 0) ? 2 : 1);

      // 3 square cage-nut holes per U
      ctx.fillStyle = '#090b0f';
      for (var h = 0; h < 3; h++) {
        var hy = rowTop + (h + 0.5) * (rowH / 3) - 2;
        ctx.fillRect(8, hy, 7, 4);
      }

      // U number label
      ctx.fillStyle = (u % 2 === 0) ? '#d6e2f0' : '#94a3b8';
      ctx.font = (u % 5 === 0) ? 'bold 14px monospace' : '11px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(u), canvas.width - 7, rowTop + rowH * 0.52);
    }

    var tex = new THREE.CanvasTexture(canvas);
    if (tex.colorSpace !== undefined && THREE.SRGBColorSpace !== undefined) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makePerforatedMeshTexture(THREE) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Solid dark steel backing with transparent perforations
    ctx.fillStyle = 'rgba(20, 25, 34, 0.92)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.globalCompositeOperation = 'destination-out';
    var stepX = 12;
    var stepY = 10;
    for (var y = 5; y < canvas.height; y += stepY) {
      var offset = ((Math.floor(y / stepY) % 2) === 0) ? 0 : stepX * 0.5;
      for (var x = 4; x < canvas.width + stepX; x += stepX) {
        ctx.beginPath();
        ctx.arc(x + offset, y, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // Horizontal structural stiffener bands
    ctx.fillStyle = 'rgba(26, 32, 42, 0.96)';
    ctx.fillRect(0, 124, canvas.width, 8);
    ctx.fillRect(0, 252, canvas.width, 8);
    ctx.fillRect(0, 380, canvas.width, 8);

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 2.0);
    if (tex.colorSpace !== undefined && THREE.SRGBColorSpace !== undefined) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makeBrushedMetalTexture(THREE) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#242934';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    var rng = createRng(9911);
    for (var y = 0; y < canvas.height; y++) {
      var shade = 30 + Math.floor(rng() * 18);
      ctx.fillStyle = 'rgb(' + shade + ',' + (shade + 3) + ',' + (shade + 9) + ')';
      ctx.fillRect(0, y, canvas.width, 1);
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (tex.colorSpace !== undefined && THREE.SRGBColorSpace !== undefined) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makePduReadoutTexture(THREE, labelText) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#041219';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
    ctx.fillStyle = '#2dd4bf';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText || '14.2A', canvas.width / 2, canvas.height * 0.44);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '11px monospace';
    ctx.fillText('240V OK', canvas.width / 2, canvas.height * 0.78);

    var tex = new THREE.CanvasTexture(canvas);
    if (tex.colorSpace !== undefined && THREE.SRGBColorSpace !== undefined) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function createSharedMaterials(THREE) {
    var railTex = makeRailNumberTexture(THREE);
    var perfTex = makePerforatedMeshTexture(THREE);
    var brushedTex = makeBrushedMetalTexture(THREE);

    var perfParams = {
      color: 0x1e2430,
      metalness: 0.78,
      roughness: 0.42,
      transparent: true,
      opacity: perfTex ? 0.98 : 0.42,
      side: THREE.DoubleSide
    };
    if (perfTex) {
      perfParams.map = perfTex;
      perfParams.alphaTest = 0.25;
    }

    return {
      frameDark: new THREE.MeshStandardMaterial({ color: 0x151922, metalness: 0.78, roughness: 0.46 }),
      frameAccent: new THREE.MeshStandardMaterial({ color: 0x202736, metalness: 0.82, roughness: 0.36 }),
      sidePanel: new THREE.MeshStandardMaterial({ color: 0x181d27, metalness: 0.72, roughness: 0.50 }),
      steelRaw: new THREE.MeshStandardMaterial({ color: 0x6c7789, metalness: 0.88, roughness: 0.28 }),
      rubberFoot: new THREE.MeshStandardMaterial({ color: 0x0c0e12, metalness: 0.1, roughness: 0.92 }),
      cutoutDark: new THREE.MeshStandardMaterial({ color: 0x07090d, metalness: 0.2, roughness: 0.95 }),
      railMarker: new THREE.MeshStandardMaterial({
        color: railTex ? 0xffffff : 0x384152,
        map: railTex || null,
        metalness: 0.45,
        roughness: 0.6
      }),
      doorMesh: new THREE.MeshStandardMaterial(perfParams),
      bladeChassis: new THREE.MeshStandardMaterial({ color: 0x1b2029, metalness: 0.76, roughness: 0.42 }),
      bezelBrushed: new THREE.MeshStandardMaterial({
        color: brushedTex ? 0xd8dee9 : 0x222834,
        map: brushedTex || null,
        metalness: 0.82,
        roughness: 0.34
      }),
      caddyBody: new THREE.MeshStandardMaterial({ color: 0x141820, metalness: 0.55, roughness: 0.55 }),
      caddyLatch: new THREE.MeshStandardMaterial({ color: 0x4b5563, metalness: 0.85, roughness: 0.3 }),
      caddyAccentBlue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.3, roughness: 0.5 }),
      caddyAccentAmber: new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.3, roughness: 0.45 }),
      fanShroud: new THREE.MeshStandardMaterial({ color: 0x101319, metalness: 0.4, roughness: 0.7 }),
      fanBlade: new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.5, roughness: 0.45 }),
      pduBody: new THREE.MeshStandardMaterial({ color: 0x11151d, metalness: 0.65, roughness: 0.48 }),
      outletDark: new THREE.MeshStandardMaterial({ color: 0x05070a, metalness: 0.1, roughness: 0.95 }),
      breakerRed: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
      handleLock: new THREE.MeshStandardMaterial({ color: 0x2a3140, metalness: 0.85, roughness: 0.32 }),
      keyCylinder: new THREE.MeshStandardMaterial({ color: 0x9aa5b4, metalness: 0.95, roughness: 0.22 })
    };
  }

  function createCoolingFan(THREE, radius, depth, mats, rng) {
    var fanGroup = new THREE.Group();
    fanGroup.name = 'CoolingFan';

    // Outer frame housing
    var shroud = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 2.15, radius * 2.15, depth),
      mats.fanShroud
    );
    shroud.castShadow = false;
    fanGroup.add(shroud);

    // Rotor group (spins around Z axis)
    var rotor = new THREE.Group();
    rotor.name = 'FanRotor';
    rotor.position.z = depth * 0.15;
    fanGroup.add(rotor);

    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, depth * 0.72, 10),
      mats.steelRaw
    );
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    var bladeCount = 7;
    var bladeGeo = new THREE.BoxGeometry(radius * 0.62, radius * 0.22, depth * 0.2);
    for (var i = 0; i < bladeCount; i++) {
      var angle = (i / bladeCount) * Math.PI * 2;
      var bladeHolder = new THREE.Group();
      bladeHolder.rotation.z = angle;
      var blade = new THREE.Mesh(bladeGeo, mats.fanBlade);
      blade.position.x = radius * 0.56;
      blade.rotation.x = 0.42;
      bladeHolder.add(blade);
      rotor.add(bladeHolder);
    }

    return {
      group: fanGroup,
      rotor: rotor,
      speed: 14.0 + rng() * 12.0,
      dir: (rng() > 0.25) ? 1 : -1,
      phase: rng() * Math.PI * 2
    };
  }

  function addLed(THREE, parent, x, y, z, size, colorHex, kind, leds, rng) {
    var mat = new THREE.MeshBasicMaterial({ color: colorHex });
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.85, 0.006), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);

    leds.push({
      mesh: mesh,
      material: mat,
      baseColor: new THREE.Color(colorHex),
      offColor: new THREE.Color(0x090c12),
      kind: kind, // 'power' | 'activity' | 'amber' | 'cyan' | 'psu'
      freq: 2.0 + rng() * 14.0,
      phase: rng() * Math.PI * 2,
      duty: kind === 'activity' ? (0.3 + rng() * 0.45) : 0.72
    });
    return mesh;
  }

  function createServerBlade(THREE, spec, mats, leds, fans, rng, index) {
    var uSize = spec.uSize; // 2 or 4
    var startU = spec.startU; // 1-indexed bottom U slot
    var bladeH = uSize * U_HEIGHT - 0.004; // Small gap between chassis
    var bladeW = INNER_WIDTH - 0.008;
    var bladeD = 0.76;

    var bladeGroup = new THREE.Group();
    bladeGroup.name = 'ServerBlade_' + index + '_' + uSize + 'U';

    var centerY = RAIL_BASE_Y + (startU - 1 + uSize * 0.5) * U_HEIGHT;
    var frontZ = RACK_DEPTH * 0.5 - 0.115; // Recessed behind front mesh door
    var baseZ = frontZ - bladeD * 0.5;
    bladeGroup.position.set(0, centerY, baseZ);

    // Main chassis body
    var chassis = new THREE.Mesh(new THREE.BoxGeometry(bladeW, bladeH, bladeD), mats.bladeChassis);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    bladeGroup.add(chassis);

    // Top steel cover plate with subtle seam lip
    var topLip = new THREE.Mesh(
      new THREE.BoxGeometry(bladeW - 0.01, 0.004, bladeD - 0.04),
      mats.frameAccent
    );
    topLip.position.set(0, bladeH * 0.5 - 0.001, 0);
    bladeGroup.add(topLip);

    // Side telescoping slide rails (visual bracket strips)
    var railGeo = new THREE.BoxGeometry(0.012, Math.min(0.032, bladeH * 0.45), bladeD * 0.94);
    var leftRail = new THREE.Mesh(railGeo, mats.steelRaw);
    leftRail.position.set(-bladeW * 0.5 - 0.006, 0, -0.01);
    bladeGroup.add(leftRail);
    var rightRail = new THREE.Mesh(railGeo, mats.steelRaw);
    rightRail.position.set(bladeW * 0.5 + 0.006, 0, -0.01);
    bladeGroup.add(rightRail);

    // Brushed dark front bezel
    var bezelD = 0.024;
    var bezelZ = bladeD * 0.5 + bezelD * 0.5 - 0.004;
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(bladeW, bladeH, bezelD), mats.bezelBrushed);
    bezel.position.set(0, 0, bezelZ);
    bezel.castShadow = true;
    bladeGroup.add(bezel);

    // Left and right rackmount ears + thumbscrews
    var earGeo = new THREE.BoxGeometry(0.022, bladeH * 0.94, 0.016);
    var earLeft = new THREE.Mesh(earGeo, mats.frameAccent);
    earLeft.position.set(-bladeW * 0.5 - 0.011, 0, bezelZ - 0.002);
    bladeGroup.add(earLeft);
    var earRight = new THREE.Mesh(earGeo, mats.frameAccent);
    earRight.position.set(bladeW * 0.5 + 0.011, 0, bezelZ - 0.002);
    bladeGroup.add(earRight);

    var screwGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.008, 8);
    screwGeo.rotateX(Math.PI / 2);
    [-1, 1].forEach(function (side) {
      [-1, 1].forEach(function (vert) {
        var screw = new THREE.Mesh(screwGeo, mats.steelRaw);
        screw.position.set(side * (bladeW * 0.5 + 0.011), vert * (bladeH * 0.3), bezelZ + 0.008);
        bladeGroup.add(screw);
      });
    });

    // Pull handles on front bezel ears
    var pullGeo = new THREE.BoxGeometry(0.008, Math.min(0.055, bladeH * 0.62), 0.018);
    var pullL = new THREE.Mesh(pullGeo, mats.steelRaw);
    pullL.position.set(-bladeW * 0.5 + 0.006, 0, bezelZ + 0.016);
    bladeGroup.add(pullL);
    var pullR = new THREE.Mesh(pullGeo, mats.steelRaw);
    pullR.position.set(bladeW * 0.5 - 0.006, 0, bezelZ + 0.016);
    bladeGroup.add(pullR);

    // Front layout: Drive caddy bays on left/center + cooling fan aperture + status LED strip on right
    var faceZ = bezelZ + bezelD * 0.5 + 0.002;
    var rows = (uSize === 4) ? 2 : 1;
    var cols = (uSize === 4) ? 4 : 4;
    var caddyAreaW = bladeW * 0.60;
    var caddyStartX = -bladeW * 0.45;
    var cellW = caddyAreaW / cols;
    var cellH = (bladeH * 0.78) / rows;
    var startY = -bladeH * 0.39 + cellH * 0.5;

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cx = caddyStartX + (c + 0.5) * cellW;
        var cy = startY + r * cellH;
        var caddy = new THREE.Mesh(
          new THREE.BoxGeometry(cellW - 0.007, cellH - 0.007, 0.010),
          mats.caddyBody
        );
        caddy.position.set(cx, cy, faceZ);
        bladeGroup.add(caddy);

        // Drive caddy release latch
        var latchMat = ((r + c + index) % 5 === 0) ? mats.caddyAccentAmber : ((c % 2 === 0) ? mats.caddyAccentBlue : mats.caddyLatch);
        var latch = new THREE.Mesh(
          new THREE.BoxGeometry((cellW - 0.012) * 0.24, (cellH - 0.014) * 0.65, 0.006),
          latchMat
        );
        latch.position.set(cx - cellW * 0.31, cy, faceZ + 0.006);
        bladeGroup.add(latch);

        // Tiny drive activity LED on each caddy
        var ledColor = ((r + c + index) % 7 === 0) ? 0x22d3ee : (((r * cols + c + index) % 4 === 0) ? 0xf59e0b : 0x22c55e);
        var ledKind = (ledColor === 0xf59e0b) ? 'amber' : (ledColor === 0x22d3ee ? 'cyan' : 'activity');
        addLed(THREE, bladeGroup, cx + cellW * 0.33, cy + cellH * 0.16, faceZ + 0.006, 0.0045, ledColor, ledKind, leds, rng);
      }
    }

    // Small spinning cooling fans visible in recessed front right-center fan bay
    var fanRadius = (uSize === 4) ? 0.031 : 0.022;
    var fanDepth = 0.014;
    var fanCount = (uSize === 4) ? 2 : 2;
    var fanBaseX = bladeW * 0.20;
    var fanSpacingX = fanRadius * 2.38;
    for (var f = 0; f < fanCount; f++) {
      var fan = createCoolingFan(THREE, fanRadius, fanDepth, mats, rng);
      fan.group.position.set(fanBaseX + f * fanSpacingX, (uSize === 4) ? -bladeH * 0.12 : 0, faceZ - 0.002);
      bladeGroup.add(fan.group);
      fans.push(fan);
    }

    // Optional upper cooling fan pair for 4U high-density blades
    if (uSize === 4) {
      for (var fu = 0; fu < 2; fu++) {
        var upperFan = createCoolingFan(THREE, fanRadius * 0.92, fanDepth, mats, rng);
        upperFan.group.position.set(fanBaseX + fu * fanSpacingX, bladeH * 0.24, faceZ - 0.002);
        bladeGroup.add(upperFan.group);
        fans.push(upperFan);
      }
    }

    // Front right status & dual hot-swap PSU indicator strip
    var stripX = bladeW * 0.445;
    // System power LED (green)
    addLed(THREE, bladeGroup, stripX, bladeH * 0.26, faceZ + 0.006, 0.006, 0x10b981, 'power', leds, rng);
    // Network activity LED (cyan)
    addLed(THREE, bladeGroup, stripX, bladeH * 0.09, faceZ + 0.006, 0.0055, 0x06b6d4, 'cyan', leds, rng);
    // Fault / amber status LED
    addLed(THREE, bladeGroup, stripX, -bladeH * 0.06, faceZ + 0.005, 0.005, 0xf59e0b, 'amber', leds, rng);

    // Dual hot-swap PSU indicator pair on front ear edge
    var psuFrontY = -bladeH * 0.26;
    addLed(THREE, bladeGroup, stripX - 0.009, psuFrontY, faceZ + 0.006, 0.0055, 0x22c55e, 'psu', leds, rng);
    addLed(THREE, bladeGroup, stripX + 0.009, psuFrontY, faceZ + 0.006, 0.0055, 0x22c55e, 'psu', leds, rng);

    // Rear dual hot-swap PSU modules visible from the back of the cabinet
    var rearZ = -bladeD * 0.5 - 0.006;
    var psuW = 0.088;
    var psuH = Math.min(0.068, bladeH * 0.72);
    for (var p = 0; p < 2; p++) {
      var psuX = bladeW * 0.26 + p * (psuW + 0.012);
      var psuMod = new THREE.Mesh(
        new THREE.BoxGeometry(psuW, psuH, 0.022),
        mats.caddyBody
      );
      psuMod.position.set(psuX, 0, rearZ);
      bladeGroup.add(psuMod);

      var psuHandle = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, psuH * 0.55, 0.012),
        (p === 0) ? mats.caddyAccentBlue : mats.caddyAccentAmber
      );
      psuHandle.position.set(psuX - psuW * 0.34, 0, rearZ - 0.014);
      bladeGroup.add(psuHandle);

      // Rear PSU OK indicator LED
      addLed(THREE, bladeGroup, psuX + psuW * 0.30, psuH * 0.22, rearZ - 0.012, 0.0055, 0x22c55e, 'psu', leds, rng);
    }

    return {
      index: index,
      uSize: uSize,
      startU: startU,
      group: bladeGroup,
      baseZ: baseZ,
      slideAmount: 0
    };
  }

  function createServerRack42U(THREE, opts) {
    var options = opts || {};
    var rng = createRng(options.seed !== undefined ? options.seed : 1042);
    var group = new THREE.Group();
    group.name = options.name || 'ServerRack42U';

    var mats = createSharedMaterials(THREE);
    var blades = [];
    var leds = [];
    var fans = [];

    // 1. Leveling feet (4 corner threaded feet resting on y = 0)
    var footX = RACK_WIDTH * 0.5 - 0.055;
    var footZ = RACK_DEPTH * 0.5 - 0.055;
    var padGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.018, 12);
    var stemGeo = new THREE.CylinderGeometry(0.010, 0.010, FOOT_HEIGHT - 0.012, 8);
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var pad = new THREE.Mesh(padGeo, mats.rubberFoot);
        pad.position.set(sx * footX, 0.009, sz * footZ);
        group.add(pad);

        var stem = new THREE.Mesh(stemGeo, mats.steelRaw);
        stem.position.set(sx * footX, 0.018 + (FOOT_HEIGHT - 0.012) * 0.5, sz * footZ);
        group.add(stem);
      });
    });

    // 2. Base plinth & top roof plate
    var baseH = 0.045;
    var basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(RACK_WIDTH, baseH, RACK_DEPTH),
      mats.frameDark
    );
    basePlate.position.set(0, FRAME_BOTTOM_Y + baseH * 0.5, 0);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    group.add(basePlate);

    var roofH = 0.045;
    var roofY = RACK_HEIGHT - roofH * 0.5;
    var roofPlate = new THREE.Mesh(
      new THREE.BoxGeometry(RACK_WIDTH, roofH, RACK_DEPTH),
      mats.frameDark
    );
    roofPlate.position.set(0, roofY, 0);
    roofPlate.castShadow = true;
    roofPlate.receiveShadow = true;
    group.add(roofPlate);

    // Top cable-entry cutouts (brush grommeted recessed rectangles)
    var cutoutFrameGeo = new THREE.BoxGeometry(0.22, 0.008, 0.11);
    var cutoutCoreGeo = new THREE.BoxGeometry(0.19, 0.010, 0.082);
    [-0.17, 0.17].forEach(function (cx) {
      var cFrame = new THREE.Mesh(cutoutFrameGeo, mats.frameAccent);
      cFrame.position.set(cx, RACK_HEIGHT + 0.002, -0.26);
      group.add(cFrame);

      var cCore = new THREE.Mesh(cutoutCoreGeo, mats.cutoutDark);
      cCore.position.set(cx, RACK_HEIGHT + 0.003, -0.26);
      group.add(cCore);
    });
    // Front overhead brush cutout
    var frontCutFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.008, 0.09), mats.frameAccent);
    frontCutFrame.position.set(0, RACK_HEIGHT + 0.002, 0.24);
    group.add(frontCutFrame);
    var frontCutCore = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.010, 0.064), mats.cutoutDark);
    frontCutCore.position.set(0, RACK_HEIGHT + 0.003, 0.24);
    group.add(frontCutCore);

    // 3. Four structural steel corner posts
    var postH = FRAME_HEIGHT - baseH - roofH;
    var postY = FRAME_BOTTOM_Y + baseH + postH * 0.5;
    var postGeo = new THREE.BoxGeometry(POST_SIZE, postH, POST_SIZE);
    var postX = RACK_WIDTH * 0.5 - POST_SIZE * 0.5;
    var postZ = RACK_DEPTH * 0.5 - POST_SIZE * 0.5;
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        var post = new THREE.Mesh(postGeo, mats.frameAccent);
        post.position.set(sx * postX, postY, sz * postZ);
        post.castShadow = true;
        post.receiveShadow = true;
        group.add(post);
      });
    });

    // 4. Inner 19-inch mounting rails with U-numbering CanvasTexture markers (1–42U)
    var railX = INNER_WIDTH * 0.5 + 0.014;
    var frontRailZ = RACK_DEPTH * 0.5 - 0.118;
    var rearRailZ = -RACK_DEPTH * 0.5 + 0.145;
    var railGeo = new THREE.BoxGeometry(0.026, USABLE_HEIGHT + 0.02, 0.022);
    var railCenterY = RAIL_BASE_Y + USABLE_HEIGHT * 0.5;

    var markerGeo = new THREE.PlaneGeometry(0.024, USABLE_HEIGHT);
    [-1, 1].forEach(function (sx) {
      [frontRailZ, rearRailZ].forEach(function (rz, rIdx) {
        var rail = new THREE.Mesh(railGeo, mats.steelRaw);
        rail.position.set(sx * railX, railCenterY, rz);
        group.add(rail);

        // Front/rear facing U-number strips
        var marker = new THREE.Mesh(markerGeo, mats.railMarker);
        marker.position.set(sx * railX, railCenterY, rz + (rIdx === 0 ? 0.012 : -0.012));
        if (rIdx === 1) marker.rotation.y = Math.PI;
        group.add(marker);
      });
    });

    // 5. Side panels (solid steel with horizontal reinforcement ribs)
    var showSides = (options.sidePanels !== false);
    if (showSides) {
      var sideGeo = new THREE.BoxGeometry(0.014, postH - 0.012, RACK_DEPTH - POST_SIZE * 2.1);
      var ribGeo = new THREE.BoxGeometry(0.008, 0.024, RACK_DEPTH - POST_SIZE * 2.5);
      [-1, 1].forEach(function (sx) {
        var panel = new THREE.Mesh(sideGeo, mats.sidePanel);
        panel.position.set(sx * (RACK_WIDTH * 0.5 - 0.007), postY, 0);
        panel.castShadow = true;
        panel.receiveShadow = true;
        group.add(panel);

        // Horizontal recessed accent ribs
        [-0.55, 0, 0.55].forEach(function (ry) {
          var rib = new THREE.Mesh(ribGeo, mats.frameDark);
          rib.position.set(sx * (RACK_WIDTH * 0.5 - 0.001), postY + ry, 0);
          group.add(rib);
        });
      });
    }

    // 6. Vertical Rear PDU Strip (outlets + illuminated breaker switch + load readout)
    var pduGroup = new THREE.Group();
    pduGroup.name = 'RearPDUStrip';
    var pduW = 0.056;
    var pduH = 1.62;
    var pduD = 0.044;
    pduGroup.position.set(RACK_WIDTH * 0.5 - 0.072, RAIL_BASE_Y + pduH * 0.5 + 0.08, -RACK_DEPTH * 0.5 + 0.085);
    group.add(pduGroup);

    var pduHousing = new THREE.Mesh(new THREE.BoxGeometry(pduW, pduH, pduD), mats.pduBody);
    pduGroup.add(pduHousing);

    // Column of IEC C13/C19 outlets on rear face
    var outletGeo = new THREE.BoxGeometry(0.028, 0.022, 0.008);
    var outletRimGeo = new THREE.BoxGeometry(0.034, 0.028, 0.004);
    var outletCount = 16;
    for (var oi = 0; oi < outletCount; oi++) {
      var oy = -pduH * 0.38 + (oi / (outletCount - 1)) * (pduH * 0.72);
      var rim = new THREE.Mesh(outletRimGeo, mats.frameAccent);
      rim.position.set(0, oy, -pduD * 0.5 - 0.002);
      pduGroup.add(rim);

      var socket = new THREE.Mesh(outletGeo, mats.outletDark);
      socket.position.set(0, oy, -pduD * 0.5 - 0.004);
      pduGroup.add(socket);
    }

    // Illuminated red rocker breaker switch
    var breakerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.048, 0.010), mats.frameAccent);
    breakerBezel.position.set(0, -pduH * 0.455, -pduD * 0.5 - 0.004);
    pduGroup.add(breakerBezel);

    var breakerSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.010), mats.breakerRed);
    breakerSwitch.position.set(0, -pduH * 0.455, -pduD * 0.5 - 0.008);
    pduGroup.add(breakerSwitch);

    // Digital current meter readout near top of PDU
    var readoutTex = makePduReadoutTexture(THREE, (11 + rng() * 6).toFixed(1) + 'A');
    var readoutMat = new THREE.MeshBasicMaterial({
      color: readoutTex ? 0xffffff : 0x14b8a6,
      map: readoutTex || null
    });
    var readout = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.024), readoutMat);
    readout.position.set(0, pduH * 0.44, -pduD * 0.5 - 0.003);
    readout.rotation.y = Math.PI;
    pduGroup.add(readout);

    // 7. Rear horizontal brace rails (keeps rear view open so PDU & dual PSU indicators show)
    var braceGeo = new THREE.BoxGeometry(RACK_WIDTH - POST_SIZE * 1.8, 0.022, 0.018);
    [0.35, postY, RACK_HEIGHT - 0.14].forEach(function (by) {
      var brace = new THREE.Mesh(braceGeo, mats.frameDark);
      brace.position.set(0, by, -RACK_DEPTH * 0.5 + 0.018);
      group.add(brace);
    });

    // 8. Populate with sliding 2U & 4U rackmount server blades
    var bladePlan = options.bladePlan || [
      { startU: 2, uSize: 4 },
      { startU: 6, uSize: 4 },
      { startU: 10, uSize: 4 },
      { startU: 15, uSize: 2 },
      { startU: 17, uSize: 2 },
      { startU: 19, uSize: 2 },
      { startU: 22, uSize: 2 },
      { startU: 24, uSize: 2 },
      { startU: 27, uSize: 4 },
      { startU: 32, uSize: 2 },
      { startU: 34, uSize: 2 },
      { startU: 37, uSize: 2 }
    ];

    for (var bi = 0; bi < bladePlan.length; bi++) {
      var blade = createServerBlade(THREE, bladePlan[bi], mats, leds, fans, rng, bi);
      group.add(blade.group);
      blades.push(blade);
    }

    // 9. Hinged perforated front mesh door on pivot group
    var doorPivot = new THREE.Group();
    doorPivot.name = 'FrontDoorPivot';
    doorPivot.position.set(-RACK_WIDTH * 0.5 + 0.012, postY, RACK_DEPTH * 0.5 + 0.008);
    group.add(doorPivot);

    var doorW = RACK_WIDTH - 0.024;
    var doorH = postH - 0.004;
    var doorFrameT = 0.036;
    var doorD = 0.022;
    var doorCenterX = doorW * 0.5;

    // Door perimeter frame
    var topBar = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorFrameT, doorD), mats.frameAccent);
    topBar.position.set(doorCenterX, doorH * 0.5 - doorFrameT * 0.5, 0);
    doorPivot.add(topBar);

    var botBar = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorFrameT, doorD), mats.frameAccent);
    botBar.position.set(doorCenterX, -doorH * 0.5 + doorFrameT * 0.5, 0);
    doorPivot.add(botBar);

    var leftBar = new THREE.Mesh(new THREE.BoxGeometry(doorFrameT, doorH - doorFrameT * 2, doorD), mats.frameAccent);
    leftBar.position.set(doorFrameT * 0.5, 0, 0);
    doorPivot.add(leftBar);

    var rightBar = new THREE.Mesh(new THREE.BoxGeometry(doorFrameT, doorH - doorFrameT * 2, doorD), mats.frameAccent);
    rightBar.position.set(doorW - doorFrameT * 0.5, 0, 0);
    doorPivot.add(rightBar);

    // Perforated front mesh panel
    var meshPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(doorW - doorFrameT * 1.9, doorH - doorFrameT * 1.9),
      mats.doorMesh
    );
    meshPanel.position.set(doorCenterX, 0, 0.002);
    doorPivot.add(meshPanel);

    // Hinge knuckles on left edge
    var hingeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8);
    [-0.68, 0, 0.68].forEach(function (hy) {
      var hinge = new THREE.Mesh(hingeGeo, mats.steelRaw);
      hinge.position.set(0.0, hy, 0.004);
      doorPivot.add(hinge);
    });

    // Locking swing handle assembly on right stile
    var lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.165, 0.016), mats.handleLock);
    lockPlate.position.set(doorW - doorFrameT * 0.5, 0.04, doorD * 0.5 + 0.005);
    doorPivot.add(lockPlate);

    var swingHandle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.105, 0.014), mats.steelRaw);
    swingHandle.position.set(doorW - doorFrameT * 0.5, 0.055, doorD * 0.5 + 0.016);
    doorPivot.add(swingHandle);

    var keyCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 10), mats.keyCylinder);
    keyCyl.rotation.x = Math.PI / 2;
    keyCyl.position.set(doorW - doorFrameT * 0.5, -0.02, doorD * 0.5 + 0.013);
    doorPivot.add(keyCyl);

    // State & API methods
    var currentDoorOpen = 0;

    function setDoorOpen(ratio) {
      var r = clamp01(ratio);
      currentDoorOpen = r;
      // Rotate outward around left-edge vertical hinge (up to ~115 degrees)
      doorPivot.rotation.y = -r * (Math.PI * 0.64);
    }

    function setBladeSlide(index, ratio) {
      if (index < 0 || index >= blades.length) return;
      var blade = blades[index];
      var r = clamp01(ratio);
      blade.slideAmount = r;
      blade.group.position.z = blade.baseZ + r * MAX_BLADE_SLIDE;
    }

    function update(t) {
      var time = (typeof t === 'number' && isFinite(t)) ? t : 0;

      // Spin small cooling fans
      for (var fi = 0; fi < fans.length; fi++) {
        var fan = fans[fi];
        fan.rotor.rotation.z = fan.phase + time * fan.speed * fan.dir;
      }

      // Lively green / amber / cyan LED flickering
      for (var li = 0; li < leds.length; li++) {
        var led = leds[li];
        if (led.kind === 'power' || led.kind === 'psu') {
          var pulse = 0.85 + 0.15 * Math.sin(time * 2.2 + led.phase);
          led.material.color.copy(led.baseColor).multiplyScalar(pulse);
        } else if (led.kind === 'activity') {
          var w1 = Math.sin(time * led.freq + led.phase);
          var w2 = Math.sin(time * (led.freq * 2.71) + led.phase * 1.9);
          var active = (w1 + w2) > (1.0 - led.duty * 1.6);
          led.material.color.copy(active ? led.baseColor : led.offColor);
        } else if (led.kind === 'cyan') {
          var cWave = Math.sin(time * led.freq * 1.3 + led.phase) * Math.cos(time * 5.7 + led.phase);
          var cOn = cWave > -0.15;
          led.material.color.copy(cOn ? led.baseColor : led.offColor);
        } else {
          // Amber intermittent bursts
          var aBurst = Math.sin(time * led.freq * 0.7 + led.phase) * Math.sin(time * 3.1 + led.phase * 0.6);
          var aOn = aBurst > 0.35;
          led.material.color.copy(aOn ? led.baseColor : led.offColor);
        }
      }
    }

    // Apply initial doorOpen option if supplied
    if (options.doorOpen !== undefined) {
      setDoorOpen(options.doorOpen);
    } else {
      setDoorOpen(0);
    }

    // Apply initial blade slide option if supplied
    if (Array.isArray(options.bladeSlides)) {
      for (var si = 0; si < options.bladeSlides.length && si < blades.length; si++) {
        setBladeSlide(si, options.bladeSlides[si]);
      }
    }

    return {
      group: group,
      doorPivot: doorPivot,
      blades: blades,
      leds: leds,
      fans: fans,
      setDoorOpen: setDoorOpen,
      setBladeSlide: setBladeSlide,
      update: update,
      getDoorOpen: function () { return currentDoorOpen; }
    };
  }

  function createServerRackBank(THREE, opts) {
    var options = opts || {};
    var count = (typeof options.count === 'number' && options.count > 0) ? Math.floor(options.count) : 4;
    var spacing = (typeof options.spacing === 'number' && options.spacing > 0) ? options.spacing : (RACK_WIDTH + 0.02);
    var seedBase = (options.seed !== undefined) ? options.seed : 2000;

    var bankGroup = new THREE.Group();
    bankGroup.name = options.name || 'ServerRackBank';

    var racks = [];
    var allBlades = [];
    var allLeds = [];
    var allFans = [];

    var totalW = (count - 1) * spacing;
    for (var i = 0; i < count; i++) {
      var rackOpts = {
        name: 'ServerRack42U_' + i,
        seed: seedBase + i * 137,
        doorOpen: (typeof options.doorOpen === 'number') ? options.doorOpen : 0,
        sidePanels: (options.sidePanels !== undefined)
          ? options.sidePanels
          : (i === 0 || i === count - 1)
      };
      var rack = createServerRack42U(THREE, rackOpts);
      rack.group.position.x = -totalW * 0.5 + i * spacing;
      bankGroup.add(rack.group);
      racks.push(rack);

      for (var b = 0; b < rack.blades.length; b++) allBlades.push(rack.blades[b]);
      for (var l = 0; l < rack.leds.length; l++) allLeds.push(rack.leds[l]);
      for (var f = 0; f < rack.fans.length; f++) allFans.push(rack.fans[f]);
    }

    function setDoorOpen(ratio) {
      for (var i = 0; i < racks.length; i++) {
        racks[i].setDoorOpen(ratio);
      }
    }

    function setBladeSlide(index, ratio) {
      if (index < 0 || index >= allBlades.length) return;
      var blade = allBlades[index];
      var r = clamp01(ratio);
      blade.slideAmount = r;
      blade.group.position.z = blade.baseZ + r * MAX_BLADE_SLIDE;
    }

    function update(t) {
      for (var i = 0; i < racks.length; i++) {
        racks[i].update(t);
      }
    }

    return {
      group: bankGroup,
      racks: racks,
      blades: allBlades,
      leds: allLeds,
      fans: allFans,
      setDoorOpen: setDoorOpen,
      setBladeSlide: setBladeSlide,
      update: update
    };
  }

  return {
    createServerRack42U: createServerRack42U,
    createServerRackBank: createServerRackBank
  };
});
