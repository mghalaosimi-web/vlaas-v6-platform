/**
 * Al-Manar College V10 Grand Lab — Docker/k3s Telemetry Ring-Buffer & Metric Model
 * Pure ES6+, zero external dependencies. Works in Browser and Node.js.
 *
 * Exports:
 *   - Browser: window.V10_07_TELEMETRY = { createTelemetryModel }
 *   - Node.js: module.exports = { createTelemetryModel }
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.V10_07_TELEMETRY = api;
  } else if (root && typeof root === 'object') {
    root.V10_07_TELEMETRY = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_CAPACITY = 60;
  const DEFAULT_VRAM_TOTAL_GB = 128; // 8 x 16GB lab GPU pool

  const DEFAULT_THRESHOLDS = {
    cpuPct: { warn: 70, crit: 90 },
    ramPct: { warn: 75, crit: 92 },
    vramPct: { warn: 78, crit: 93 },
    latencyP50Ms: { warn: 180, crit: 450 },
    latencyP95Ms: { warn: 450, crit: 1200 },
    kedaQueueDepth: { warn: 8, crit: 20 }
  };

  function clamp(val, min, max) {
    if (!Number.isFinite(val)) return min;
    return val < min ? min : (val > max ? max : val);
  }

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function round2(val) {
    return Math.round(val * 100) / 100;
  }

  function classifyThreshold(value, rule) {
    if (!rule) return 'ok';
    if (value >= rule.crit) return 'crit';
    if (value >= rule.warn) return 'warn';
    return 'ok';
  }

  /**
   * Fixed-length circular ring buffer storing numeric samples.
   */
  function createRingBuffer(capacity) {
    const cap = Math.max(1, Math.floor(capacity || DEFAULT_CAPACITY));
    const data = new Array(cap);
    let head = 0; // next write index
    let count = 0;

    return {
      capacity: cap,
      push(value) {
        data[head] = value;
        head = (head + 1) % cap;
        if (count < cap) count += 1;
      },
      latest() {
        if (count === 0) return 0;
        const idx = (head - 1 + cap) % cap;
        return data[idx];
      },
      toArray() {
        const out = new Array(count);
        const start = count < cap ? 0 : head;
        for (let i = 0; i < count; i += 1) {
          out[i] = data[(start + i) % cap];
        }
        return out;
      },
      size() {
        return count;
      },
      clear() {
        head = 0;
        count = 0;
        data.fill(undefined);
      }
    };
  }

  /**
   * Deterministic Mulberry32-style PRNG step returning [-1, 1].
   */
  function createJitterSource(seed) {
    let state = (seed >>> 0) || 0xA14A4A2;
    return function nextSigned() {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      return u * 2 - 1;
    };
  }

  /**
   * Extract normalized counts and targets from flexible simulator snapshots.
   */
  function parseSnapshot(snapshot) {
    const s = snapshot && typeof snapshot === 'object' ? snapshot : {};
    const pods = Array.isArray(s.pods) ? s.pods : null;

    let runningPods = 0;
    let pendingPods = 0;
    let failedPods = 0;
    let terminatingPods = 0;
    let podCpuSum = 0;
    let podRamSum = 0;
    let podVramUsedGB = 0;
    let sawPodMetrics = false;

    if (pods) {
      for (let i = 0; i < pods.length; i += 1) {
        const p = pods[i];
        if (!p) continue;
        const status = String(p.status || p.phase || '').toLowerCase();
        if (status === 'running' || status === 'ready' || status === 'active') {
          runningPods += 1;
        } else if (status === 'pending' || status === 'containercreating' || status === 'starting' || status === 'cold_start') {
          pendingPods += 1;
        } else if (status === 'terminating' || status === 'draining') {
          terminatingPods += 1;
        } else if (status === 'failed' || status === 'crashloopbackoff' || status === 'error') {
          failedPods += 1;
        }
        if (Number.isFinite(p.cpuPct)) {
          podCpuSum += p.cpuPct;
          sawPodMetrics = true;
        }
        if (Number.isFinite(p.ramPct)) {
          podRamSum += p.ramPct;
          sawPodMetrics = true;
        }
        if (Number.isFinite(p.vramGB)) {
          podVramUsedGB += p.vramGB;
          sawPodMetrics = true;
        } else if (Number.isFinite(p.vramUsedGB)) {
          podVramUsedGB += p.vramUsedGB;
          sawPodMetrics = true;
        }
      }
    }

    const activePods = Number.isFinite(s.activePods)
      ? Math.max(0, Math.round(s.activePods))
      : runningPods;

    const pendingCount = Number.isFinite(s.pendingPods)
      ? Math.max(0, Math.round(s.pendingPods))
      : pendingPods;

    const failedCount = Number.isFinite(s.failedPods)
      ? Math.max(0, Math.round(s.failedPods))
      : failedPods;

    const kedaQueueDepth = Number.isFinite(s.kedaQueueDepth)
      ? Math.max(0, Math.round(s.kedaQueueDepth))
      : Number.isFinite(s.queueDepth)
        ? Math.max(0, Math.round(s.queueDepth))
        : Number.isFinite(s.queueLength)
          ? Math.max(0, Math.round(s.queueLength))
          : 0;

    const vramTotalGB = Number.isFinite(s.vramTotalGB) && s.vramTotalGB > 0
      ? s.vramTotalGB
      : (Number.isFinite(s.gpuCount) && Number.isFinite(s.gpuVramGB) && s.gpuCount > 0 && s.gpuVramGB > 0
        ? s.gpuCount * s.gpuVramGB
        : DEFAULT_VRAM_TOTAL_GB);

    // Optional explicit load hint (0..1 or requestsPerSec)
    const loadHint = Number.isFinite(s.loadPct)
      ? clamp(s.loadPct / 100, 0, 1)
      : Number.isFinite(s.trafficRps)
        ? clamp(s.trafficRps / 120, 0, 1)
        : clamp(kedaQueueDepth / 18, 0, 1);

    const maxPods = Number.isFinite(s.maxPods) && s.maxPods > 0 ? s.maxPods : 8;

    return {
      raw: s,
      activePods,
      pendingPods: pendingCount,
      terminatingPods,
      failedPods: failedCount,
      totalObservedPods: pods ? pods.length : activePods + pendingCount,
      maxPods,
      kedaQueueDepth,
      vramTotalGB,
      podVramUsedGB: sawPodMetrics ? podVramUsedGB : null,
      podCpuAvg: sawPodMetrics && pods && pods.length > 0 ? podCpuSum / pods.length : null,
      podRamAvg: sawPodMetrics && pods && pods.length > 0 ? podRamSum / pods.length : null,
      loadHint,
      coldStart: Boolean(s.coldStart) || pendingCount > 0,
      scaledToZero: activePods === 0 && pendingCount === 0 && kedaQueueDepth === 0,
      explicitCpuPct: Number.isFinite(s.cpuPct) ? s.cpuPct : null,
      explicitRamPct: Number.isFinite(s.ramPct) ? s.ramPct : null,
      explicitVramUsedGB: Number.isFinite(s.vramUsedGB) ? s.vramUsedGB : null,
      explicitVramPct: Number.isFinite(s.vramPct) ? s.vramPct : null,
      explicitLatencyP50Ms: Number.isFinite(s.latencyP50Ms) ? s.latencyP50Ms : null,
      explicitLatencyP95Ms: Number.isFinite(s.latencyP95Ms) ? s.latencyP95Ms : null
    };
  }

  /**
   * Create a new telemetry ring-buffer model.
   *
   * @param {Object} [options]
   * @param {number} [options.capacity=60] - Ring buffer length per metric.
   * @param {number} [options.vramTotalGB=128] - Default GPU VRAM pool in GB (8x16GB).
   * @param {number} [options.seed=0xA14A4A2] - Deterministic PRNG seed for jitter.
   * @param {number} [options.tauSec=1.8] - Exponential smoothing time constant in seconds.
   * @param {Object} [options.thresholds] - Optional threshold overrides.
   */
  function createTelemetryModel(options) {
    const opts = options && typeof options === 'object' ? options : {};
    const capacity = Math.max(1, Math.floor(opts.capacity || DEFAULT_CAPACITY));
    const defaultVramTotalGB = Number.isFinite(opts.vramTotalGB) && opts.vramTotalGB > 0
      ? opts.vramTotalGB
      : DEFAULT_VRAM_TOTAL_GB;
    const tauSec = Number.isFinite(opts.tauSec) && opts.tauSec > 0 ? opts.tauSec : 1.8;
    const thresholds = {
      cpuPct: Object.assign({}, DEFAULT_THRESHOLDS.cpuPct, opts.thresholds && opts.thresholds.cpuPct),
      ramPct: Object.assign({}, DEFAULT_THRESHOLDS.ramPct, opts.thresholds && opts.thresholds.ramPct),
      vramPct: Object.assign({}, DEFAULT_THRESHOLDS.vramPct, opts.thresholds && opts.thresholds.vramPct),
      latencyP50Ms: Object.assign({}, DEFAULT_THRESHOLDS.latencyP50Ms, opts.thresholds && opts.thresholds.latencyP50Ms),
      latencyP95Ms: Object.assign({}, DEFAULT_THRESHOLDS.latencyP95Ms, opts.thresholds && opts.thresholds.latencyP95Ms),
      kedaQueueDepth: Object.assign({}, DEFAULT_THRESHOLDS.kedaQueueDepth, opts.thresholds && opts.thresholds.kedaQueueDepth)
    };

    const buffers = {
      cpuPct: createRingBuffer(capacity),
      ramPct: createRingBuffer(capacity),
      vramPct: createRingBuffer(capacity),
      vramUsedGB: createRingBuffer(capacity),
      vramTotalGB: createRingBuffer(capacity),
      activePods: createRingBuffer(capacity),
      latencyP50Ms: createRingBuffer(capacity),
      latencyP95Ms: createRingBuffer(capacity),
      kedaQueueDepth: createRingBuffer(capacity)
    };

    const state = {
      initialized: false,
      tickCount: 0,
      simTimeSec: 0,
      cpuPct: 0,
      ramPct: 0,
      vramPct: 0,
      vramUsedGB: 0,
      vramTotalGB: defaultVramTotalGB,
      activePods: 0,
      latencyP50Ms: 0,
      latencyP95Ms: 0,
      kedaQueueDepth: 0,
      coldStartBoost: 0,
      prevPendingPods: 0,
      jitter: createJitterSource(opts.seed || 0xA14A4A2)
    };

    function computeTargets(parsed) {
      const vramTotalGB = parsed.vramTotalGB || defaultVramTotalGB;
      const podRatio = clamp(parsed.activePods / Math.max(1, parsed.maxPods), 0, 1);
      const queuePressure = clamp(parsed.kedaQueueDepth / Math.max(1, parsed.activePods * 3 + 2), 0, 1.5);
      const load = clamp(parsed.loadHint * 0.55 + queuePressure * 0.45, 0, 1);

      // CPU %
      let targetCpu;
      if (parsed.explicitCpuPct !== null) {
        targetCpu = parsed.explicitCpuPct;
      } else if (parsed.podCpuAvg !== null) {
        targetCpu = parsed.podCpuAvg;
      } else if (parsed.scaledToZero) {
        targetCpu = 3.2; // idle control-plane k3s + KEDA operator overhead
      } else {
        targetCpu = 6 + parsed.activePods * 6.5 + load * 48 + parsed.pendingPods * 11 + parsed.failedPods * 5;
      }
      targetCpu = clamp(targetCpu, 0, 100);

      // RAM %
      let targetRam;
      if (parsed.explicitRamPct !== null) {
        targetRam = parsed.explicitRamPct;
      } else if (parsed.podRamAvg !== null) {
        targetRam = parsed.podRamAvg;
      } else if (parsed.scaledToZero) {
        targetRam = 11.5; // base OS + containerd + k3s control plane
      } else {
        targetRam = 13 + podRatio * 34 + parsed.pendingPods * 6.5 + load * 28 + parsed.failedPods * 3;
      }
      targetRam = clamp(targetRam, 0, 100);

      // VRAM Used (GB) & %
      let targetVramUsedGB;
      if (parsed.explicitVramUsedGB !== null) {
        targetVramUsedGB = parsed.explicitVramUsedGB;
      } else if (parsed.explicitVramPct !== null) {
        targetVramUsedGB = (clamp(parsed.explicitVramPct, 0, 100) / 100) * vramTotalGB;
      } else if (parsed.podVramUsedGB !== null && parsed.podVramUsedGB > 0) {
        targetVramUsedGB = parsed.podVramUsedGB;
      } else if (parsed.scaledToZero) {
        targetVramUsedGB = 0.0;
      } else {
        // Model shard + KV cache allocation (~11.5GB per active pod + ~2.4GB warming per pending pod + dynamic KV cache)
        const baseActive = parsed.activePods * 11.5;
        const warming = parsed.pendingPods * 2.4;
        const kvCache = parsed.activePods > 0 ? load * parsed.activePods * 2.2 : 0;
        targetVramUsedGB = baseActive + warming + kvCache;
      }
      targetVramUsedGB = clamp(targetVramUsedGB, 0, vramTotalGB);
      const targetVramPct = clamp((targetVramUsedGB / vramTotalGB) * 100, 0, 100);

      // Latency P50 & P95 (ms)
      let targetP50;
      let targetP95;
      if (parsed.explicitLatencyP50Ms !== null && parsed.explicitLatencyP95Ms !== null) {
        targetP50 = parsed.explicitLatencyP50Ms;
        targetP95 = Math.max(targetP50, parsed.explicitLatencyP95Ms);
      } else if (parsed.scaledToZero) {
        // Minimal idle latency when no active requests/pods
        targetP50 = 12;
        targetP95 = 24;
      } else if (parsed.pendingPods > 0 && parsed.activePods === 0) {
        // Full cold-start wait while first pod pulls/loads weights
        targetP50 = 580 + parsed.kedaQueueDepth * 38 + state.coldStartBoost * 240;
        targetP95 = 1650 + parsed.kedaQueueDepth * 85 + state.coldStartBoost * 520;
      } else if (parsed.pendingPods > 0) {
        // Partial cold-start transition: existing pods carry spike while new pods warm up
        const saturation = clamp(parsed.kedaQueueDepth / Math.max(1, parsed.activePods * 2), 0, 2);
        targetP50 = 210 + saturation * 135 + parsed.pendingPods * 65 + state.coldStartBoost * 150;
        targetP95 = 620 + saturation * 310 + parsed.pendingPods * 180 + state.coldStartBoost * 340;
      } else {
        // Steady state: latency drops as pods scale up relative to queue depth
        const perPodQueue = parsed.kedaQueueDepth / Math.max(1, parsed.activePods);
        targetP50 = 52 + perPodQueue * 28 + load * 26 + parsed.failedPods * 45;
        targetP95 = 115 + perPodQueue * 68 + load * 72 + parsed.failedPods * 140;
      }
      targetP50 = clamp(targetP50, 0, 10000);
      targetP95 = clamp(Math.max(targetP50 * 1.15, targetP95), 0, 15000);

      return {
        cpuPct: targetCpu,
        ramPct: targetRam,
        vramUsedGB: targetVramUsedGB,
        vramTotalGB,
        vramPct: targetVramPct,
        activePods: parsed.activePods,
        latencyP50Ms: targetP50,
        latencyP95Ms: targetP95,
        kedaQueueDepth: parsed.kedaQueueDepth
      };
    }

    /**
     * Advance telemetry by one simulation tick and push values into ring buffers.
     *
     * @param {Object} snapshot - Current cluster/simulator state snapshot.
     * @param {number} [dtSec=1] - Elapsed tick duration in seconds.
     * @returns {Object} Latest telemetry object (same shape as getLatest()).
     */
    function sample(snapshot, dtSec) {
      const dt = Number.isFinite(dtSec) && dtSec > 0 ? clamp(dtSec, 0.05, 10) : 1.0;
      const parsed = parseSnapshot(snapshot);

      // Trigger cold-start boost when entering or growing Pending state
      if (parsed.pendingPods > state.prevPendingPods || (parsed.pendingPods > 0 && state.prevPendingPods === 0)) {
        state.coldStartBoost = 1.0;
      } else if (parsed.pendingPods > 0) {
        state.coldStartBoost = Math.max(0.25, state.coldStartBoost * Math.exp(-dt / 4.0));
      } else {
        state.coldStartBoost = state.coldStartBoost * Math.exp(-dt / 2.2);
        if (state.coldStartBoost < 0.02) state.coldStartBoost = 0;
      }
      state.prevPendingPods = parsed.pendingPods;

      const targets = computeTargets(parsed);
      const alpha = state.initialized ? (1 - Math.exp(-dt / tauSec)) : 1.0;
      const fastAlpha = state.initialized ? (1 - Math.exp(-dt / (tauSec * 0.55))) : 1.0;

      // Subtle deterministic jitter
      const wave = Math.sin(state.tickCount * 0.43);
      const j = state.jitter;

      const jitterScale = parsed.scaledToZero ? 0.35 : 1.0;
      const cpuJ = (j() * 1.4 + wave * 0.5) * jitterScale;
      const ramJ = (j() * 0.65 + wave * 0.25) * jitterScale;
      const vramJ = (parsed.scaledToZero ? 0 : (j() * 0.35));
      const p50J = (parsed.scaledToZero ? j() * 1.2 : j() * (4 + targets.latencyP50Ms * 0.035));
      const p95J = (parsed.scaledToZero ? j() * 2.4 : j() * (9 + targets.latencyP95Ms * 0.045));

      state.cpuPct = clamp(state.cpuPct + (targets.cpuPct - state.cpuPct) * alpha + cpuJ * (state.initialized ? 0.45 : 0.15), 0, 100);
      state.ramPct = clamp(state.ramPct + (targets.ramPct - state.ramPct) * alpha + ramJ * (state.initialized ? 0.4 : 0.1), 0, 100);
      state.vramTotalGB = targets.vramTotalGB;
      state.vramUsedGB = clamp(state.vramUsedGB + (targets.vramUsedGB - state.vramUsedGB) * alpha + vramJ * (state.initialized ? 0.35 : 0), 0, state.vramTotalGB);
      state.vramPct = clamp((state.vramUsedGB / Math.max(1, state.vramTotalGB)) * 100, 0, 100);
      state.activePods = targets.activePods;
      state.kedaQueueDepth = targets.kedaQueueDepth;

      // Latency reacts faster to cold-start spikes and scale-up relief
      state.latencyP50Ms = clamp(state.latencyP50Ms + (targets.latencyP50Ms - state.latencyP50Ms) * fastAlpha + p50J * (state.initialized ? 0.35 : 0), 0, 10000);
      const smoothedP95 = state.latencyP95Ms + (targets.latencyP95Ms - state.latencyP95Ms) * fastAlpha + p95J * (state.initialized ? 0.35 : 0);
      state.latencyP95Ms = clamp(Math.max(state.latencyP50Ms * 1.1, smoothedP95), 0, 15000);

      state.initialized = true;
      state.tickCount += 1;
      state.simTimeSec += dt;

      buffers.cpuPct.push(round1(state.cpuPct));
      buffers.ramPct.push(round1(state.ramPct));
      buffers.vramPct.push(round1(state.vramPct));
      buffers.vramUsedGB.push(round2(state.vramUsedGB));
      buffers.vramTotalGB.push(round1(state.vramTotalGB));
      buffers.activePods.push(state.activePods);
      buffers.latencyP50Ms.push(Math.round(state.latencyP50Ms));
      buffers.latencyP95Ms.push(Math.round(state.latencyP95Ms));
      buffers.kedaQueueDepth.push(state.kedaQueueDepth);

      return getLatest();
    }

    /**
     * Return chronological arrays (oldest -> newest) for SVG sparklines/area charts.
     */
    function getSeries() {
      const p50 = buffers.latencyP50Ms.toArray();
      const p95 = buffers.latencyP95Ms.toArray();
      return {
        capacity,
        length: buffers.cpuPct.size(),
        cpuPct: buffers.cpuPct.toArray(),
        ramPct: buffers.ramPct.toArray(),
        vramPct: buffers.vramPct.toArray(),
        vramUsedGB: buffers.vramUsedGB.toArray(),
        vramTotalGB: buffers.vramTotalGB.toArray(),
        activePods: buffers.activePods.toArray(),
        latencyMs: {
          p50,
          p95
        },
        latencyP50Ms: p50.slice(),
        latencyP95Ms: p95.slice(),
        kedaQueueDepth: buffers.kedaQueueDepth.toArray()
      };
    }

    /**
     * Return current scalar KPIs with ok/warn/crit status classification.
     */
    function getLatest() {
      const cpuPct = buffers.cpuPct.latest();
      const ramPct = buffers.ramPct.latest();
      const vramPct = buffers.vramPct.latest();
      const vramUsedGB = buffers.vramUsedGB.latest();
      const vramTotalGB = buffers.vramTotalGB.size() > 0 ? buffers.vramTotalGB.latest() : state.vramTotalGB;
      const activePods = buffers.activePods.latest();
      const p50 = buffers.latencyP50Ms.latest();
      const p95 = buffers.latencyP95Ms.latest();
      const kedaQueueDepth = buffers.kedaQueueDepth.latest();

      const status = {
        cpuPct: classifyThreshold(cpuPct, thresholds.cpuPct),
        ramPct: classifyThreshold(ramPct, thresholds.ramPct),
        vramPct: classifyThreshold(vramPct, thresholds.vramPct),
        latencyP50Ms: classifyThreshold(p50, thresholds.latencyP50Ms),
        latencyP95Ms: classifyThreshold(p95, thresholds.latencyP95Ms),
        kedaQueueDepth: classifyThreshold(kedaQueueDepth, thresholds.kedaQueueDepth)
      };

      const values = Object.values(status);
      const overall = values.includes('crit') ? 'crit' : (values.includes('warn') ? 'warn' : 'ok');

      return {
        tick: state.tickCount,
        simTimeSec: round2(state.simTimeSec),
        cpuPct,
        ramPct,
        vramPct,
        vramUsedGB,
        vramTotalGB,
        activePods,
        latencyMs: { p50, p95 },
        latencyP50Ms: p50,
        latencyP95Ms: p95,
        kedaQueueDepth,
        thresholds,
        status: Object.assign({ overall }, status)
      };
    }

    /**
     * Return a concise formatted summary of current telemetry KPIs.
     */
    function formatSummary() {
      const k = getLatest();
      const tag = k.status.overall.toUpperCase();
      return (
        `[${tag}] Pods: ${k.activePods} | Queue: ${k.kedaQueueDepth} | ` +
        `CPU: ${k.cpuPct.toFixed(1)}% | RAM: ${k.ramPct.toFixed(1)}% | ` +
        `VRAM: ${k.vramUsedGB.toFixed(1)}/${k.vramTotalGB.toFixed(0)}GB (${k.vramPct.toFixed(1)}%) | ` +
        `Latency P50/P95: ${k.latencyMs.p50}/${k.latencyMs.p95}ms`
      );
    }

    function reset() {
      Object.keys(buffers).forEach(function (key) {
        buffers[key].clear();
      });
      state.initialized = false;
      state.tickCount = 0;
      state.simTimeSec = 0;
      state.cpuPct = 0;
      state.ramPct = 0;
      state.vramPct = 0;
      state.vramUsedGB = 0;
      state.vramTotalGB = defaultVramTotalGB;
      state.activePods = 0;
      state.latencyP50Ms = 0;
      state.latencyP95Ms = 0;
      state.kedaQueueDepth = 0;
      state.coldStartBoost = 0;
      state.prevPendingPods = 0;
      state.jitter = createJitterSource(opts.seed || 0xA14A4A2);
    }

    return {
      capacity,
      sample,
      getSeries,
      getLatest,
      formatSummary,
      reset
    };
  }

  return {
    DEFAULT_CAPACITY,
    DEFAULT_VRAM_TOTAL_GB,
    DEFAULT_THRESHOLDS,
    createTelemetryModel
  };
});
