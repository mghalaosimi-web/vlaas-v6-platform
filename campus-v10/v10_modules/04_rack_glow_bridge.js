/**
 * AlManar Grand Lab v10.07 — Part 04: Rack Glow Bridge
 *
 * Links the 8 k3s cluster nodes/racks (mcst-rack-01 .. mcst-rack-08) and their
 * Pod states to emissive glow LEDs on the 8 server racks in the Three.js scene.
 *
 * Pure ES6+, zero external dependencies. Works in Browser & Node.js (CommonJS).
 * Strict perf contract:
 *  - Only uses existing materials / MeshStandardMaterial / MeshBasicMaterial.
 *  - Zero per-frame object allocations inside update(snapshot, elapsedSec).
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.V10_07_RACK_GLOW = api;
  } else if (root && typeof root === 'object') {
    root.V10_07_RACK_GLOW = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RACK_COUNT = 8;
  const TWO_PI = Math.PI * 2;

  const NODE_NAMES = [
    'mcst-rack-01',
    'mcst-rack-02',
    'mcst-rack-03',
    'mcst-rack-04',
    'mcst-rack-05',
    'mcst-rack-06',
    'mcst-rack-07',
    'mcst-rack-08',
  ];

  // Keywords checked against object names and userData strings.
  const DISCOVERY_KEYWORDS = ['mcst-rack', 'rack', 'server', 'cabinet', 'node'];

  // State palette (canonical hex + precomputed normalized RGB 0..1).
  const STATE_PALETTE = {
    idle: {
      hex: '#0B2545',
      r: 0x0b / 255,
      g: 0x25 / 255,
      b: 0x45 / 255,
      baseIntensity: 0.18,
    },
    runningCyan: {
      hex: '#0EA5E9',
      r: 0x0e / 255,
      g: 0xa5 / 255,
      b: 0xe9 / 255,
      minIntensity: 0.55,
      maxIntensity: 1.35,
    },
    runningEmerald: {
      hex: '#10B981',
      r: 0x10 / 255,
      g: 0xb9 / 255,
      b: 0x81 / 255,
      minIntensity: 0.55,
      maxIntensity: 1.35,
    },
    pending: {
      hex: '#F59E0B',
      r: 0xf5 / 255,
      g: 0x9e / 255,
      b: 0x0b / 255,
      freqHz: 1.8,
      minIntensity: 0.25,
      maxIntensity: 1.45,
    },
    terminating: {
      hex: '#F97316',
      r: 0xf9 / 255,
      g: 0x73 / 255,
      b: 0x16 / 255,
      freqHz: 0.9,
      minIntensity: 0.20,
      maxIntensity: 1.15,
    },
    error: {
      hex: '#EF4444',
      r: 0xef / 255,
      g: 0x44 / 255,
      b: 0x44 / 255,
      freqHz: 3.5,
      minIntensity: 0.12,
      maxIntensity: 1.95,
    },
  };

  // Numeric severity codes for allocation-free dominant state reduction.
  const SEV_IDLE = 0;
  const SEV_RUNNING = 1;
  const SEV_TERMINATING = 2;
  const SEV_PENDING = 3;
  const SEV_ERROR = 4;

  const SEV_TO_NAME = ['idle', 'running', 'terminating', 'pending', 'error'];

  function containsKeyword(str) {
    if (typeof str !== 'string' || str.length === 0) return false;
    const lower = str.toLowerCase();
    for (let i = 0; i < DISCOVERY_KEYWORDS.length; i++) {
      if (lower.indexOf(DISCOVERY_KEYWORDS[i]) !== -1) return true;
    }
    return false;
  }

  function extractRackNumber(str) {
    if (typeof str !== 'string' || str.length === 0) return -1;
    // Match patterns like mcst-rack-01, RACK-08, rack_3, node-05, Rack 4
    const m = /(?:mcst[-_]?rack|rack|server|cabinet|node)[-_.\s]*0?([1-8])(?![0-9])/i.exec(str);
    if (!m) return -1;
    return parseInt(m[1], 10) - 1;
  }

  function matchesDiscoveryTarget(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (containsKeyword(obj.name)) return true;
    const ud = obj.userData;
    if (ud && typeof ud === 'object') {
      if (containsKeyword(ud.name)) return true;
      if (containsKeyword(ud.id)) return true;
      if (containsKeyword(ud.nodeName)) return true;
      if (containsKeyword(ud.rackId)) return true;
      if (containsKeyword(ud.role)) return true;
      if (containsKeyword(ud.type)) return true;
      if (containsKeyword(ud.category)) return true;
      if (typeof ud.rackIndex === 'number' && ud.rackIndex >= 0 && ud.rackIndex < RACK_COUNT) {
        return true;
      }
    }
    return false;
  }

  function getObjectRackHint(obj) {
    const ud = obj.userData;
    if (ud && typeof ud === 'object') {
      if (typeof ud.rackIndex === 'number' && ud.rackIndex >= 0 && ud.rackIndex < RACK_COUNT) {
        return ud.rackIndex;
      }
      let idx = extractRackNumber(ud.nodeName);
      if (idx >= 0) return idx;
      idx = extractRackNumber(ud.rackId);
      if (idx >= 0) return idx;
      idx = extractRackNumber(ud.id);
      if (idx >= 0) return idx;
      idx = extractRackNumber(ud.name);
      if (idx >= 0) return idx;
    }
    return extractRackNumber(obj.name);
  }

  function isMaterialEmissiveCapable(mat) {
    return (
      mat &&
      typeof mat === 'object' &&
      mat.emissive &&
      typeof mat.emissiveIntensity === 'number'
    );
  }

  function applyColorAndIntensity(mat, r, g, b, intensity) {
    const em = mat.emissive;
    if (em) {
      if (typeof em.setRGB === 'function') {
        em.setRGB(r, g, b);
      } else {
        em.r = r;
        em.g = g;
        em.b = b;
      }
    }
    mat.emissiveIntensity = intensity;
  }

  function collectEmissiveMaterials(rootObj, outList) {
    if (!rootObj || typeof rootObj !== 'object') return;
    if (rootObj.isMesh || rootObj.material) {
      const m = rootObj.material;
      if (Array.isArray(m)) {
        for (let i = 0; i < m.length; i++) {
          if (isMaterialEmissiveCapable(m[i]) && outList.indexOf(m[i]) === -1) {
            outList.push(m[i]);
          }
        }
      } else if (isMaterialEmissiveCapable(m) && outList.indexOf(m) === -1) {
        outList.push(m);
      }
    }
    const children = rootObj.children;
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        collectEmissiveMaterials(children[i], outList);
      }
    }
  }

  function traverseScene(rootObj, visit) {
    if (!rootObj || typeof rootObj !== 'object') return;
    visit(rootObj);
    const children = rootObj.children;
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        traverseScene(children[i], visit);
      }
    }
  }

  function createSyntheticIndicator(index, nodeName) {
    const mat = {
      type: 'MeshStandardMaterial',
      emissive: { r: STATE_PALETTE.idle.r, g: STATE_PALETTE.idle.g, b: STATE_PALETTE.idle.b },
      emissiveIntensity: STATE_PALETTE.idle.baseIntensity,
    };
    return {
      name: nodeName + '-led-synthetic',
      isSynthetic: true,
      userData: { rackIndex: index, nodeName: nodeName, role: 'rack-glow-indicator' },
      material: mat,
    };
  }

  function classifyStateString(raw) {
    if (typeof raw !== 'string' || raw.length === 0) return SEV_IDLE;
    const s = raw.toLowerCase();
    if (
      s.indexOf('error') !== -1 ||
      s.indexOf('crash') !== -1 ||
      s.indexOf('fail') !== -1 ||
      s.indexOf('backoff') !== -1 ||
      s.indexOf('oom') !== -1 ||
      s.indexOf('evict') !== -1
    ) {
      return SEV_ERROR;
    }
    if (
      s.indexOf('pending') !== -1 ||
      s.indexOf('cold') !== -1 ||
      s.indexOf('init') !== -1 ||
      s.indexOf('starting') !== -1 ||
      s.indexOf('creating') !== -1 ||
      s.indexOf('pulling') !== -1
    ) {
      return SEV_PENDING;
    }
    if (
      s.indexOf('terminat') !== -1 ||
      s.indexOf('drain') !== -1 ||
      s.indexOf('evicting') !== -1 ||
      s.indexOf('shut') !== -1
    ) {
      return SEV_TERMINATING;
    }
    if (
      s.indexOf('running') !== -1 ||
      s.indexOf('ready') !== -1 ||
      s.indexOf('active') !== -1 ||
      s.indexOf('ok') !== -1 ||
      s.indexOf('healthy') !== -1
    ) {
      return SEV_RUNNING;
    }
    return SEV_IDLE;
  }

  function resolveSlotIndexFromKeyOrObj(item, fallbackKey) {
    if (item && typeof item === 'object') {
      if (typeof item.rackIndex === 'number' && item.rackIndex >= 0 && item.rackIndex < RACK_COUNT) {
        return item.rackIndex;
      }
      if (typeof item.index === 'number' && item.index >= 0 && item.index < RACK_COUNT) {
        return item.index;
      }
      let idx = extractRackNumber(item.nodeName);
      if (idx >= 0) return idx;
      idx = extractRackNumber(item.node);
      if (idx >= 0) return idx;
      idx = extractRackNumber(item.rack);
      if (idx >= 0) return idx;
      idx = extractRackNumber(item.rackId);
      if (idx >= 0) return idx;
      idx = extractRackNumber(item.name);
      if (idx >= 0) return idx;
    }
    if (typeof fallbackKey === 'string') {
      const idx = extractRackNumber(fallbackKey);
      if (idx >= 0) return idx;
    }
    return -1;
  }

  function clamp01(v) {
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
  }

  function readCpuNormalized(obj) {
    if (!obj || typeof obj !== 'object') return 0;
    let cpu = 0;
    if (typeof obj.cpuPercent === 'number') cpu = obj.cpuPercent;
    else if (typeof obj.cpuPct === 'number') cpu = obj.cpuPct;
    else if (typeof obj.cpu === 'number') cpu = obj.cpu;
    else if (typeof obj.cpuLoad === 'number') cpu = obj.cpuLoad;
    if (!isFinite(cpu) || cpu <= 0) return 0;
    if (cpu > 1) cpu = cpu / 100;
    return clamp01(cpu);
  }

  /**
   * Factory: createRackGlowBridge(sceneOrRoot, options)
   *
   * @param {Object} [sceneOrRoot] Three.js Scene / Group / mock tree
   * @param {Object} [options] Optional config: { createSyntheticOnMiss }
   */
  function createRackGlowBridge(sceneOrRoot, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const createSyntheticOnMiss = opts.createSyntheticOnMiss !== false;

    // Pre-allocated logical rack slots (mutated in-place every frame).
    const slots = new Array(RACK_COUNT);
    const materialsBySlot = new Array(RACK_COUNT);
    const boundObjectsBySlot = new Array(RACK_COUNT);

    // Pre-allocated per-frame aggregation scratch arrays (zero GC in update).
    const accSev = new Int8Array(RACK_COUNT);
    const accPodCount = new Int32Array(RACK_COUNT);
    const accCpuSum = new Float32Array(RACK_COUNT);
    const accCpuCount = new Int32Array(RACK_COUNT);

    for (let i = 0; i < RACK_COUNT; i++) {
      slots[i] = {
        index: i,
        nodeName: NODE_NAMES[i],
        state: 'idle',
        colorHex: STATE_PALETTE.idle.hex,
        intensity: STATE_PALETTE.idle.baseIntensity,
        podCount: 0,
        boundMeshes: 0,
      };
      materialsBySlot[i] = [];
      boundObjectsBySlot[i] = [];
    }

    let discoveredObjectCount = 0;
    let syntheticCount = 0;

    function discover(target) {
      discoveredObjectCount = 0;
      syntheticCount = 0;

      for (let i = 0; i < RACK_COUNT; i++) {
        materialsBySlot[i].length = 0;
        boundObjectsBySlot[i].length = 0;
        slots[i].boundMeshes = 0;
      }

      const numberedCandidates = new Array(RACK_COUNT);
      for (let i = 0; i < RACK_COUNT; i++) numberedCandidates[i] = [];
      const unnumberedCandidates = [];
      const seenObjects = [];

      if (target && typeof target === 'object') {
        traverseScene(target, function (obj) {
          if (obj === target) return;
          if (!matchesDiscoveryTarget(obj)) return;
          if (seenObjects.indexOf(obj) !== -1) return;
          seenObjects.push(obj);

          const hint = getObjectRackHint(obj);
          if (hint >= 0 && hint < RACK_COUNT) {
            numberedCandidates[hint].push(obj);
          } else {
            unnumberedCandidates.push(obj);
          }
        });
      }

      discoveredObjectCount = seenObjects.length;

      // 1) Bind explicitly numbered candidates to their matching logical slot.
      for (let i = 0; i < RACK_COUNT; i++) {
        const list = numberedCandidates[i];
        for (let j = 0; j < list.length; j++) {
          boundObjectsBySlot[i].push(list[j]);
          collectEmissiveMaterials(list[j], materialsBySlot[i]);
        }
      }

      // 2) Fill remaining empty slots with unnumbered candidates in discovery order.
      let uCursor = 0;
      for (let i = 0; i < RACK_COUNT && uCursor < unnumberedCandidates.length; i++) {
        if (boundObjectsBySlot[i].length === 0) {
          const obj = unnumberedCandidates[uCursor++];
          boundObjectsBySlot[i].push(obj);
          collectEmissiveMaterials(obj, materialsBySlot[i]);
        }
      }

      // If any unnumbered remain and we have fewer than 8 total, attach them round-robin.
      while (uCursor < unnumberedCandidates.length) {
        const targetIdx = uCursor % RACK_COUNT;
        const obj = unnumberedCandidates[uCursor++];
        boundObjectsBySlot[targetIdx].push(obj);
        collectEmissiveMaterials(obj, materialsBySlot[targetIdx]);
      }

      // 3) For any slot still without emissive materials:
      //    If other slots found real emissive materials, map them round-robin
      //    when no synthetic fallback is requested; otherwise create lightweight
      //    synthetic rack indicator nodes so all 8 logical slots are always tracked.
      const realMaterialPools = [];
      for (let i = 0; i < RACK_COUNT; i++) {
        if (materialsBySlot[i].length > 0) {
          realMaterialPools.push(i);
        }
      }

      for (let i = 0; i < RACK_COUNT; i++) {
        if (materialsBySlot[i].length === 0) {
          if (!createSyntheticOnMiss && realMaterialPools.length > 0) {
            const srcSlot = realMaterialPools[i % realMaterialPools.length];
            const srcMats = materialsBySlot[srcSlot];
            for (let m = 0; m < srcMats.length; m++) {
              materialsBySlot[i].push(srcMats[m]);
            }
            boundObjectsBySlot[i].push(boundObjectsBySlot[srcSlot][0]);
          } else {
            const synth = createSyntheticIndicator(i, NODE_NAMES[i]);
            boundObjectsBySlot[i].push(synth);
            materialsBySlot[i].push(synth.material);
            syntheticCount++;
          }
        }
        slots[i].boundMeshes = materialsBySlot[i].length;
      }

      return discoveredObjectCount;
    }

    function applyPodEntry(entry, fallbackKey) {
      if (!entry || typeof entry !== 'object') return;
      const idx = resolveSlotIndexFromKeyOrObj(entry, fallbackKey);
      if (idx < 0 || idx >= RACK_COUNT) return;

      const countDelta = typeof entry.podCount === 'number' ? entry.podCount : 1;
      if (countDelta > 0) {
        accPodCount[idx] += countDelta;
      }

      const stateRaw =
        entry.state ||
        entry.phase ||
        entry.status ||
        entry.reason ||
        entry.podState ||
        '';
      const sev = classifyStateString(stateRaw);
      if (sev > accSev[idx]) {
        accSev[idx] = sev;
      }

      const cpu = readCpuNormalized(entry);
      if (cpu > 0) {
        accCpuSum[idx] += cpu;
        accCpuCount[idx] += 1;
      }
    }

    /**
     * Zero-allocation per-frame update.
     *
     * @param {Object} snapshot Cluster state snapshot ({ nodes, pods, racks })
     * @param {number} elapsedSec Monotonic elapsed time in seconds
     */
    function update(snapshot, elapsedSec) {
      const t = typeof elapsedSec === 'number' && isFinite(elapsedSec) ? elapsedSec : 0;

      // Reset pre-allocated accumulators in place.
      for (let i = 0; i < RACK_COUNT; i++) {
        accSev[i] = SEV_IDLE;
        accPodCount[i] = 0;
        accCpuSum[i] = 0;
        accCpuCount[i] = 0;
      }

      if (snapshot && typeof snapshot === 'object') {
        // 1) Process explicit per-pod list if provided.
        const pods = snapshot.pods;
        if (Array.isArray(pods)) {
          for (let i = 0; i < pods.length; i++) {
            applyPodEntry(pods[i], null);
          }
        }

        // 2) Process node summaries (array or keyed object).
        const nodes = snapshot.nodes;
        if (Array.isArray(nodes)) {
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (!n || typeof n !== 'object') continue;
            const idx = resolveSlotIndexFromKeyOrObj(n, null);
            if (idx < 0 || idx >= RACK_COUNT) continue;
            if (typeof n.podCount === 'number' && n.podCount > accPodCount[idx]) {
              accPodCount[idx] = n.podCount;
            }
            const rawState = n.state || n.status || n.phase || '';
            const sev = classifyStateString(rawState);
            if (sev > accSev[idx]) accSev[idx] = sev;
            const cpu = readCpuNormalized(n);
            if (cpu > 0) {
              accCpuSum[idx] += cpu;
              accCpuCount[idx] += 1;
            }
          }
        } else if (nodes && typeof nodes === 'object') {
          for (let i = 0; i < RACK_COUNT; i++) {
            const key = NODE_NAMES[i];
            const n = nodes[key];
            if (!n || typeof n !== 'object') continue;
            if (typeof n.podCount === 'number' && n.podCount > accPodCount[i]) {
              accPodCount[i] = n.podCount;
            }
            const rawState = n.state || n.status || n.phase || '';
            const sev = classifyStateString(rawState);
            if (sev > accSev[i]) accSev[i] = sev;
            const cpu = readCpuNormalized(n);
            if (cpu > 0) {
              accCpuSum[i] += cpu;
              accCpuCount[i] += 1;
            }
          }
        }

        // 3) Process rack summaries (array or keyed object).
        const racks = snapshot.racks;
        if (Array.isArray(racks)) {
          for (let i = 0; i < racks.length; i++) {
            const rk = racks[i];
            if (!rk || typeof rk !== 'object') continue;
            const idx = resolveSlotIndexFromKeyOrObj(rk, null);
            if (idx < 0 || idx >= RACK_COUNT) continue;
            if (typeof rk.podCount === 'number' && rk.podCount > accPodCount[idx]) {
              accPodCount[idx] = rk.podCount;
            }
            const rawState = rk.state || rk.status || rk.phase || '';
            const sev = classifyStateString(rawState);
            if (sev > accSev[idx]) accSev[idx] = sev;
            const cpu = readCpuNormalized(rk);
            if (cpu > 0) {
              accCpuSum[idx] += cpu;
              accCpuCount[idx] += 1;
            }
          }
        }
      }

      // Compute final emissive color & intensity for each of the 8 slots.
      for (let i = 0; i < RACK_COUNT; i++) {
        const sev = accSev[i];
        const cpuAvg = accCpuCount[i] > 0 ? accCpuSum[i] / accCpuCount[i] : 0.35;
        let r = STATE_PALETTE.idle.r;
        let g = STATE_PALETTE.idle.g;
        let b = STATE_PALETTE.idle.b;
        let hex = STATE_PALETTE.idle.hex;
        let intensity = STATE_PALETTE.idle.baseIntensity;

        if (sev === SEV_RUNNING) {
          const palette = cpuAvg >= 0.5 ? STATE_PALETTE.runningCyan : STATE_PALETTE.runningEmerald;
          r = palette.r;
          g = palette.g;
          b = palette.b;
          hex = palette.hex;
          // Gentle breathing pulse scaled by CPU% within [0.55 .. 1.35]
          const base = 0.55 + cpuAvg * 0.55;
          const breathHz = 0.35 + cpuAvg * 0.45;
          const wave = 0.5 + 0.5 * Math.sin(TWO_PI * breathHz * t + i * 0.7853981633974483);
          intensity = base + wave * 0.25;
          if (intensity < 0.55) intensity = 0.55;
          else if (intensity > 1.35) intensity = 1.35;
        } else if (sev === SEV_PENDING) {
          const p = STATE_PALETTE.pending;
          r = p.r;
          g = p.g;
          b = p.b;
          hex = p.hex;
          // Crisp fast blink at 1.8 Hz
          const phase = (t * p.freqHz + i * 0.125) % 1;
          const on = phase < 0.5 ? 1 : 0;
          intensity = on ? p.maxIntensity : p.minIntensity;
        } else if (sev === SEV_TERMINATING) {
          const tm = STATE_PALETTE.terminating;
          r = tm.r;
          g = tm.g;
          b = tm.b;
          hex = tm.hex;
          // Smooth fade pulse
          const wave = 0.5 + 0.5 * Math.sin(TWO_PI * tm.freqHz * t + i * 0.5);
          intensity = tm.minIntensity + wave * (tm.maxIntensity - tm.minIntensity);
        } else if (sev === SEV_ERROR) {
          const er = STATE_PALETTE.error;
          r = er.r;
          g = er.g;
          b = er.b;
          hex = er.hex;
          // Urgent strobe blink at 3.5 Hz
          const phase = (t * er.freqHz) % 1;
          intensity = phase < 0.45 ? er.maxIntensity : er.minIntensity;
        }

        const slot = slots[i];
        slot.state = SEV_TO_NAME[sev];
        slot.colorHex = hex;
        slot.intensity = intensity;
        slot.podCount = accPodCount[i];

        const mats = materialsBySlot[i];
        for (let m = 0; m < mats.length; m++) {
          applyColorAndIntensity(mats[m], r, g, b, intensity);
        }
      }
    }

    function getRackStates() {
      const out = new Array(RACK_COUNT);
      for (let i = 0; i < RACK_COUNT; i++) {
        const s = slots[i];
        out[i] = {
          index: s.index,
          nodeName: s.nodeName,
          state: s.state,
          colorHex: s.colorHex,
          intensity: s.intensity,
          podCount: s.podCount,
          boundMeshes: s.boundMeshes,
        };
      }
      return out;
    }

    function dispose() {
      for (let i = 0; i < RACK_COUNT; i++) {
        materialsBySlot[i].length = 0;
        boundObjectsBySlot[i].length = 0;
        slots[i].boundMeshes = 0;
      }
      discoveredObjectCount = 0;
      syntheticCount = 0;
    }

    // Perform initial discovery immediately.
    discover(sceneOrRoot);

    return {
      update: update,
      getRackStates: getRackStates,
      discover: discover,
      dispose: dispose,
      getRackCount: function () { return RACK_COUNT; },
      getDiscoveredCount: function () { return discoveredObjectCount; },
      getSyntheticCount: function () { return syntheticCount; },
      NODE_NAMES: NODE_NAMES,
      STATE_PALETTE: STATE_PALETTE,
    };
  }

  return {
    createRackGlowBridge: createRackGlowBridge,
    NODE_NAMES: NODE_NAMES,
    STATE_PALETTE: STATE_PALETTE,
    RACK_COUNT: RACK_COUNT,
  };
});
