/*!
 * Al-Manar College V10 — Task 01: Lobby Grand Lab Portal
 * Standalone self-contained UMD module (zero external imports).
 * Exports: createV10LobbyLabPortal(THREE, ctx)
 *   - Browser global: window.V10_01_LOBBY_LAB_PORTAL
 *   - CommonJS:       module.exports
 *
 * Uses MeshStandardMaterial exclusively for all PBR glass, metal, and sign surfaces.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  }
  if (typeof window !== 'undefined') {
    window.V10_01_LOBBY_LAB_PORTAL = factory();
  } else if (root && typeof root === 'object') {
    root.V10_01_LOBBY_LAB_PORTAL = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  // Brand Palette (Al-Manar College)
  var COLOR_NAVY = 0x0F2958;
  var COLOR_NAVY_DARK = 0x091A3A;
  var COLOR_GOLD = 0xD4AF37;
  var COLOR_GOLD_SOFT = 0xE5C76B;
  var COLOR_LED = 0x0EA5E9;
  var COLOR_LED_GLOW = 0x38BDF8;
  var COLOR_GLASS_TINT = 0x6BB6D9;

  // Verbatim Signage & UI Labels
  var SIGN_TEXT_VERBATIM = 'المعمل التقني الكبير — Linux & Cloud Lab';
  var RETURN_BUTTON_LABEL = '↩ عودة للصالة الرئيسية';

  // Lifecycle States
  var STATE_LOBBY = 'LOBBY';
  var STATE_ENTERING = 'ENTERING_LAB';
  var STATE_IN_LAB = 'IN_LAB';
  var STATE_EXITING = 'EXITING_LAB';

  // Geometry Dimensions (meters)
  var DEFAULT_POS = { x: 10.8, y: 0.0, z: -1.6 };
  var DEFAULT_ROTATION_Y = -Math.PI / 2;

  var OPENING_W = 2.80;      // Clear walk-through width
  var OPENING_H = 2.85;      // Clear walk-through height
  var FRAME_DEPTH = 0.42;    // Structural frame depth
  var JAMB_W = 0.24;         // Inner navy jamb column width
  var PILASTER_W = 0.44;     // Flanking architectural pilaster width
  var PILASTER_D = 0.56;     // Pilaster projection depth
  var HEADER_H = 0.52;       // Transom track box height
  var SIGN_W = 3.85;         // Backlit header sign width
  var SIGN_H = 0.78;         // Backlit header sign height
  var LEAF_W = OPENING_W / 2 + 0.02;
  var LEAF_H = OPENING_H - 0.06;
  var LEAF_THICK = 0.045;
  var SLIDE_TRAVEL = LEAF_W - 0.14;

  function hasWindow() {
    return typeof window !== 'undefined';
  }

  function hasDocument() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  function normalizePos(input, fallback) {
    if (!input) {
      return { x: fallback.x, y: fallback.y, z: fallback.z };
    }
    if (Array.isArray(input)) {
      return {
        x: typeof input[0] === 'number' ? input[0] : fallback.x,
        y: typeof input[1] === 'number' ? input[1] : fallback.y,
        z: typeof input[2] === 'number' ? input[2] : fallback.z
      };
    }
    return {
      x: typeof input.x === 'number' ? input.x : fallback.x,
      y: typeof input.y === 'number' ? input.y : fallback.y,
      z: typeof input.z === 'number' ? input.z : fallback.z
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function cloneSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return null;
    var out = {};
    if (snap.position) {
      out.position = normalizePos(snap.position, { x: 0, y: 1.65, z: 0 });
    }
    if (snap.rotation) {
      out.rotation = {
        x: typeof snap.rotation.x === 'number' ? snap.rotation.x : 0,
        y: typeof snap.rotation.y === 'number' ? snap.rotation.y : 0,
        z: typeof snap.rotation.z === 'number' ? snap.rotation.z : 0
      };
    }
    if (typeof snap.yaw === 'number') out.yaw = snap.yaw;
    if (typeof snap.pitch === 'number') out.pitch = snap.pitch;
    if (typeof snap.floor !== 'undefined') out.floor = snap.floor;
    return out;
  }

  function computeWorldBounds(pos, rotY) {
    var totalW = OPENING_W + (JAMB_W + PILASTER_W) * 2;
    var totalH = OPENING_H + HEADER_H + SIGN_H + 0.16;
    var totalD = Math.max(FRAME_DEPTH, PILASTER_D) + 0.24;
    var cos = Math.abs(Math.cos(rotY));
    var sin = Math.abs(Math.sin(rotY));
    var halfX = (totalW * 0.5) * cos + (totalD * 0.5) * sin;
    var halfZ = (totalW * 0.5) * sin + (totalD * 0.5) * cos;
    return {
      center: { x: pos.x, y: pos.y + totalH * 0.5, z: pos.z },
      size: { width: totalW, height: totalH, depth: totalD },
      opening: { width: OPENING_W, height: OPENING_H },
      rotationY: rotY,
      min: { x: pos.x - halfX, y: pos.y, z: pos.z - halfZ },
      max: { x: pos.x + halfX, y: pos.y + totalH, z: pos.z + halfZ }
    };
  }

  function createSignCanvasTexture(THREE, text) {
    if (!hasDocument()) return null;
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 256;
      var c = canvas.getContext('2d');
      if (!c) return null;

      // Deep backlit navy gradient
      var grad = c.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#07152E');
      grad.addColorStop(0.5, '#0F2958');
      grad.addColorStop(1, '#07152E');
      c.fillStyle = grad;
      c.fillRect(0, 0, canvas.width, canvas.height);

      // Soft cyan backlit radial wash
      var radial = c.createRadialGradient(
        canvas.width * 0.5, canvas.height * 0.5, 40,
        canvas.width * 0.5, canvas.height * 0.5, 560
      );
      radial.addColorStop(0, 'rgba(14, 165, 233, 0.34)');
      radial.addColorStop(1, 'rgba(14, 165, 233, 0.0)');
      c.fillStyle = radial;
      c.fillRect(0, 0, canvas.width, canvas.height);

      // Outer Heritage Gold border frame
      c.strokeStyle = '#D4AF37';
      c.lineWidth = 8;
      c.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

      // Inner cyan hairline
      c.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      c.lineWidth = 2.5;
      c.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);

      // Subtle corner accent ticks
      c.fillStyle = '#D4AF37';
      var tick = 24;
      c.fillRect(14, 14, tick, 10);
      c.fillRect(canvas.width - 14 - tick, 14, tick, 10);
      c.fillRect(14, canvas.height - 24, tick, 10);
      c.fillRect(canvas.width - 14 - tick, canvas.height - 24, tick, 10);

      // Crisp backlit title text (verbatim)
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.direction = 'rtl';
      c.font = 'bold 54px "Cairo", "Tajawal", "Segoe UI", Tahoma, Arial, sans-serif';
      c.shadowColor = 'rgba(56, 189, 248, 0.85)';
      c.shadowBlur = 18;
      c.fillStyle = '#F8FAFC';
      c.fillText(text, canvas.width * 0.5, canvas.height * 0.51);

      // Subtle second crisp pass
      c.shadowBlur = 0;
      c.fillStyle = '#FFFFFF';
      c.fillText(text, canvas.width * 0.5, canvas.height * 0.51);

      var tex = new THREE.CanvasTexture(canvas);
      if (typeof THREE.SRGBColorSpace !== 'undefined') {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if (typeof THREE.sRGBEncoding !== 'undefined') {
        tex.encoding = THREE.sRGBEncoding;
      }
      tex.needsUpdate = true;
      return tex;
    } catch (_err) {
      return null;
    }
  }

  function createVestibuleBackdropTexture(THREE) {
    if (!hasDocument()) return null;
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      var c = canvas.getContext('2d');
      if (!c) return null;

      var grad = c.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#040C1C');
      grad.addColorStop(0.55, '#0A1E42');
      grad.addColorStop(1, '#06142B');
      c.fillStyle = grad;
      c.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle glowing lab horizon rings
      var glow = c.createRadialGradient(256, 260, 20, 256, 260, 230);
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.42)');
      glow.addColorStop(0.5, 'rgba(14, 165, 233, 0.14)');
      glow.addColorStop(1, 'rgba(14, 165, 233, 0.0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, canvas.width, canvas.height);

      // Faint perspective grid lines hinting at Linux & Cloud Lab hall depth
      c.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      c.lineWidth = 2;
      for (var i = 0; i <= 8; i++) {
        var y = 300 + i * 28;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(512, y);
        c.stroke();
      }
      for (var j = -4; j <= 4; j++) {
        c.beginPath();
        c.moveTo(256, 270);
        c.lineTo(256 + j * 95, 512);
        c.stroke();
      }

      var tex = new THREE.CanvasTexture(canvas);
      if (typeof THREE.SRGBColorSpace !== 'undefined') {
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      tex.needsUpdate = true;
      return tex;
    } catch (_err) {
      return null;
    }
  }

  function createV10LobbyLabPortal(THREE, ctx) {
    ctx = ctx || {};

    var pos = normalizePos(ctx.position, DEFAULT_POS);
    var rotationY = typeof ctx.rotationY === 'number' ? ctx.rotationY : DEFAULT_ROTATION_Y;
    var labUrl = typeof ctx.labUrl === 'string' && ctx.labUrl.length > 0
      ? ctx.labUrl
      : './AlManar_Classic_Lab_Hall_Offline.html';
    var fadeDurationMs = typeof ctx.fadeDurationMs === 'number' ? Math.max(0, ctx.fadeDurationMs) : 420;
    var loadFallbackTimeoutMs = typeof ctx.loadFallbackTimeoutMs === 'number'
      ? Math.max(100, ctx.loadFallbackTimeoutMs)
      : 1800;
    var openDistance = typeof ctx.openDistance === 'number' ? ctx.openDistance : 4.2;
    var enterDistance = typeof ctx.enterDistance === 'number' ? ctx.enterDistance : 1.45;
    var promptDistance = typeof ctx.promptDistance === 'number' ? ctx.promptDistance : 4.2;
    var unloadOnExit = ctx.unloadOnExit !== false;
    var autoEnterOnWalkThrough = ctx.autoEnterOnWalkThrough !== false;
    var returnButtonLabel = typeof ctx.returnButtonLabel === 'string'
      ? ctx.returnButtonLabel
      : RETURN_BUTTON_LABEL;
    var signText = typeof ctx.signText === 'string' ? ctx.signText : SIGN_TEXT_VERBATIM;

    // Lifecycle & Animation State
    var state = STATE_LOBBY;
    var outerPaused = false;
    var savedSnapshot = null;
    var lastTime = null;
    var lastCameraPos = null;
    var lastDistance = Infinity;
    var doorOpenAmount = 0; // 0 = closed, 1 = fully open
    var disposed = false;
    var requireStepAway = false;
    var exitCooldownUntil = 0;
    var pendingTimers = [];

    function scheduleTimer(fn, ms) {
      var id = setTimeout(function () {
        var idx = pendingTimers.indexOf(id);
        if (idx >= 0) pendingTimers.splice(idx, 1);
        if (!disposed) fn();
      }, ms);
      pendingTimers.push(id);
      return id;
    }

    function clearPendingTimers() {
      while (pendingTimers.length) {
        clearTimeout(pendingTimers.pop());
      }
    }

    function setState(nextState) {
      if (state === nextState) return;
      var prev = state;
      state = nextState;
      if (typeof ctx.onStateChange === 'function') {
        try {
          ctx.onStateChange(nextState, prev);
        } catch (_err) {
          // Do not break portal lifecycle on consumer callback errors
        }
      }
    }

    // Track geometries, materials, and textures for clean dispose()
    var ownedGeometries = [];
    var ownedMaterials = [];
    var ownedTextures = [];

    function trackGeo(g) {
      ownedGeometries.push(g);
      return g;
    }

    function trackMat(m) {
      ownedMaterials.push(m);
      return m;
    }

    function trackTex(t) {
      if (t) ownedTextures.push(t);
      return t;
    }

    // Materials (100% MeshStandardMaterial)
    var matNavy = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_NAVY,
      roughness: 0.34,
      metalness: 0.45
    }));

    var matNavyDark = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_NAVY_DARK,
      roughness: 0.42,
      metalness: 0.52
    }));

    var matGold = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_GOLD,
      roughness: 0.24,
      metalness: 0.86
    }));

    var matGoldAccent = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_GOLD_SOFT,
      roughness: 0.22,
      metalness: 0.88
    }));

    var matLed = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_LED,
      emissive: COLOR_LED,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.1
    }));

    var matLedFloor = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_LED_GLOW,
      emissive: COLOR_LED,
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.12
    }));

    var matGlass = trackMat(new THREE.MeshStandardMaterial({
      color: COLOR_GLASS_TINT,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: typeof THREE.DoubleSide !== 'undefined' ? THREE.DoubleSide : 2
    }));

    var matFrostedBand = trackMat(new THREE.MeshStandardMaterial({
      color: 0xBAE6FD,
      roughness: 0.48,
      metalness: 0.08,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: typeof THREE.DoubleSide !== 'undefined' ? THREE.DoubleSide : 2
    }));

    var signTex = trackTex(createSignCanvasTexture(THREE, signText));
    var matSignFace = trackMat(signTex
      ? new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: signTex,
        emissive: 0xFFFFFF,
        emissiveMap: signTex,
        emissiveIntensity: 0.78,
        roughness: 0.28,
        metalness: 0.1
      })
      : new THREE.MeshStandardMaterial({
        color: COLOR_NAVY,
        emissive: COLOR_LED,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.3
      })
    );

    var vestibuleTex = trackTex(createVestibuleBackdropTexture(THREE));
    var matVestibule = trackMat(vestibuleTex
      ? new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        map: vestibuleTex,
        emissive: 0x0EA5E9,
        emissiveMap: vestibuleTex,
        emissiveIntensity: 0.35,
        roughness: 0.6,
        metalness: 0.1
      })
      : new THREE.MeshStandardMaterial({
        color: 0x06142B,
        emissive: COLOR_LED,
        emissiveIntensity: 0.18,
        roughness: 0.65,
        metalness: 0.1
      })
    );

    function tagInteractive(obj, partName) {
      obj.userData = obj.userData || {};
      obj.userData.isLabPortal = true;
      obj.userData.isLabPortalDoor = true;
      obj.userData.portalAction = 'enterLab';
      obj.userData.portalPart = partName;
      return obj;
    }

    function addBox(parent, w, h, d, x, y, z, mat, name) {
      var geo = trackGeo(new THREE.BoxGeometry(w, h, d));
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (name) mesh.name = name;
      mesh.castShadow = mat !== matGlass && mat !== matFrostedBand && mat !== matLed && mat !== matLedFloor;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    // Root Group
    var group = new THREE.Group();
    group.name = 'v10_lobby_lab_portal';
    group.position.set(pos.x, pos.y, pos.z);
    group.rotation.y = rotationY;
    group.userData = {
      isLabPortal: true,
      portalAction: 'enterLab',
      label: signText
    };

    // 1. Threshold Sill & Glowing Floor LED Bar (0x0EA5E9)
    var totalFrameW = OPENING_W + (JAMB_W + PILASTER_W) * 2;
    addBox(group, totalFrameW + 0.2, 0.032, FRAME_DEPTH + 0.34, 0, 0.016, 0.04, matNavyDark, 'portal_threshold_sill');
    addBox(group, OPENING_W + 0.08, 0.018, 0.09, 0, 0.034, 0.18, matLedFloor, 'portal_floor_led_bar');
    addBox(group, OPENING_W + 0.08, 0.014, 0.035, 0, 0.034, -0.14, matGold, 'portal_floor_gold_strip');

    // Subtle floor guide strips leading out into the lobby
    addBox(group, 0.045, 0.012, 0.85, -(OPENING_W * 0.5), 0.008, 0.62, matLedFloor, 'portal_guide_left');
    addBox(group, 0.045, 0.012, 0.85, (OPENING_W * 0.5), 0.008, 0.62, matLedFloor, 'portal_guide_right');

    // 2. Interior Recessed Vestibule Backing (depth behind sliding doors)
    addBox(group, OPENING_W + 0.04, OPENING_H, 0.04, 0, OPENING_H * 0.5, -FRAME_DEPTH * 0.52, matVestibule, 'portal_vestibule_backdrop');

    // 3. Structural Inner Jambs (Royal Navy + Heritage Gold inner trim)
    var jambX = OPENING_W * 0.5 + JAMB_W * 0.5;
    addBox(group, JAMB_W, OPENING_H, FRAME_DEPTH, -jambX, OPENING_H * 0.5, 0, matNavy, 'portal_jamb_left');
    addBox(group, JAMB_W, OPENING_H, FRAME_DEPTH, jambX, OPENING_H * 0.5, 0, matNavy, 'portal_jamb_right');
    // Gold inner reveal trims
    addBox(group, 0.038, OPENING_H, FRAME_DEPTH + 0.02, -(OPENING_W * 0.5 + 0.019), OPENING_H * 0.5, 0, matGold, 'portal_trim_left');
    addBox(group, 0.038, OPENING_H, FRAME_DEPTH + 0.02, (OPENING_W * 0.5 + 0.019), OPENING_H * 0.5, 0, matGold, 'portal_trim_right');

    // 4. Flanking Architectural Pilasters (Royal Navy + Heritage Gold caps + LED vertical accent)
    var pilasterX = OPENING_W * 0.5 + JAMB_W + PILASTER_W * 0.5;
    var pilasterH = OPENING_H + HEADER_H;
    [-1, 1].forEach(function (side) {
      var sideName = side < 0 ? 'left' : 'right';
      var px = side * pilasterX;
      // Main pilaster shaft
      addBox(group, PILASTER_W, pilasterH, PILASTER_D, px, pilasterH * 0.5, 0.06, matNavy, 'portal_pilaster_' + sideName);
      // Heritage Gold base plinth
      addBox(group, PILASTER_W + 0.08, 0.22, PILASTER_D + 0.08, px, 0.11, 0.06, matGold, 'portal_pilaster_base_' + sideName);
      // Heritage Gold capital band
      addBox(group, PILASTER_W + 0.09, 0.14, PILASTER_D + 0.09, px, pilasterH - 0.07, 0.06, matGold, 'portal_pilaster_cap_' + sideName);
      // Decorative gold vertical flute bars
      addBox(group, 0.035, pilasterH - 0.5, 0.04, px - 0.11, pilasterH * 0.5, PILASTER_D * 0.5 + 0.06, matGoldAccent, 'portal_flute_a_' + sideName);
      addBox(group, 0.035, pilasterH - 0.5, 0.04, px + 0.11, pilasterH * 0.5, PILASTER_D * 0.5 + 0.06, matGoldAccent, 'portal_flute_b_' + sideName);
      // Recessed vertical LED strip
      addBox(group, 0.042, pilasterH - 0.56, 0.03, px, pilasterH * 0.5, PILASTER_D * 0.5 + 0.055, matLed, 'portal_pilaster_led_' + sideName);
    });

    // 5. Header Transom Box, Sliding Track & Motion Sensor Bar
    var headerY = OPENING_H + HEADER_H * 0.5;
    addBox(group, totalFrameW, HEADER_H, FRAME_DEPTH + 0.08, 0, headerY, 0.02, matNavy, 'portal_header_box');
    addBox(group, totalFrameW + 0.14, 0.06, FRAME_DEPTH + 0.14, 0, OPENING_H + 0.03, 0.02, matGold, 'portal_header_lower_trim');
    addBox(group, totalFrameW + 0.18, 0.08, FRAME_DEPTH + 0.18, 0, OPENING_H + HEADER_H + 0.02, 0.02, matGold, 'portal_header_crown');
    // Dark recessed sliding rail channel
    addBox(group, OPENING_W + 0.2, 0.09, 0.16, 0, OPENING_H - 0.03, 0.02, matNavyDark, 'portal_sliding_track');
    // Active motion sensor indicator bar
    var sensorBar = addBox(group, 0.58, 0.055, 0.05, 0, OPENING_H + 0.16, FRAME_DEPTH * 0.5 + 0.065, matLed, 'portal_motion_sensor');

    // 6. Backlit CanvasTexture Sign (verbatim: المعمل التقني الكبير — Linux & Cloud Lab)
    var signY = OPENING_H + HEADER_H + SIGN_H * 0.5 + 0.12;
    addBox(group, SIGN_W + 0.14, SIGN_H + 0.12, 0.16, 0, signY, 0.18, matNavyDark, 'portal_sign_housing');
    addBox(group, SIGN_W + 0.20, SIGN_H + 0.18, 0.06, 0, signY, 0.14, matGold, 'portal_sign_gold_frame');
    var signFace = addBox(group, SIGN_W, SIGN_H, 0.03, 0, signY, 0.265, matSignFace, 'portal_sign_face');
    tagInteractive(signFace, 'sign');

    // Gold mounting struts linking sign housing to header crown
    addBox(group, 0.09, 0.16, 0.10, -1.25, OPENING_H + HEADER_H + 0.08, 0.16, matGold, 'portal_sign_strut_left');
    addBox(group, 0.09, 0.16, 0.10, 1.25, OPENING_H + HEADER_H + 0.08, 0.16, matGold, 'portal_sign_strut_right');

    // 7. Double Semi-Transparent Tinted Sliding Glass Doors
    function buildDoorLeaf(side) {
      var sideName = side < 0 ? 'left' : 'right';
      var leaf = new THREE.Group();
      leaf.name = 'portal_glass_door_' + sideName;
      tagInteractive(leaf, 'door_' + sideName);

      // Tinted semi-transparent glass pane (MeshStandardMaterial)
      var glassPane = addBox(leaf, LEAF_W - 0.08, LEAF_H - 0.12, 0.024, 0, LEAF_H * 0.5, 0, matGlass, 'portal_glass_pane_' + sideName);
      tagInteractive(glassPane, 'glass_' + sideName);

      // Frosted horizontal safety band at eye level
      addBox(leaf, LEAF_W - 0.10, 0.13, 0.028, 0, 1.26, 0, matFrostedBand, 'portal_glass_band_' + sideName);
      addBox(leaf, LEAF_W - 0.10, 0.028, 0.032, 0, 1.33, 0, matGoldAccent, 'portal_glass_gold_line_' + sideName);

      // Perimeter Royal Navy aluminum frame stiles & rails
      var stileW = 0.065;
      addBox(leaf, stileW, LEAF_H, LEAF_THICK, -(LEAF_W * 0.5 - stileW * 0.5), LEAF_H * 0.5, 0, matNavy, 'portal_stile_a_' + sideName);
      addBox(leaf, stileW, LEAF_H, LEAF_THICK, (LEAF_W * 0.5 - stileW * 0.5), LEAF_H * 0.5, 0, matNavy, 'portal_stile_b_' + sideName);
      addBox(leaf, LEAF_W, 0.09, LEAF_THICK, 0, 0.045, 0, matNavy, 'portal_bottom_rail_' + sideName);
      addBox(leaf, LEAF_W, 0.075, LEAF_THICK, 0, LEAF_H - 0.038, 0, matNavy, 'portal_top_rail_' + sideName);

      // Vertical Heritage Gold pull-handle near center meeting seam
      var handleX = side < 0 ? (LEAF_W * 0.5 - 0.12) : -(LEAF_W * 0.5 - 0.12);
      addBox(leaf, 0.032, 0.72, 0.035, handleX, 1.15, 0.068, matGold, 'portal_handle_front_' + sideName);
      addBox(leaf, 0.032, 0.72, 0.035, handleX, 1.15, -0.068, matGold, 'portal_handle_back_' + sideName);
      addBox(leaf, 0.026, 0.026, 0.07, handleX, 1.44, 0.036, matGoldAccent, 'portal_handle_mount_top_' + sideName);
      addBox(leaf, 0.026, 0.026, 0.07, handleX, 0.86, 0.036, matGoldAccent, 'portal_handle_mount_bot_' + sideName);

      var closedX = side * (LEAF_W * 0.5);
      leaf.position.set(closedX, 0.032, 0.02);
      leaf.userData.closedX = closedX;
      leaf.userData.slideDir = side;
      group.add(leaf);
      return leaf;
    }

    var leftDoor = buildDoorLeaf(-1);
    var rightDoor = buildDoorLeaf(1);

    // Portal Bounds Metadata
    var portalBounds = computeWorldBounds(pos, rotationY);
    portalBounds.openDistance = openDistance;
    portalBounds.enterDistance = enterDistance;
    portalBounds.promptDistance = promptDistance;
    if (typeof THREE.Box3 === 'function' && typeof THREE.Vector3 === 'function') {
      portalBounds.box3 = new THREE.Box3(
        new THREE.Vector3(portalBounds.min.x, portalBounds.min.y, portalBounds.min.z),
        new THREE.Vector3(portalBounds.max.x, portalBounds.max.y, portalBounds.max.z)
      );
    }

    // -------------------------------------------------------------------------
    // DOM Overlay, Full-Screen Iframe, Return Button & Proximity Prompt
    // (Gracefully skipped in headless Node when document is unavailable)
    // -------------------------------------------------------------------------
    var ui = {
      overlay: null,
      iframeWrap: null,
      iframe: null,
      returnBtn: null,
      promptBtn: null,
      mounted: false,
      iframeLoadHandler: null
    };

    function ensureDomUi() {
      if (!hasDocument() || ui.mounted) return;
      var host = ctx.domContainer || document.body;
      if (!host) return;

      // Fade transition overlay
      var overlay = document.createElement('div');
      overlay.setAttribute('data-v10-portal', 'overlay');
      overlay.style.cssText = [
        'position:fixed',
        'inset:0',
        'background:radial-gradient(circle at center, #0F2958 0%, #050D1E 100%)',
        'opacity:0',
        'pointer-events:none',
        'transition:opacity ' + fadeDurationMs + 'ms ease',
        'z-index:99990',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'color:#F8FAFC',
        'font-family:"Cairo","Tajawal","Segoe UI",Tahoma,Arial,sans-serif',
        'direction:rtl'
      ].join(';');
      overlay.innerHTML = '<div style="text-align:center;padding:24px 32px;border:1px solid rgba(212,175,55,0.55);border-radius:14px;background:rgba(9,26,58,0.72);box-shadow:0 12px 40px rgba(0,0,0,0.45)">' +
        '<div style="font-size:18px;font-weight:700;color:#E5C76B;margin-bottom:6px">' + signText + '</div>' +
        '<div style="font-size:13px;color:#BAE6FD">جارٍ التحميل...</div>' +
        '</div>';

      // Full-screen iframe container
      var iframeWrap = document.createElement('div');
      iframeWrap.setAttribute('data-v10-portal', 'lab-container');
      iframeWrap.style.cssText = [
        'position:fixed',
        'inset:0',
        'display:none',
        'background:#050D1E',
        'z-index:99980'
      ].join(';');

      var iframe = document.createElement('iframe');
      iframe.setAttribute('data-v10-portal', 'lab-iframe');
      iframe.setAttribute('title', signText);
      iframe.setAttribute('allow', 'fullscreen; autoplay');
      iframe.src = 'about:blank';
      iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#050D1E';

      // Floating instant return button
      var returnBtn = document.createElement('button');
      returnBtn.type = 'button';
      returnBtn.setAttribute('data-v10-portal', 'return-btn');
      returnBtn.textContent = returnButtonLabel;
      returnBtn.style.cssText = [
        'position:fixed',
        'top:18px',
        'right:18px',
        'z-index:99985',
        'padding:11px 20px',
        'border-radius:999px',
        'border:1.5px solid #D4AF37',
        'background:rgba(15,41,88,0.92)',
        'color:#FFFFFF',
        'font-family:"Cairo","Tajawal","Segoe UI",Tahoma,Arial,sans-serif',
        'font-size:14px',
        'font-weight:700',
        'direction:rtl',
        'cursor:pointer',
        'box-shadow:0 8px 24px rgba(0,0,0,0.42), 0 0 0 1px rgba(14,165,233,0.35)'
      ].join(';');
      returnBtn.addEventListener('click', function () {
        exitLab();
      });

      iframeWrap.appendChild(iframe);
      iframeWrap.appendChild(returnBtn);

      // Lobby proximity prompt button
      var promptBtn = document.createElement('button');
      promptBtn.type = 'button';
      promptBtn.setAttribute('data-v10-portal', 'prompt-btn');
      promptBtn.style.cssText = [
        'position:fixed',
        'bottom:28px',
        'left:50%',
        'transform:translateX(-50%)',
        'z-index:99970',
        'display:none',
        'padding:12px 24px',
        'border-radius:999px',
        'border:1.5px solid #D4AF37',
        'background:rgba(15,41,88,0.92)',
        'color:#F8FAFC',
        'font-family:"Cairo","Tajawal","Segoe UI",Tahoma,Arial,sans-serif',
        'font-size:14px',
        'font-weight:700',
        'direction:rtl',
        'cursor:pointer',
        'box-shadow:0 10px 28px rgba(0,0,0,0.4), 0 0 16px rgba(14,165,233,0.35)'
      ].join(';');
      promptBtn.textContent = signText + '  •  [E] دخول';
      promptBtn.addEventListener('click', function () {
        enterLab();
      });

      host.appendChild(promptBtn);
      host.appendChild(iframeWrap);
      host.appendChild(overlay);

      ui.overlay = overlay;
      ui.iframeWrap = iframeWrap;
      ui.iframe = iframe;
      ui.returnBtn = returnBtn;
      ui.promptBtn = promptBtn;
      ui.mounted = true;
    }

    function setPromptVisible(visible) {
      if (!ui.promptBtn) return;
      ui.promptBtn.style.display = visible ? 'inline-flex' : 'none';
    }

    function fadeOverlay(visible, callback) {
      if (!hasDocument() || !ui.overlay) {
        if (callback) callback();
        return;
      }
      ui.overlay.style.pointerEvents = visible ? 'auto' : 'none';
      // Force reflow so transition always plays cleanly
      void ui.overlay.offsetWidth;
      ui.overlay.style.opacity = visible ? '1' : '0';
      if (fadeDurationMs <= 0) {
        if (callback) callback();
      } else {
        scheduleTimer(function () {
          if (callback) callback();
        }, fadeDurationMs);
      }
    }

    function detachIframeLoadListener() {
      if (ui.iframe && ui.iframeLoadHandler) {
        ui.iframe.removeEventListener('load', ui.iframeLoadHandler);
        ui.iframeLoadHandler = null;
      }
    }

    function captureSnapshot(snapshotOverride) {
      if (snapshotOverride) return cloneSnapshot(snapshotOverride);
      if (typeof ctx.getSnapshot === 'function') {
        try {
          var s = ctx.getSnapshot();
          if (s) return cloneSnapshot(s);
        } catch (_err) {
          // Fallback to lastCameraPos
        }
      }
      if (lastCameraPos) {
        return {
          position: { x: lastCameraPos.x, y: lastCameraPos.y, z: lastCameraPos.z }
        };
      }
      return null;
    }

    // -------------------------------------------------------------------------
    // Public API: enterLab / exitLab
    // -------------------------------------------------------------------------
    function enterLab(snapshotOverride) {
      if (disposed || state !== STATE_LOBBY) return false;

      ensureDomUi();
      setPromptVisible(false);
      savedSnapshot = captureSnapshot(snapshotOverride);
      setState(STATE_ENTERING);

      fadeOverlay(true, function () {
        if (disposed) return;

        // Pause outer WebGL rendering loop cleanly before booting lab iframe
        outerPaused = true;
        if (typeof ctx.onPauseOuter === 'function') {
          try {
            ctx.onPauseOuter(savedSnapshot);
          } catch (_err) {
            // Keep transition alive even if consumer hook throws
          }
        }
        if (typeof ctx.onEnterLab === 'function') {
          try {
            ctx.onEnterLab(savedSnapshot);
          } catch (_err) {
            // Ignore consumer error
          }
        }

        if (!hasDocument() || !ui.iframe || !ui.iframeWrap) {
          setState(STATE_IN_LAB);
          fadeOverlay(false);
          return;
        }

        var finished = false;
        var fallbackTimer = null;

        function finishEnter() {
          if (finished || disposed) return;
          finished = true;
          detachIframeLoadListener();
          if (fallbackTimer !== null) {
            clearTimeout(fallbackTimer);
            var idx = pendingTimers.indexOf(fallbackTimer);
            if (idx >= 0) pendingTimers.splice(idx, 1);
            fallbackTimer = null;
          }
          setState(STATE_IN_LAB);
          fadeOverlay(false);
        }

        detachIframeLoadListener();
        ui.iframeLoadHandler = function () {
          finishEnter();
        };
        ui.iframe.addEventListener('load', ui.iframeLoadHandler);

        ui.iframeWrap.style.display = 'block';
        ui.iframe.src = labUrl;

        fallbackTimer = scheduleTimer(finishEnter, loadFallbackTimeoutMs);
      });

      return true;
    }

    function exitLab() {
      if (disposed || state !== STATE_IN_LAB) return false;

      setState(STATE_EXITING);
      fadeOverlay(true, function () {
        if (disposed) return;

        detachIframeLoadListener();
        if (ui.iframeWrap) {
          ui.iframeWrap.style.display = 'none';
        }
        if (ui.iframe && unloadOnExit) {
          ui.iframe.src = 'about:blank';
        }

        // Restore outer building rendering and camera snapshot
        outerPaused = false;
        if (typeof ctx.onResumeOuter === 'function') {
          try {
            ctx.onResumeOuter(savedSnapshot);
          } catch (_err) {
            // Keep transition alive
          }
        }
        if (typeof ctx.onExitLab === 'function') {
          try {
            ctx.onExitLab(savedSnapshot);
          } catch (_err) {
            // Ignore consumer error
          }
        }

        // Prevent immediate re-entry bounce-back when standing at threshold
        requireStepAway = true;
        exitCooldownUntil = Date.now() + 1400;

        setState(STATE_LOBBY);
        fadeOverlay(false);
      });

      return true;
    }

    function isInLab() {
      return state === STATE_IN_LAB;
    }

    function isOuterPaused() {
      return outerPaused;
    }

    function getState() {
      return state;
    }

    // -------------------------------------------------------------------------
    // Update Loop: Sliding Doors + LED Glow + Proximity Prompt + Walk-Through
    // -------------------------------------------------------------------------
    function update(t, cameraPos) {
      if (disposed) return;

      var nowT = typeof t === 'number' && isFinite(t) ? t : 0;
      var dt = lastTime === null ? 0.016 : clamp(nowT - lastTime, 0, 0.1);
      lastTime = nowT;

      if (cameraPos) {
        var cam = normalizePos(cameraPos, { x: 0, y: 1.65, z: 0 });
        lastCameraPos = cam;
        var dx = cam.x - group.position.x;
        var dz = cam.z - group.position.z;
        lastDistance = Math.sqrt(dx * dx + dz * dz);
      }

      // Smooth sliding door animation (opens within 4.2m)
      var shouldOpen = state === STATE_LOBBY && lastDistance <= openDistance;
      var targetOpen = shouldOpen ? 1.0 : 0.0;
      var ease = 1.0 - Math.exp(-6.5 * dt);
      doorOpenAmount += (targetOpen - doorOpenAmount) * ease;
      if (Math.abs(targetOpen - doorOpenAmount) < 0.001) {
        doorOpenAmount = targetOpen;
      }

      var offset = doorOpenAmount * SLIDE_TRAVEL;
      leftDoor.position.x = leftDoor.userData.closedX - offset;
      rightDoor.position.x = rightDoor.userData.closedX + offset;

      // Subtle breathing LED emissive pulse
      var pulse = 0.5 + 0.5 * Math.sin(nowT * 2.8);
      matLed.emissiveIntensity = (shouldOpen ? 1.75 : 1.15) + pulse * 0.35;
      matLedFloor.emissiveIntensity = (shouldOpen ? 2.0 : 1.35) + pulse * 0.45;
      sensorBar.visible = true;

      // Reset step-away latch once player moves safely back from portal plane
      if (requireStepAway && lastDistance > enterDistance + 0.65) {
        requireStepAway = false;
      }

      // Proximity prompt visibility
      var showPrompt = state === STATE_LOBBY && lastDistance <= promptDistance;
      if (showPrompt && hasDocument() && !ui.mounted) {
        ensureDomUi();
      }
      setPromptVisible(showPrompt);

      // Walk-through automatic trigger inside 1.45m
      if (
        autoEnterOnWalkThrough &&
        state === STATE_LOBBY &&
        !requireStepAway &&
        Date.now() >= exitCooldownUntil &&
        lastDistance <= enterDistance
      ) {
        enterLab();
      }
    }

    // -------------------------------------------------------------------------
    // Keyboard Handler ('E' near door enters; 'Escape' in lab exits)
    // -------------------------------------------------------------------------
    function handleKeyDown(event) {
      if (disposed || !event) return false;
      var key = typeof event.key === 'string' ? event.key : '';
      var code = typeof event.code === 'string' ? event.code : '';

      if (key === 'Escape' || code === 'Escape') {
        if (state === STATE_IN_LAB) {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          return exitLab();
        }
        return false;
      }

      if (key === 'e' || key === 'E' || code === 'KeyE') {
        if (state === STATE_LOBBY && lastDistance <= promptDistance) {
          if (typeof event.preventDefault === 'function') event.preventDefault();
          return enterLab();
        }
        return false;
      }

      return false;
    }

    // Optional window keyboard wiring (disabled only if caller explicitly passes false)
    var attachedKeyListener = null;
    if (hasWindow() && ctx.attachWindowKeyListener !== false) {
      attachedKeyListener = function (ev) {
        handleKeyDown(ev);
      };
      window.addEventListener('keydown', attachedKeyListener);
    }

    // -------------------------------------------------------------------------
    // Clean Resource Disposal
    // -------------------------------------------------------------------------
    function dispose() {
      if (disposed) return;
      disposed = true;
      clearPendingTimers();
      detachIframeLoadListener();

      if (attachedKeyListener && hasWindow()) {
        window.removeEventListener('keydown', attachedKeyListener);
        attachedKeyListener = null;
      }

      if (ui.overlay && ui.overlay.parentNode) ui.overlay.parentNode.removeChild(ui.overlay);
      if (ui.iframeWrap && ui.iframeWrap.parentNode) ui.iframeWrap.parentNode.removeChild(ui.iframeWrap);
      if (ui.promptBtn && ui.promptBtn.parentNode) ui.promptBtn.parentNode.removeChild(ui.promptBtn);
      ui.overlay = null;
      ui.iframeWrap = null;
      ui.iframe = null;
      ui.returnBtn = null;
      ui.promptBtn = null;
      ui.mounted = false;

      ownedGeometries.forEach(function (g) {
        if (g && typeof g.dispose === 'function') g.dispose();
      });
      ownedMaterials.forEach(function (m) {
        if (m && typeof m.dispose === 'function') m.dispose();
      });
      ownedTextures.forEach(function (tx) {
        if (tx && typeof tx.dispose === 'function') tx.dispose();
      });
      ownedGeometries.length = 0;
      ownedMaterials.length = 0;
      ownedTextures.length = 0;
    }

    return {
      group: group,
      portalBounds: portalBounds,
      enterLab: enterLab,
      exitLab: exitLab,
      isInLab: isInLab,
      isOuterPaused: isOuterPaused,
      getState: getState,
      update: update,
      handleKeyDown: handleKeyDown,
      dispose: dispose
    };
  }

  return {
    createV10LobbyLabPortal: createV10LobbyLabPortal
  };
});
