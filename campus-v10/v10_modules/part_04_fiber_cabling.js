/**
 * part_04_fiber_cabling.js
 * Enterprise Lab Structured Cabling, Overhead Ladder Trays, Under-Desk Spines & Optical Pulse Beads
 *
 * Exports (UMD window.V10_06_CABLING + CommonJS module.exports):
 *   - createFiberRun(options)
 *   - createOverheadCableTray(options)
 *   - createLabCablingNetwork(options)
 *
 * Material Policy:
 *   Uses strictly MeshStandardMaterial and MeshBasicMaterial only.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root);
  } else {
    root.V10_06_CABLING = factory(root);
  }
})(
  typeof globalThis !== 'undefined'
    ? globalThis
    : (typeof window !== 'undefined' ? window : this),
  function (root) {
    'use strict';

    // Color-coded structured cabling palette
    var CABLE_TYPES = {
      OM3_OM4: {
        key: 'OM3_OM4',
        label: 'Aqua OM3/OM4 Multimode Fiber',
        color: 0x0EA5E9,
        pulseColor: 0x7DD3FC,
        emissive: 0x0369A1,
        emissiveIntensity: 0.22,
        radius: 0.014,
        tubularSegments: 64,
        radialSegments: 8,
        roughness: 0.36,
        metalness: 0.08,
        pulseSpeed: 0.22
      },
      OS2: {
        key: 'OS2',
        label: 'Yellow OS2 Single-Mode Fiber',
        color: 0xFACC15,
        pulseColor: 0xFEF08A,
        emissive: 0xA16207,
        emissiveIntensity: 0.20,
        radius: 0.011,
        tubularSegments: 64,
        radialSegments: 8,
        roughness: 0.34,
        metalness: 0.06,
        pulseSpeed: 0.29
      },
      CAT6A: {
        key: 'CAT6A',
        label: 'Royal Blue Management/Cat6A',
        color: 0x2563EB,
        pulseColor: 0x93C5FD,
        emissive: 0x1E3A8A,
        emissiveIntensity: 0.14,
        radius: 0.016,
        tubularSegments: 56,
        radialSegments: 8,
        roughness: 0.48,
        metalness: 0.05,
        pulseSpeed: 0.15
      },
      HA_UPLINK: {
        key: 'HA_UPLINK',
        label: 'Crimson Red HA/Firewall Uplink',
        color: 0xEF4444,
        pulseColor: 0xFCA5A5,
        emissive: 0x991B1B,
        emissiveIntensity: 0.24,
        radius: 0.013,
        tubularSegments: 56,
        radialSegments: 8,
        roughness: 0.35,
        metalness: 0.08,
        pulseSpeed: 0.26
      }
    };

    // Alias lookup helper for friendly type names
    function resolveCableSpec(typeOrColor) {
      if (typeof typeOrColor === 'string') {
        var norm = typeOrColor.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
        if (CABLE_TYPES[norm]) return CABLE_TYPES[norm];
        if (norm.indexOf('OM3') !== -1 || norm.indexOf('OM4') !== -1 || norm.indexOf('AQUA') !== -1 || norm.indexOf('MULTIMODE') !== -1) {
          return CABLE_TYPES.OM3_OM4;
        }
        if (norm.indexOf('OS2') !== -1 || norm.indexOf('YELLOW') !== -1 || norm.indexOf('SINGLE') !== -1) {
          return CABLE_TYPES.OS2;
        }
        if (norm.indexOf('CAT6') !== -1 || norm.indexOf('BLUE') !== -1 || norm.indexOf('MGMT') !== -1 || norm.indexOf('MANAGEMENT') !== -1) {
          return CABLE_TYPES.CAT6A;
        }
        if (norm.indexOf('HA') !== -1 || norm.indexOf('FIREWALL') !== -1 || norm.indexOf('RED') !== -1 || norm.indexOf('CRIMSON') !== -1) {
          return CABLE_TYPES.HA_UPLINK;
        }
      }
      if (typeof typeOrColor === 'number') {
        var keys = Object.keys(CABLE_TYPES);
        for (var i = 0; i < keys.length; i++) {
          if (CABLE_TYPES[keys[i]].color === typeOrColor) {
            return CABLE_TYPES[keys[i]];
          }
        }
      }
      return CABLE_TYPES.OM3_OM4;
    }

    function resolveThree(opts) {
      if (opts && opts.THREE) return opts.THREE;
      if (root && root.THREE) return root.THREE;
      if (typeof globalThis !== 'undefined' && globalThis.THREE) return globalThis.THREE;
      if (typeof require === 'function') {
        try {
          return require('three');
        } catch (_err) {
          // Ignore; caller must provide THREE in runtime environments without node_modules/three
        }
      }
      throw new Error('THREE instance not found. Pass { THREE } or load Three.js globally.');
    }

    function toVec3(THREE, p) {
      if (p instanceof THREE.Vector3) return p.clone();
      if (Array.isArray(p)) return new THREE.Vector3(p[0] || 0, p[1] || 0, p[2] || 0);
      if (p && typeof p === 'object') return new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0);
      return new THREE.Vector3(0, 0, 0);
    }

    function alignMeshToDirection(THREE, mesh, dir) {
      var up = new THREE.Vector3(0, 1, 0);
      var nDir = dir.clone().normalize();
      if (nDir.lengthSq() < 1e-6) return;
      mesh.quaternion.setFromUnitVectors(up, nDir);
    }

    function createDefaultMaterials(THREE) {
      return {
        steelRail: new THREE.MeshStandardMaterial({
          color: 0x9CA3AF,
          metalness: 0.78,
          roughness: 0.34
        }),
        steelRung: new THREE.MeshStandardMaterial({
          color: 0xB0B7C3,
          metalness: 0.74,
          roughness: 0.38
        }),
        steelHardware: new THREE.MeshStandardMaterial({
          color: 0x6B7280,
          metalness: 0.85,
          roughness: 0.28
        }),
        threadedRod: new THREE.MeshStandardMaterial({
          color: 0xD1D5DB,
          metalness: 0.88,
          roughness: 0.30
        }),
        spinePlastic: new THREE.MeshStandardMaterial({
          color: 0x1F2937,
          metalness: 0.12,
          roughness: 0.62
        }),
        spineRib: new THREE.MeshStandardMaterial({
          color: 0x374151,
          metalness: 0.18,
          roughness: 0.52
        }),
        grommetCollar: new THREE.MeshStandardMaterial({
          color: 0x4B5563,
          metalness: 0.68,
          roughness: 0.36
        }),
        grommetInsert: new THREE.MeshStandardMaterial({
          color: 0x111827,
          metalness: 0.05,
          roughness: 0.90
        }),
        tieWrap: new THREE.MeshStandardMaterial({
          color: 0x111827,
          metalness: 0.10,
          roughness: 0.75
        }),
        connectorBoot: new THREE.MeshStandardMaterial({
          color: 0xE5E7EB,
          metalness: 0.25,
          roughness: 0.45
        }),
        cables: {
          OM3_OM4: new THREE.MeshStandardMaterial({
            color: CABLE_TYPES.OM3_OM4.color,
            emissive: CABLE_TYPES.OM3_OM4.emissive,
            emissiveIntensity: CABLE_TYPES.OM3_OM4.emissiveIntensity,
            roughness: CABLE_TYPES.OM3_OM4.roughness,
            metalness: CABLE_TYPES.OM3_OM4.metalness
          }),
          OS2: new THREE.MeshStandardMaterial({
            color: CABLE_TYPES.OS2.color,
            emissive: CABLE_TYPES.OS2.emissive,
            emissiveIntensity: CABLE_TYPES.OS2.emissiveIntensity,
            roughness: CABLE_TYPES.OS2.roughness,
            metalness: CABLE_TYPES.OS2.metalness
          }),
          CAT6A: new THREE.MeshStandardMaterial({
            color: CABLE_TYPES.CAT6A.color,
            emissive: CABLE_TYPES.CAT6A.emissive,
            emissiveIntensity: CABLE_TYPES.CAT6A.emissiveIntensity,
            roughness: CABLE_TYPES.CAT6A.roughness,
            metalness: CABLE_TYPES.CAT6A.metalness
          }),
          HA_UPLINK: new THREE.MeshStandardMaterial({
            color: CABLE_TYPES.HA_UPLINK.color,
            emissive: CABLE_TYPES.HA_UPLINK.emissive,
            emissiveIntensity: CABLE_TYPES.HA_UPLINK.emissiveIntensity,
            roughness: CABLE_TYPES.HA_UPLINK.roughness,
            metalness: CABLE_TYPES.HA_UPLINK.metalness
          })
        }
      };
    }

    /**
     * createFiberRun(options)
     * Builds a smooth color-coded fiber optic or Cat6A structured cable run using
     * THREE.TubeGeometry along THREE.CatmullRomCurve3.
     *
     * Options:
     *   points: Array of [x,y,z] | {x,y,z} | THREE.Vector3 (min 2 points)
     *   type: 'OM3_OM4' | 'OS2' | 'CAT6A' | 'HA_UPLINK' (or color hex)
     *   color: optional override hex color
     *   radius: optional override tube radius
     *   tubularSegments: optional override segment count
     *   radialSegments: optional override radial segments
     *   tension: CatmullRomCurve3 tension (default 0.35)
     *   curveType: 'catmullrom' | 'centripetal' | 'chordal' (default 'catmullrom')
     *   withConnectors: boolean (default true)
     *   tieSpacing: spacing in meters for velcro tie wraps (0 to disable)
     *   materials: optional shared material cache
     *   name: optional group name
     *   THREE: optional Three.js namespace
     */
    function createFiberRun(options) {
      var opts = options || {};
      var THREE = resolveThree(opts);
      var spec = resolveCableSpec(opts.type !== undefined ? opts.type : opts.color);
      var color = opts.color !== undefined ? opts.color : spec.color;
      var radius = opts.radius !== undefined ? opts.radius : spec.radius;
      var tubularSegments = opts.tubularSegments !== undefined ? opts.tubularSegments : spec.tubularSegments;
      var radialSegments = opts.radialSegments !== undefined ? opts.radialSegments : spec.radialSegments;
      var curveType = opts.curveType || 'catmullrom';
      var tension = opts.tension !== undefined ? opts.tension : 0.35;
      var withConnectors = opts.withConnectors !== false;
      var tieSpacing = opts.tieSpacing !== undefined ? opts.tieSpacing : 0;

      var rawPoints = opts.points || [[0, 3.0, 0], [2, 3.0, 0]];
      var vecPoints = [];
      for (var i = 0; i < rawPoints.length; i++) {
        vecPoints.push(toVec3(THREE, rawPoints[i]));
      }
      if (vecPoints.length < 2) {
        vecPoints.push(vecPoints[0] ? vecPoints[0].clone().add(new THREE.Vector3(1, 0, 0)) : new THREE.Vector3(1, 0, 0));
      }

      var curve = new THREE.CatmullRomCurve3(vecPoints, false, curveType, tension);
      var length = curve.getLength();
      var group = new THREE.Group();
      group.name = opts.name || ('fiber_run_' + spec.key.toLowerCase());

      var sharedMats = opts.materials;
      var material;
      if (sharedMats && sharedMats.cables && sharedMats.cables[spec.key] && opts.color === undefined) {
        material = sharedMats.cables[spec.key];
      } else {
        material = new THREE.MeshStandardMaterial({
          color: color,
          emissive: spec.emissive,
          emissiveIntensity: spec.emissiveIntensity,
          roughness: spec.roughness,
          metalness: spec.metalness
        });
      }

      var tubeGeo = new THREE.TubeGeometry(curve, Math.max(8, tubularSegments), radius, Math.max(6, radialSegments), false);
      var mesh = new THREE.Mesh(tubeGeo, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = group.name + '_tube';
      group.add(mesh);

      // Subtle strain-relief boots at start & end terminations
      if (withConnectors) {
        var bootMat = (sharedMats && sharedMats.connectorBoot) || new THREE.MeshStandardMaterial({
          color: 0xE5E7EB,
          metalness: 0.25,
          roughness: 0.45
        });
        var bootGeo = new THREE.CylinderGeometry(radius * 1.48, radius * 1.28, radius * 4.2, 8);
        var endPositions = [0, 1];
        for (var e = 0; e < endPositions.length; e++) {
          var u = endPositions[e];
          var pt = curve.getPointAt(u);
          var tan = curve.getTangentAt(u);
          var boot = new THREE.Mesh(bootGeo, bootMat);
          boot.position.copy(pt);
          alignMeshToDirection(THREE, boot, tan);
          group.add(boot);
        }
      }

      // Optional velcro/zip tie wraps along the cable run
      if (tieSpacing > 0 && length > tieSpacing * 1.2) {
        var tieMat = (sharedMats && sharedMats.tieWrap) || new THREE.MeshStandardMaterial({
          color: 0x111827,
          metalness: 0.1,
          roughness: 0.75
        });
        var tieGeo = new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, 0.018, 8);
        var count = Math.floor(length / tieSpacing);
        for (var t = 1; t < count; t++) {
          var ut = t / count;
          var pTie = curve.getPointAt(ut);
          var tanTie = curve.getTangentAt(ut);
          var tie = new THREE.Mesh(tieGeo, tieMat);
          tie.position.copy(pTie);
          alignMeshToDirection(THREE, tie, tanTie);
          group.add(tie);
        }
      }

      return {
        group: group,
        mesh: mesh,
        curve: curve,
        length: length,
        type: spec.key,
        color: color,
        radius: radius,
        material: material
      };
    }

    /**
     * createOverheadCableTray(options)
     * Builds a galvanized steel overhead cable ladder tray consisting of:
     *   - C-channel side rails (web + upper & lower return flanges)
     *   - Evenly spaced tubular/box cross rungs
     *   - Threaded suspension rods hanging from ceilingY down to trayY
     *   - Ceiling anchor plates, hex nuts, and lower clevis hanger brackets
     *
     * Options:
     *   start: [x, z] or [x, y, z]
     *   end: [x, z] or [x, y, z]
     *   (or length + center + rotationY)
     *   trayY: tray floor elevation in meters (default 3.12)
     *   ceilingY: ceiling slab elevation in meters (default 3.85)
     *   width: tray inner width in meters (default 0.36)
     *   railHeight: side rail height in meters (default 0.085)
     *   rungSpacing: cross rung spacing in meters (default 0.34)
     *   rodSpacing: suspension rod pair interval in meters (default 2.0)
     *   withRods: boolean (default true)
     *   materials: optional shared material cache
     *   name: optional group name
     *   THREE: optional Three.js namespace
     */
    function createOverheadCableTray(options) {
      var opts = options || {};
      var THREE = resolveThree(opts);
      var sharedMats = opts.materials || createDefaultMaterials(THREE);

      var trayY = opts.trayY !== undefined ? opts.trayY : 3.12;
      var ceilingY = opts.ceilingY !== undefined ? opts.ceilingY : 3.85;
      var width = opts.width !== undefined ? opts.width : 0.36;
      var railHeight = opts.railHeight !== undefined ? opts.railHeight : 0.085;
      var railThick = 0.014;
      var flangeWidth = 0.028;
      var flangeThick = 0.008;
      var rungSpacing = opts.rungSpacing !== undefined ? opts.rungSpacing : 0.34;
      var rodSpacing = opts.rodSpacing !== undefined ? opts.rodSpacing : 2.0;
      var withRods = opts.withRods !== false;

      var centerX = 0;
      var centerZ = 0;
      var length = opts.length !== undefined ? opts.length : 4.0;
      var rotY = opts.rotationY !== undefined ? opts.rotationY : 0;

      if (opts.start && opts.end) {
        var sx = opts.start[0];
        var sz = opts.start.length === 3 ? opts.start[2] : opts.start[1];
        var ex = opts.end[0];
        var ez = opts.end.length === 3 ? opts.end[2] : opts.end[1];
        if (opts.start.length === 3 && opts.trayY === undefined) {
          trayY = opts.start[1];
        }
        var dx = ex - sx;
        var dz = ez - sz;
        length = Math.max(0.4, Math.sqrt(dx * dx + dz * dz));
        centerX = (sx + ex) * 0.5;
        centerZ = (sz + ez) * 0.5;
        rotY = -Math.atan2(dz, dx);
      } else if (opts.center) {
        centerX = opts.center[0] || 0;
        if (opts.center.length === 3) {
          trayY = opts.trayY !== undefined ? opts.trayY : opts.center[1];
          centerZ = opts.center[2] || 0;
        } else {
          centerZ = opts.center[1] || 0;
        }
      }

      var group = new THREE.Group();
      group.name = opts.name || 'overhead_cable_tray';
      group.position.set(centerX, trayY, centerZ);
      group.rotation.y = rotY;

      var halfW = width * 0.5;
      var webGeo = new THREE.BoxGeometry(length, railHeight, railThick);
      var flangeGeo = new THREE.BoxGeometry(length, flangeThick, flangeWidth);

      // Left & right C-channel galvanized steel side rails
      var sides = [-1, 1];
      for (var s = 0; s < sides.length; s++) {
        var side = sides[s];
        var zPos = side * halfW;

        var web = new THREE.Mesh(webGeo, sharedMats.steelRail);
        web.position.set(0, railHeight * 0.5, zPos);
        web.castShadow = true;
        web.receiveShadow = true;
        group.add(web);

        var topFlange = new THREE.Mesh(flangeGeo, sharedMats.steelRail);
        topFlange.position.set(0, railHeight - flangeThick * 0.5, zPos - side * (flangeWidth * 0.5 - railThick * 0.5));
        group.add(topFlange);

        var botFlange = new THREE.Mesh(flangeGeo, sharedMats.steelRail);
        botFlange.position.set(0, flangeThick * 0.5, zPos - side * (flangeWidth * 0.5 - railThick * 0.5));
        group.add(botFlange);
      }

      // Cross ladder rungs
      var rungCount = Math.max(2, Math.floor(length / rungSpacing));
      var rungGeo = new THREE.BoxGeometry(0.022, 0.014, width - railThick * 0.5);
      for (var r = 0; r <= rungCount; r++) {
        var xRung = -length * 0.5 + (r / rungCount) * length;
        var rung = new THREE.Mesh(rungGeo, sharedMats.steelRung);
        rung.position.set(xRung, 0.012, 0);
        rung.receiveShadow = true;
        group.add(rung);
      }

      // Threaded suspension rods hanging from ceiling down to tray support brackets
      var rodCount = 0;
      var dropHeight = Math.max(0.12, ceilingY - trayY);
      if (withRods) {
        var pairCount = Math.max(2, Math.ceil(length / rodSpacing) + 1);
        var rodRadius = 0.0065;
        var rodGeo = new THREE.CylinderGeometry(rodRadius, rodRadius, dropHeight, 8);
        var anchorGeo = new THREE.BoxGeometry(0.075, 0.012, 0.075);
        var nutGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.012, 6);
        var bracketGeo = new THREE.BoxGeometry(0.044, 0.026, width + 0.09);

        var margin = Math.min(0.28, length * 0.12);
        var span = Math.max(0.2, length - margin * 2);

        for (var p = 0; p < pairCount; p++) {
          var frac = pairCount === 1 ? 0.5 : p / (pairCount - 1);
          var xRod = -span * 0.5 + frac * span;

          // Under-tray trapeze support crossbar
          var bracket = new THREE.Mesh(bracketGeo, sharedMats.steelHardware);
          bracket.position.set(xRod, -0.013, 0);
          group.add(bracket);

          for (var rs = 0; rs < sides.length; rs++) {
            var zRod = sides[rs] * (halfW + 0.028);

            // Threaded steel drop rod
            var rod = new THREE.Mesh(rodGeo, sharedMats.threadedRod);
            rod.position.set(xRod, dropHeight * 0.5, zRod);
            group.add(rod);

            // Ceiling anchor plate
            var plate = new THREE.Mesh(anchorGeo, sharedMats.steelHardware);
            plate.position.set(xRod, dropHeight - 0.006, zRod);
            group.add(plate);

            // Upper hex nut & washer at ceiling
            var topNut = new THREE.Mesh(nutGeo, sharedMats.steelHardware);
            topNut.position.set(xRod, dropHeight - 0.018, zRod);
            group.add(topNut);

            // Lower hex nut locking the trapeze bracket
            var botNut = new THREE.Mesh(nutGeo, sharedMats.steelHardware);
            botNut.position.set(xRod, -0.030, zRod);
            group.add(botNut);

            rodCount++;
          }
        }
      }

      return {
        group: group,
        length: length,
        width: width,
        height: railHeight,
        trayY: trayY,
        ceilingY: ceilingY,
        rodCount: rodCount,
        rungCount: rungCount + 1
      };
    }

    /**
     * Internal helper: articulated under-desk cable spine management drop
     * ending at a beveled floor grommet collar.
     */
    function createCableSpineDrop(THREE, sharedMats, opts) {
      var x = opts.x || 0;
      var z = opts.z || 0;
      var topY = opts.topY !== undefined ? opts.topY : 0.74;
      var floorY = opts.floorY !== undefined ? opts.floorY : 0.0;
      var height = Math.max(0.25, topY - floorY);

      var group = new THREE.Group();
      group.name = opts.name || 'cable_spine_drop';
      group.position.set(x, floorY, z);

      // Internal dark conduit core holding structured cables
      var coreGeo = new THREE.CylinderGeometry(0.022, 0.022, height, 10);
      var core = new THREE.Mesh(coreGeo, sharedMats.spinePlastic);
      core.position.y = height * 0.5;
      core.castShadow = true;
      group.add(core);

      // Articulated spine vertebrae segments
      var segStep = 0.068;
      var segCount = Math.max(4, Math.floor(height / segStep));
      var vertebraGeo = new THREE.BoxGeometry(0.072, 0.026, 0.046);
      for (var i = 1; i < segCount; i++) {
        var ySeg = (i / segCount) * height;
        var vertebra = new THREE.Mesh(vertebraGeo, sharedMats.spineRib);
        // Subtle S-curve sway for realistic cable spine drape
        var sway = Math.sin((i / segCount) * Math.PI * 1.15) * 0.028;
        vertebra.position.set(sway, ySeg, 0);
        vertebra.rotation.y = (i % 2 === 0 ? 0.04 : -0.04);
        vertebra.castShadow = true;
        group.add(vertebra);
      }

      // Under-desk mounting flange
      var deskMountGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.022, 16);
      var deskMount = new THREE.Mesh(deskMountGeo, sharedMats.grommetCollar);
      deskMount.position.y = height - 0.011;
      group.add(deskMount);

      // Floor grommet collar (outer metallic bevel + dark inner brush ring)
      var grommetOuterGeo = new THREE.CylinderGeometry(0.078, 0.094, 0.022, 20);
      var grommetOuter = new THREE.Mesh(grommetOuterGeo, sharedMats.grommetCollar);
      grommetOuter.position.y = 0.011;
      grommetOuter.receiveShadow = true;
      group.add(grommetOuter);

      var grommetRingGeo = new THREE.TorusGeometry(0.062, 0.009, 8, 20);
      var grommetRing = new THREE.Mesh(grommetRingGeo, sharedMats.steelHardware);
      grommetRing.rotation.x = Math.PI * 0.5;
      grommetRing.position.y = 0.022;
      group.add(grommetRing);

      var grommetInnerGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16);
      var grommetInner = new THREE.Mesh(grommetInnerGeo, sharedMats.grommetInsert);
      grommetInner.position.y = 0.012;
      group.add(grommetInner);

      return {
        group: group,
        height: height,
        segmentCount: segCount - 1
      };
    }

    /**
     * createLabCablingNetwork(options)
     * Builds the complete overhead ladder tray grid, color-coded fiber & Cat6A runs,
     * under-desk cable spine management drops, floor grommet collars, and animated
     * optical data pulse beads.
     *
     * Returns: { group, pulses, update(t), stats }
     */
    function createLabCablingNetwork(options) {
      var opts = options || {};
      var THREE = resolveThree(opts);
      var mats = createDefaultMaterials(THREE);

      var ceilingY = opts.ceilingY !== undefined ? opts.ceilingY : 3.85;
      var trayY = opts.trayY !== undefined ? opts.trayY : 3.12;
      var rackTopY = opts.rackTopY !== undefined ? opts.rackTopY : 2.28;
      var deskTopY = opts.deskTopY !== undefined ? opts.deskTopY : 0.74;
      var floorY = opts.floorY !== undefined ? opts.floorY : 0.0;
      var pulseScale = opts.pulseScale !== undefined ? opts.pulseScale : 1.0;

      var group = new THREE.Group();
      group.name = 'lab_cabling_network';

      var traysGroup = new THREE.Group();
      traysGroup.name = 'overhead_ladder_trays';
      var runsGroup = new THREE.Group();
      runsGroup.name = 'structured_cable_runs';
      var dropsGroup = new THREE.Group();
      dropsGroup.name = 'under_desk_spines_and_grommets';
      var pulsesGroup = new THREE.Group();
      pulsesGroup.name = 'optical_pulse_beads';

      group.add(traysGroup);
      group.add(runsGroup);
      group.add(dropsGroup);
      group.add(pulsesGroup);

      var trays = [];
      var runs = [];
      var pulses = [];
      var spines = [];
      var grommetCount = 0;

      function addTray(cfg) {
        var t = createOverheadCableTray({
          THREE: THREE,
          materials: mats,
          start: cfg.start,
          end: cfg.end,
          trayY: cfg.trayY !== undefined ? cfg.trayY : trayY,
          ceilingY: ceilingY,
          width: cfg.width || 0.36,
          rodSpacing: cfg.rodSpacing || 2.1,
          rungSpacing: cfg.rungSpacing || 0.34,
          name: cfg.name
        });
        trays.push(t);
        traysGroup.add(t.group);
        return t;
      }

      function addRun(cfg) {
        var r = createFiberRun({
          THREE: THREE,
          materials: mats,
          type: cfg.type,
          points: cfg.points,
          radius: cfg.radius,
          tension: cfg.tension !== undefined ? cfg.tension : 0.28,
          tieSpacing: cfg.tieSpacing !== undefined ? cfg.tieSpacing : 1.8,
          name: cfg.name
        });
        runs.push(r);
        runsGroup.add(r.group);
        return r;
      }

      // Reusable geometries for animated optical data pulse beads (MeshBasicMaterial only)
      var beadGeo = new THREE.SphereGeometry(0.024 * pulseScale, 12, 10);
      var haloGeo = new THREE.SphereGeometry(0.044 * pulseScale, 12, 10);
      var pulseMatCache = {};

      function getPulseMaterials(colorHex) {
        if (!pulseMatCache[colorHex]) {
          pulseMatCache[colorHex] = {
            core: new THREE.MeshBasicMaterial({
              color: colorHex
            }),
            halo: new THREE.MeshBasicMaterial({
              color: colorHex,
              transparent: true,
              opacity: 0.32,
              depthWrite: false
            })
          };
        }
        return pulseMatCache[colorHex];
      }

      function addPulsesForRun(run, count, speedOverride) {
        var spec = resolveCableSpec(run.type);
        var pMats = getPulseMaterials(spec.pulseColor);
        var speed = speedOverride !== undefined ? speedOverride : spec.pulseSpeed;
        for (var i = 0; i < count; i++) {
          var beadGroup = new THREE.Group();
          beadGroup.name = 'pulse_' + run.type.toLowerCase() + '_' + pulses.length;

          var core = new THREE.Mesh(beadGeo, pMats.core);
          var halo = new THREE.Mesh(haloGeo, pMats.halo);
          beadGroup.add(core);
          beadGroup.add(halo);
          pulsesGroup.add(beadGroup);

          pulses.push({
            mesh: beadGroup,
            curve: run.curve,
            speed: speed,
            phase: i / Math.max(1, count),
            type: run.type,
            color: spec.pulseColor
          });
        }
      }

      // ---------------------------------------------------------------
      // 1. Galvanized steel overhead cable ladder tray topology
      // ---------------------------------------------------------------
      var backZ = -3.4;
      var frontZ = 3.2;
      var westX = -3.6;
      var eastX = 3.6;

      // Main East-West spine tray above server racks
      addTray({ name: 'tray_rack_spine_ew', start: [-5.6, backZ], end: [5.6, backZ], width: 0.44, rodSpacing: 2.2 });
      // West workstation feeder tray (North-South)
      addTray({ name: 'tray_row_west_ns', start: [westX, backZ], end: [westX, frontZ + 0.45], width: 0.34, rodSpacing: 2.1 });
      // East workstation feeder tray (North-South)
      addTray({ name: 'tray_row_east_ns', start: [eastX, backZ], end: [eastX, frontZ + 0.45], width: 0.34, rodSpacing: 2.1 });
      // Front cross-tie bridge tray closing the loop
      addTray({ name: 'tray_front_bridge_ew', start: [westX, frontZ], end: [eastX, frontZ], width: 0.28, rodSpacing: 2.4 });

      // Rack drop anchor coordinates (Core, Distribution, HA/Firewall)
      var racks = opts.racks || [
        { name: 'rack_core_01', x: -2.0, z: -3.55 },
        { name: 'rack_dist_02', x: 0.0, z: -3.55 },
        { name: 'rack_ha_fw_03', x: 2.0, z: -3.55 }
      ];

      // Workstation desk drop coordinates (under-desk spine + floor grommet collar)
      var deskDrops = opts.deskDrops || [
        { name: 'west_row_1', x: westX, z: -1.35 },
        { name: 'west_row_2', x: westX, z: 0.85 },
        { name: 'west_row_3', x: westX, z: 2.85 },
        { name: 'east_row_1', x: eastX, z: -1.35 },
        { name: 'east_row_2', x: eastX, z: 0.85 },
        { name: 'east_row_3', x: eastX, z: 2.85 }
      ];

      var yAqua = trayY + 0.044;
      var yYellow = trayY + 0.062;
      var yBlue = trayY + 0.036;
      var yRed = trayY + 0.056;

      // ---------------------------------------------------------------
      // 2. Color-coded Fiber Optic & Cat6A Structured Cabling Runs
      // ---------------------------------------------------------------

      // (A) Aqua OM3/OM4 Multimode Fiber (0x0EA5E9)
      var omWestRun = addRun({
        name: 'fiber_om4_core_to_west_row',
        type: 'OM3_OM4',
        points: [
          [racks[0].x - 0.12, rackTopY, racks[0].z],
          [racks[0].x - 0.12, yAqua + 0.08, backZ - 0.10],
          [westX - 0.09, yAqua, backZ - 0.10],
          [westX - 0.09, yAqua, 0.85],
          [westX - 0.09, yAqua, deskDrops[2].z],
          [westX - 0.09, deskTopY + 0.06, deskDrops[2].z]
        ]
      });
      addPulsesForRun(omWestRun, 3, 0.22);

      var omEastRun = addRun({
        name: 'fiber_om4_core_to_east_row',
        type: 'OM3_OM4',
        points: [
          [racks[1].x - 0.08, rackTopY, racks[1].z],
          [racks[1].x - 0.08, yAqua + 0.07, backZ - 0.08],
          [eastX - 0.08, yAqua, backZ - 0.08],
          [eastX - 0.08, yAqua, 0.85],
          [eastX - 0.08, yAqua, deskDrops[5].z],
          [eastX - 0.08, deskTopY + 0.06, deskDrops[5].z]
        ]
      });
      addPulsesForRun(omEastRun, 3, 0.20);

      // (B) Yellow OS2 Single-Mode Fiber (0xFACC15)
      var os2Backbone = addRun({
        name: 'fiber_os2_campus_backbone',
        type: 'OS2',
        points: [
          [-5.45, yYellow, backZ - 0.02],
          [-2.0, yYellow, backZ - 0.02],
          [0.0, yYellow, backZ - 0.02],
          [2.0, yYellow, backZ - 0.02],
          [5.45, yYellow, backZ - 0.02]
        ]
      });
      addPulsesForRun(os2Backbone, 3, 0.29);

      var os2Loop = addRun({
        name: 'fiber_os2_front_redundancy_ring',
        type: 'OS2',
        points: [
          [racks[0].x + 0.04, rackTopY, racks[0].z],
          [racks[0].x + 0.04, yYellow + 0.05, backZ + 0.02],
          [westX - 0.02, yYellow, backZ + 0.02],
          [westX - 0.02, yYellow, frontZ],
          [0.0, yYellow, frontZ - 0.03],
          [eastX - 0.02, yYellow, frontZ],
          [eastX - 0.02, yYellow, backZ + 0.02],
          [racks[2].x + 0.04, yYellow + 0.05, backZ + 0.02],
          [racks[2].x + 0.04, rackTopY, racks[2].z]
        ]
      });
      addPulsesForRun(os2Loop, 4, 0.26);

      // (C) Royal Blue Management / Cat6A (0x2563EB)
      for (var d = 0; d < deskDrops.length; d++) {
        var drop = deskDrops[d];
        var isWest = drop.x < 0;
        var laneOffset = isWest ? 0.08 : -0.08;
        var srcRack = isWest ? racks[0] : racks[1];
        var catRun = addRun({
          name: 'cat6a_mgmt_' + drop.name,
          type: 'CAT6A',
          tieSpacing: 1.5,
          points: [
            [srcRack.x + (isWest ? 0.14 : 0.10), rackTopY, srcRack.z],
            [srcRack.x + (isWest ? 0.14 : 0.10), yBlue + 0.04, backZ + 0.12],
            [drop.x + laneOffset, yBlue, backZ + 0.12],
            [drop.x + laneOffset, yBlue, drop.z],
            [drop.x + laneOffset * 0.6, deskTopY + 0.06, drop.z]
          ]
        });
        if (d % 2 === 0) {
          addPulsesForRun(catRun, 1, 0.14);
        }
      }

      // (D) Crimson Red HA / Firewall Uplink (0xEF4444)
      var haCrossLink = addRun({
        name: 'fiber_ha_firewall_core_uplink',
        type: 'HA_UPLINK',
        points: [
          [racks[0].x + 0.22, rackTopY, racks[0].z],
          [racks[0].x + 0.22, yRed + 0.06, backZ + 0.06],
          [racks[1].x, yRed, backZ + 0.06],
          [racks[2].x - 0.14, yRed + 0.06, backZ + 0.06],
          [racks[2].x - 0.14, rackTopY, racks[2].z]
        ]
      });
      addPulsesForRun(haCrossLink, 2, 0.28);

      var haBridgeUplink = addRun({
        name: 'fiber_ha_secondary_uplink',
        type: 'HA_UPLINK',
        points: [
          [racks[2].x + 0.14, rackTopY, racks[2].z],
          [racks[2].x + 0.14, yRed + 0.06, backZ + 0.08],
          [eastX + 0.09, yRed, backZ + 0.08],
          [eastX + 0.09, yRed, frontZ + 0.05],
          [0.0, yRed, frontZ + 0.05],
          [westX + 0.09, yRed, frontZ + 0.05],
          [westX + 0.09, yRed, deskDrops[1].z],
          [westX + 0.09, deskTopY + 0.06, deskDrops[1].z]
        ]
      });
      addPulsesForRun(haBridgeUplink, 3, 0.25);

      // ---------------------------------------------------------------
      // 3. Under-Desk Cable Spine Management Drops + Floor Grommet Collars
      // ---------------------------------------------------------------
      for (var s = 0; s < deskDrops.length; s++) {
        var spDrop = deskDrops[s];
        var spine = createCableSpineDrop(THREE, mats, {
          name: 'spine_' + spDrop.name,
          x: spDrop.x,
          z: spDrop.z,
          topY: deskTopY,
          floorY: floorY
        });
        spines.push(spine);
        dropsGroup.add(spine.group);
        grommetCount++;
      }

      // ---------------------------------------------------------------
      // 4. Smooth Animation Update Hook for Optical Pulse Beads
      // ---------------------------------------------------------------
      var tmpPos = new THREE.Vector3();
      function update(t) {
        var time = typeof t === 'number' && isFinite(t) ? t : 0;
        for (var i = 0; i < pulses.length; i++) {
          var p = pulses[i];
          var u = ((time * p.speed + p.phase) % 1 + 1) % 1;
          p.curve.getPointAt(u, tmpPos);
          p.mesh.position.copy(tmpPos);
        }
      }

      // Position beads cleanly at t = 0
      update(0);

      // Gather structured statistics
      var byType = {
        OM3_OM4: 0,
        OS2: 0,
        CAT6A: 0,
        HA_UPLINK: 0
      };
      var totalLength = 0;
      for (var ri = 0; ri < runs.length; ri++) {
        totalLength += runs[ri].length;
        if (byType[runs[ri].type] !== undefined) {
          byType[runs[ri].type]++;
        }
      }

      var meshCount = 0;
      group.traverse(function (obj) {
        if (obj.isMesh) meshCount++;
      });

      var stats = {
        trayCount: trays.length,
        runCount: runs.length,
        spineCount: spines.length,
        grommetCount: grommetCount,
        pulseCount: pulses.length,
        totalLengthMeters: Math.round(totalLength * 100) / 100,
        byType: byType,
        meshCount: meshCount
      };

      return {
        group: group,
        pulses: pulses,
        update: update,
        stats: stats
      };
    }

    return {
      CABLE_TYPES: CABLE_TYPES,
      createFiberRun: createFiberRun,
      createOverheadCableTray: createOverheadCableTray,
      createLabCablingNetwork: createLabCablingNetwork
    };
  }
);
