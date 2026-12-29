/*
 * Al-Manar College V10 Grand Lab — Stateful Docker & k3s + KEDA (0→N→0) Engine
 * Pure ES6+, zero external dependencies. Works in Browser and Node.js.
 */
(function (root) {
  'use strict';

  const PRESETS = {
    'llm-worker.yaml': {
      name: 'llm-worker',
      namespace: 'almanar-ai',
      image: 'almanar/vllm-qwen:0.5',
      replicas: 2,
      port: 8001,
      cpuReq: 4,
      ramReq: 16,
      gpuReq: 16,
      gpuRequired: true,
      keda: {
        enabled: true,
        minReplicaCount: 0,
        maxReplicaCount: 4,
        cooldownPeriod: 15,
        triggerType: 'redis-queue',
        targetValue: 4
      }
    },
    'nginx-lab.yaml': {
      name: 'nginx-lab',
      namespace: 'almanar-lab',
      image: 'nginx:1.27-alpine',
      replicas: 2,
      port: 80,
      cpuReq: 1,
      ramReq: 1,
      gpuReq: 0,
      gpuRequired: false
    },
    'ai-vision.yaml': {
      name: 'ai-vision',
      namespace: 'almanar-ai',
      image: 'almanar/yolo-vision:3.2',
      replicas: 1,
      port: 8090,
      cpuReq: 4,
      ramReq: 8,
      gpuReq: 12,
      gpuRequired: true,
      keda: {
        enabled: true,
        minReplicaCount: 0,
        maxReplicaCount: 4,
        cooldownPeriod: 15,
        triggerType: 'kafka-lag',
        targetValue: 5
      }
    }
  };

  function makeShortHash(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  }

  function padRight(val, width) {
    const str = String(val);
    return str.length >= width ? str : str + ' '.repeat(width - str.length);
  }

  function formatTable(headers, rows) {
    const widths = headers.map((h, i) => {
      let w = h.length;
      for (const r of rows) {
        const len = String(r[i] ?? '').length;
        if (len > w) w = len;
      }
      return w;
    });
    const head = headers.map((h, i) => padRight(h, widths[i])).join('   ');
    const body = rows.map(r => r.map((c, i) => padRight(c ?? '', widths[i])).join('   '));
    return [head, ...body].join('\n');
  }

  function tokenize(raw) {
    const tokens = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(raw)) !== null) {
      tokens.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3]));
    }
    return tokens;
  }

  function createK3sDockerEngine(options = {}) {
    let seq = 1;
    let simTimeSec = 3600; // start at 1h cluster uptime
    const events = [];

    const nodes = [
      { name: 'mcst-rack-01', rackIndex: 0, role: 'control-plane', status: 'Ready', cpuCores: 16, ramGB: 64,  gpuVramGB: 0,  ip: '10.42.1.11', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-02', rackIndex: 1, role: 'worker',        status: 'Ready', cpuCores: 16, ramGB: 64,  gpuVramGB: 0,  ip: '10.42.1.12', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-03', rackIndex: 2, role: 'worker',        status: 'Ready', cpuCores: 24, ramGB: 96,  gpuVramGB: 0,  ip: '10.42.1.13', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-04', rackIndex: 3, role: 'worker',        status: 'Ready', cpuCores: 24, ramGB: 96,  gpuVramGB: 0,  ip: '10.42.1.14', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-05', rackIndex: 4, role: 'gpu-worker',    status: 'Ready', cpuCores: 32, ramGB: 128, gpuVramGB: 24, ip: '10.42.1.15', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-06', rackIndex: 5, role: 'gpu-worker',    status: 'Ready', cpuCores: 32, ramGB: 128, gpuVramGB: 24, ip: '10.42.1.16', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-07', rackIndex: 6, role: 'gpu-worker',    status: 'Ready', cpuCores: 32, ramGB: 128, gpuVramGB: 48, ip: '10.42.1.17', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' },
      { name: 'mcst-rack-08', rackIndex: 7, role: 'gpu-worker',    status: 'Ready', cpuCores: 32, ramGB: 128, gpuVramGB: 48, ip: '10.42.1.18', k3sVersion: 'v1.30.2+k3s1', osImage: 'Ubuntu 22.04.4 LTS', containerRuntime: 'containerd://1.7.17-k3s1' }
    ];

    const containers = [];
    const deployments = new Map();
    const pods = [];
    const services = new Map();
    const scaledObjects = new Map();

    function pushEvent(type, reason, obj, message) {
      events.push({
        time: simTimeSec,
        type,
        reason,
        object: obj,
        message
      });
      if (events.length > 80) events.shift();
    }

    function nextId(prefix) {
      seq += 1;
      return `${prefix}-${makeShortHash(`${prefix}-${seq}-${simTimeSec}`).slice(0, 6)}`;
    }

    function getNodePodStats(nodeName) {
      let running = 0, pending = 0, terminating = 0, error = 0;
      let cpuUsed = 0, ramUsed = 0, gpuUsed = 0;
      for (const p of pods) {
        if (p.node !== nodeName) continue;
        if (p.phase === 'Running') {
          running += 1;
          cpuUsed += p.cpuReq;
          ramUsed += p.ramReq;
          gpuUsed += p.gpuReq;
        } else if (p.phase === 'Pending' || p.phase === 'ContainerCreating') {
          pending += 1;
          cpuUsed += p.cpuReq * 0.5;
          ramUsed += p.ramReq * 0.5;
          gpuUsed += p.gpuReq * 0.5;
        } else if (p.phase === 'Terminating') {
          terminating += 1;
        } else if (p.phase === 'Error' || p.phase === 'CrashLoopBackOff') {
          error += 1;
        }
      }
      return { running, pending, terminating, error, cpuUsed, ramUsed, gpuUsed };
    }

    function pickNodeForPod(dep) {
      const candidates = dep.gpuRequired
        ? nodes.filter(n => n.role === 'gpu-worker' && n.status === 'Ready')
        : nodes.filter(n => n.status === 'Ready');
      const pool = candidates.length > 0 ? candidates : nodes;

      let best = pool[0];
      let bestScore = Infinity;
      for (const n of pool) {
        const st = getNodePodStats(n.name);
        const sameDepCount = pods.filter(p => p.node === n.name && p.deployment === dep.name && p.phase !== 'Terminating').length;
        const cpuRatio = st.cpuUsed / Math.max(1, n.cpuCores);
        const gpuRatio = n.gpuVramGB > 0 ? (st.gpuUsed / n.gpuVramGB) : 0;
        const rolePenalty = (!dep.gpuRequired && n.role === 'control-plane') ? 0.35 : 0;
        const score = sameDepCount * 1.5 + cpuRatio + gpuRatio + rolePenalty + (st.running + st.pending) * 0.08;
        if (score < bestScore) {
          bestScore = score;
          best = n;
        }
      }
      return best;
    }

    function createPodForDeployment(dep, immediateRunning = false) {
      const node = pickNodeForPod(dep);
      const rsHash = makeShortHash(dep.name).slice(0, 8);
      const suffix = makeShortHash(`${dep.name}-${seq++}-${simTimeSec}`).slice(0, 5);
      const name = `${dep.name}-${rsHash}-${suffix}`;
      const ipOctet = 10 + (seq * 7) % 230;
      const pod = {
        name,
        namespace: dep.namespace,
        deployment: dep.name,
        image: dep.image,
        node: node.name,
        ip: `10.42.${node.rackIndex + 1}.${ipOctet}`,
        phase: immediateRunning ? 'Running' : 'Pending',
        ready: immediateRunning,
        restarts: 0,
        createdAt: immediateRunning ? simTimeSec - 1200 : simTimeSec,
        phaseTimer: 0,
        cpuReq: dep.cpuReq,
        ramReq: dep.ramReq,
        gpuReq: dep.gpuReq,
        logs: [
          `[init] Scheduled pod ${name} on ${node.name} (${node.role})`,
          `[kubelet] Pulling image "${dep.image}"...`,
          ...(immediateRunning ? [
            `[kubelet] Successfully pulled "${dep.image}"`,
            `[app] ${dep.name} listening on :${dep.port || 8080}`,
            `[health] GET /healthz 200 OK`
          ] : [])
        ]
      };
      pods.push(pod);
      if (!immediateRunning) {
        pushEvent('Normal', 'Scheduled', `pod/${name}`, `Successfully assigned ${dep.namespace}/${name} to ${node.name}`);
      }
      return pod;
    }

    function reconcileDeployment(dep, immediateRunning = false) {
      const active = pods.filter(p => p.deployment === dep.name && p.phase !== 'Terminating');
      const diff = dep.replicas - active.length;
      if (diff > 0) {
        for (let i = 0; i < diff; i++) {
          createPodForDeployment(dep, immediateRunning);
        }
      } else if (diff < 0) {
        const toTerminate = active.slice(diff); // last |diff| pods
        for (const p of toTerminate) {
          p.phase = 'Terminating';
          p.ready = false;
          p.phaseTimer = 0;
          p.logs.push(`[kubelet] Stopping container ${dep.name} (SIGTERM)...`);
          pushEvent('Normal', 'Killing', `pod/${p.name}`, `Stopping container ${dep.name}`);
        }
      }
    }

    function ensureService(dep) {
      if (services.has(dep.name)) return;
      const idx = services.size + 1;
      services.set(dep.name, {
        name: dep.name,
        namespace: dep.namespace,
        type: dep.name === 'vlaas-gateway' ? 'LoadBalancer' : 'ClusterIP',
        clusterIP: `10.43.0.${10 + idx}`,
        externalIP: dep.name === 'vlaas-gateway' ? '192.168.100.50' : '<none>',
        port: dep.port || 8080,
        targetPort: dep.port || 8080,
        createdAt: simTimeSec - 1800
      });
    }

    function addDeployment(cfg, immediateRunning = false) {
      const dep = {
        name: cfg.name,
        namespace: cfg.namespace || 'default',
        image: cfg.image,
        replicas: Math.max(0, Math.min(16, cfg.replicas ?? 1)),
        port: cfg.port || 8080,
        cpuReq: cfg.cpuReq || 1,
        ramReq: cfg.ramReq || 1,
        gpuReq: cfg.gpuReq || 0,
        gpuRequired: Boolean(cfg.gpuRequired),
        createdAt: immediateRunning ? simTimeSec - 2400 : simTimeSec
      };
      deployments.set(dep.name, dep);
      ensureService(dep);
      reconcileDeployment(dep, immediateRunning);
      if (cfg.keda && cfg.keda.enabled) {
        scaledObjects.set(dep.name, {
          name: `${dep.name}-scaler`,
          targetDeployment: dep.name,
          namespace: dep.namespace,
          minReplicaCount: cfg.keda.minReplicaCount ?? 0,
          maxReplicaCount: cfg.keda.maxReplicaCount ?? 6,
          cooldownPeriod: cfg.keda.cooldownPeriod ?? 15,
          triggerType: cfg.keda.triggerType || 'redis-queue',
          targetValue: cfg.keda.targetValue ?? 4,
          queueLength: 0,
          idleElapsed: 0,
          drainAccum: 0,
          state: dep.replicas > 0 ? 'active' : 'idle',
          lastScaleTime: simTimeSec
        });
      }
      return dep;
    }

    function addContainer(cfg) {
      const id = makeShortHash(`${cfg.name}-${cfg.image}-${seq++}`).slice(0, 12);
      const c = {
        id,
        name: cfg.name,
        image: cfg.image,
        command: cfg.command || '"/entrypoint.sh"',
        ports: cfg.ports || '',
        status: cfg.status || 'Up',
        createdAt: cfg.createdAt ?? simTimeSec,
        logs: cfg.logs || [
          `[docker] Container ${cfg.name} (${id}) started`,
          `[docker] Image: ${cfg.image}`,
          ...(cfg.ports ? [`[docker] Port binding active: ${cfg.ports}`] : [])
        ]
      };
      containers.push(c);
      return c;
    }

    // ---- Seed Default Grand Lab State ----
    addContainer({
      name: 'vlaas-gateway',
      image: 'almanar/vlaas-gateway:1.4',
      ports: '0.0.0.0:8080->8080/tcp',
      createdAt: simTimeSec - 3200,
      logs: [
        '[vlaas] Gateway v1.4 ready on :8080',
        '[vlaas] Connected to 8-rack k3s cluster (mcst-rack-01..08)',
        '[vlaas] Health probe OK'
      ]
    });
    addContainer({
      name: 'redis-cache',
      image: 'redis:7.2-alpine',
      ports: '0.0.0.0:6379->6379/tcp',
      createdAt: simTimeSec - 3400,
      logs: [
        '1:M Ready to accept connections tcp :6379',
        '1:M KEDA queue stream "inference:jobs" initialized'
      ]
    });
    addContainer({
      name: 'prometheus-agent',
      image: 'prom/prometheus:v2.52.0',
      ports: '0.0.0.0:9090->9090/tcp',
      createdAt: simTimeSec - 3100,
      logs: [
        'ts=info msg="Server is ready to receive web requests." addr=:9090',
        'ts=info msg="Scraping 8 k3s nodes every 15s"'
      ]
    });

    addDeployment({
      name: 'vlaas-gateway',
      namespace: 'almanar-lab',
      image: 'almanar/vlaas-gateway:1.4',
      replicas: 2,
      port: 8080,
      cpuReq: 1,
      ramReq: 2,
      gpuReq: 0
    }, true);

    addDeployment({
      name: 'almanar-lms-api',
      namespace: 'almanar-lab',
      image: 'almanar/lms-api:2.1',
      replicas: 2,
      port: 3000,
      cpuReq: 2,
      ramReq: 4,
      gpuReq: 0
    }, true);

    addDeployment({
      name: 'inference-llm-gpu',
      namespace: 'almanar-ai',
      image: 'almanar/vllm-qwen:0.5',
      replicas: 0,
      port: 8000,
      cpuReq: 4,
      ramReq: 16,
      gpuReq: 16,
      gpuRequired: true,
      keda: {
        enabled: true,
        minReplicaCount: 0,
        maxReplicaCount: 6,
        cooldownPeriod: 15,
        triggerType: 'redis-queue',
        targetValue: 3
      }
    }, true);

    addDeployment({
      name: 'prometheus-agent',
      namespace: 'monitoring',
      image: 'prom/prometheus:v2.52.0',
      replicas: 1,
      port: 9090,
      cpuReq: 1,
      ramReq: 2,
      gpuReq: 0
    }, true);

    addDeployment({
      name: 'redis-cache',
      namespace: 'almanar-lab',
      image: 'redis:7.2-alpine',
      replicas: 1,
      port: 6379,
      cpuReq: 1,
      ramReq: 1,
      gpuReq: 0
    }, true);

    // ---- Simulation Tick ----
    function step(dtSec = 0.5) {
      const dt = Math.max(0, Math.min(5, Number(dtSec) || 0));
      simTimeSec += dt;

      // 1. Advance pod phase transitions
      for (let i = pods.length - 1; i >= 0; i--) {
        const p = pods[i];
        p.phaseTimer += dt;
        if (p.phase === 'Pending' && p.phaseTimer >= 1.2) {
          p.phase = 'ContainerCreating';
          p.phaseTimer = 0;
          p.logs.push(`[kubelet] Pulling image "${p.image}" on ${p.node}`);
        } else if (p.phase === 'ContainerCreating' && p.phaseTimer >= 1.8) {
          p.phase = 'Running';
          p.ready = true;
          p.phaseTimer = 0;
          p.logs.push(`[kubelet] Started container ${p.deployment}`);
          p.logs.push(`[health] Ready probe passed (HTTP 200)`);
          pushEvent('Normal', 'Started', `pod/${p.name}`, `Started container ${p.deployment} on ${p.node}`);
        } else if (p.phase === 'Terminating' && p.phaseTimer >= 2.0) {
          pushEvent('Normal', 'SuccessfulDelete', `pod/${p.name}`, `Deleted pod ${p.name} from ${p.node}`);
          pods.splice(i, 1);
        }
      }

      // 2. KEDA 0→N→0 autoscaling loop
      for (const so of scaledObjects.values()) {
        const dep = deployments.get(so.targetDeployment);
        if (!dep) continue;

        const runningCount = pods.filter(p => p.deployment === dep.name && p.phase === 'Running').length;
        const activeCount = pods.filter(p => p.deployment === dep.name && p.phase !== 'Terminating').length;
        const termCount = pods.filter(p => p.deployment === dep.name && p.phase === 'Terminating').length;

        // If load exists, let running replicas process/drain queue gently
        if (so.queueLength > 0 && runningCount > 0) {
          so.drainAccum += dt * runningCount * 0.45;
          if (so.drainAccum >= 1) {
            const drained = Math.floor(so.drainAccum);
            so.drainAccum -= drained;
            so.queueLength = Math.max(0, so.queueLength - drained);
          }
        }

        if (so.queueLength > 0) {
          so.idleElapsed = 0;
          const desired = Math.min(
            so.maxReplicaCount,
            Math.max(so.minReplicaCount, Math.ceil(so.queueLength / Math.max(1, so.targetValue)))
          );
          if (desired > dep.replicas) {
            const prev = dep.replicas;
            dep.replicas = desired;
            so.lastScaleTime = simTimeSec;
            reconcileDeployment(dep, false);
            pushEvent('Normal', 'KEDAScaleUp', `scaledobject/${so.name}`, `Scaled ${dep.name} ${prev}->${desired} (queue=${so.queueLength})`);
          }
          so.state = runningCount < dep.replicas ? 'scaling-up' : 'active';
        } else {
          // Idle: increment cooldown timer
          if (dep.replicas > so.minReplicaCount) {
            so.idleElapsed += dt;
            if (so.idleElapsed >= so.cooldownPeriod) {
              const prev = dep.replicas;
              dep.replicas = so.minReplicaCount;
              so.lastScaleTime = simTimeSec;
              reconcileDeployment(dep, false);
              pushEvent('Normal', 'KEDAScaleDown', `scaledobject/${so.name}`, `Cooldown elapsed (${so.cooldownPeriod}s); scaled ${dep.name} ${prev}->${so.minReplicaCount}`);
              so.state = 'scaling-down';
            } else {
              so.state = 'cooling-down';
            }
          } else {
            so.idleElapsed = 0;
            so.state = termCount > 0 ? 'scaling-down' : (activeCount > 0 ? 'active' : 'idle');
          }
        }
      }
    }

    // ---- Command Execution ----
    function execCommand(rawCmd) {
      const trimmed = String(rawCmd || '').trim();
      if (!trimmed) return { ok: true, output: '', changed: false };
      const tokens = tokenize(trimmed);
      const bin = tokens[0].toLowerCase();

      if (bin === 'clear') {
        return { ok: true, output: '__CLEAR__', changed: false };
      }

      if (bin === 'help') {
        return {
          ok: true,
          changed: false,
          output: [
            'Al-Manar Grand Lab — Docker / k3s / KEDA Terminal Commands:',
            '  docker ps [-a]',
            '  docker run [--name X] [-d] [-p A:B] <image>',
            '  docker stop <name|id>   | docker rm <name|id> | docker logs <name|id>',
            '  kubectl get pods|deployments|deploy|nodes|svc|scaledobject|all [-o wide]',
            '  kubectl apply -f <llm-worker.yaml|nginx-lab.yaml|ai-vision.yaml|name>',
            '  kubectl scale deploy/<name> --replicas=<N>',
            '  kubectl logs <pod-or-deploy> [--tail=N]',
            '  kubectl delete pod|deploy <name>',
            '  kubectl describe node|pod <name>',
            '  keda status | keda trigger <name> [burstSize] | keda idle <name>',
            '  clear | help'
          ].join('\n')
        };
      }

      if (bin === 'docker') return execDocker(tokens.slice(1));
      if (bin === 'kubectl') return execKubectl(tokens.slice(1));
      if (bin === 'keda') return execKeda(tokens.slice(1));

      return {
        ok: false,
        changed: false,
        output: `Command not found: ${tokens[0]}. Type 'help' for supported commands.`
      };
    }

    function findContainer(ref) {
      return containers.find(c => c.name === ref || c.id === ref || c.id.startsWith(ref));
    }

    function execDocker(args) {
      const sub = (args[0] || '').toLowerCase();
      if (sub === 'ps') {
        const showAll = args.includes('-a') || args.includes('--all');
        const list = showAll ? containers : containers.filter(c => c.status === 'Up');
        if (list.length === 0) {
          return { ok: true, changed: false, output: 'CONTAINER ID   IMAGE   COMMAND   CREATED   STATUS   PORTS   NAMES' };
        }
        const rows = list.map(c => [
          c.id,
          c.image,
          c.command,
          `${formatDuration(simTimeSec - c.createdAt)} ago`,
          c.status === 'Up' ? `Up ${formatDuration(simTimeSec - c.createdAt)}` : 'Exited (0)',
          c.ports,
          c.name
        ]);
        return {
          ok: true,
          changed: false,
          output: formatTable(['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'], rows)
        };
      }

      if (sub === 'run') {
        let name = '';
        let ports = '';
        let image = '';
        for (let i = 1; i < args.length; i++) {
          const a = args[i];
          if (a === '-d' || a === '--detach') continue;
          if (a === '--name' && args[i + 1]) { name = args[++i]; continue; }
          if (a.startsWith('--name=')) { name = a.slice(7); continue; }
          if ((a === '-p' || a === '--publish') && args[i + 1]) {
            const rawP = args[++i];
            const [hostP, contP] = rawP.split(':');
            ports = `0.0.0.0:${hostP}->${contP || hostP}/tcp`;
            continue;
          }
          if (a.startsWith('-')) continue;
          if (!image) { image = a; }
        }
        if (!image) {
          return { ok: false, changed: false, output: 'docker run: missing <image>. Usage: docker run [--name X] [-d] [-p A:B] <image>' };
        }
        if (!name) {
          const base = image.split('/').pop().split(':')[0];
          name = `${base}-${nextId('c').slice(2)}`;
        }
        if (containers.some(c => c.name === name)) {
          return { ok: false, changed: false, output: `docker: Error response from daemon: Conflict. The container name "/${name}" is already in use.` };
        }
        const c = addContainer({ name, image, ports, status: 'Up', createdAt: simTimeSec });
        return { ok: true, changed: true, output: `${c.id}  (${c.name} running ${c.image}${ports ? ' on ' + ports : ''})` };
      }

      if (sub === 'stop') {
        const ref = args[1];
        if (!ref) return { ok: false, changed: false, output: 'docker stop: requires a container name or ID' };
        const c = findContainer(ref);
        if (!c) return { ok: false, changed: false, output: `Error response from daemon: No such container: ${ref}` };
        c.status = 'Exited';
        c.logs.push(`[docker] Received SIGTERM, container stopped`);
        return { ok: true, changed: true, output: c.name };
      }

      if (sub === 'rm') {
        const ref = args[1];
        if (!ref) return { ok: false, changed: false, output: 'docker rm: requires a container name or ID' };
        const idx = containers.findIndex(c => c.name === ref || c.id === ref || c.id.startsWith(ref));
        if (idx === -1) return { ok: false, changed: false, output: `Error response from daemon: No such container: ${ref}` };
        const [removed] = containers.splice(idx, 1);
        return { ok: true, changed: true, output: removed.name };
      }

      if (sub === 'logs') {
        const ref = args[1];
        if (!ref) return { ok: false, changed: false, output: 'docker logs: requires a container name or ID' };
        const c = findContainer(ref);
        if (!c) return { ok: false, changed: false, output: `Error response from daemon: No such container: ${ref}` };
        return { ok: true, changed: false, output: c.logs.join('\n') };
      }

      return { ok: false, changed: false, output: `docker: '${sub}' is not a supported subcommand. Try 'help'.` };
    }

    function execKubectl(args) {
      const sub = (args[0] || '').toLowerCase();

      if (sub === 'get') {
        const rawRes = (args[1] || '').toLowerCase();
        const wide = args.includes('-o') && args.includes('wide') || args.includes('-owide');

        const renderPods = () => {
          if (pods.length === 0) return 'No resources found.';
          const headers = wide
            ? ['NAMESPACE', 'NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', 'IP', 'NODE']
            : ['NAMESPACE', 'NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE'];
          const rows = pods.map(p => {
            const base = [
              p.namespace,
              p.name,
              p.ready ? '1/1' : '0/1',
              p.phase,
              p.restarts,
              formatDuration(simTimeSec - p.createdAt)
            ];
            return wide ? [...base, p.ip, p.node] : base;
          });
          return formatTable(headers, rows);
        };

        const renderDeployments = () => {
          const list = Array.from(deployments.values());
          if (list.length === 0) return 'No resources found.';
          const headers = wide
            ? ['NAMESPACE', 'NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE', 'IMAGES']
            : ['NAMESPACE', 'NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE'];
          const rows = list.map(d => {
            const readyCount = pods.filter(p => p.deployment === d.name && p.phase === 'Running').length;
            const activeCount = pods.filter(p => p.deployment === d.name && p.phase !== 'Terminating').length;
            const base = [
              d.namespace,
              d.name,
              `${readyCount}/${d.replicas}`,
              activeCount,
              readyCount,
              formatDuration(simTimeSec - d.createdAt)
            ];
            return wide ? [...base, d.image] : base;
          });
          return formatTable(headers, rows);
        };

        const renderNodes = () => {
          const headers = wide
            ? ['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION', 'INTERNAL-IP', 'CPU/RAM/GPU']
            : ['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'];
          const rows = nodes.map(n => {
            const base = [n.name, n.status, n.role, formatDuration(simTimeSec), n.k3sVersion];
            return wide ? [...base, n.ip, `${n.cpuCores}c/${n.ramGB}G/${n.gpuVramGB}G`] : base;
          });
          return formatTable(headers, rows);
        };

        const renderSvc = () => {
          const list = Array.from(services.values());
          const rows = list.map(s => [
            s.namespace,
            s.name,
            s.type,
            s.clusterIP,
            s.externalIP,
            `${s.port}/TCP`,
            formatDuration(simTimeSec - s.createdAt)
          ]);
          return formatTable(['NAMESPACE', 'NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'], rows);
        };

        const renderScaledObjects = () => {
          const list = Array.from(scaledObjects.values());
          if (list.length === 0) return 'No ScaledObjects found.';
          const rows = list.map(so => [
            so.namespace,
            so.name,
            so.targetDeployment,
            so.minReplicaCount,
            so.maxReplicaCount,
            so.triggerType,
            so.queueLength,
            so.state
          ]);
          return formatTable(['NAMESPACE', 'NAME', 'SCALETARGET', 'MIN', 'MAX', 'TRIGGER', 'QUEUE', 'STATE'], rows);
        };

        if (rawRes === 'pods' || rawRes === 'pod' || rawRes === 'po') {
          return { ok: true, changed: false, output: renderPods() };
        }
        if (rawRes === 'deployments' || rawRes === 'deployment' || rawRes === 'deploy') {
          return { ok: true, changed: false, output: renderDeployments() };
        }
        if (rawRes === 'nodes' || rawRes === 'node' || rawRes === 'no') {
          return { ok: true, changed: false, output: renderNodes() };
        }
        if (rawRes === 'svc' || rawRes === 'service' || rawRes === 'services') {
          return { ok: true, changed: false, output: renderSvc() };
        }
        if (rawRes === 'scaledobject' || rawRes === 'scaledobjects' || rawRes === 'so') {
          return { ok: true, changed: false, output: renderScaledObjects() };
        }
        if (rawRes === 'all') {
          return {
            ok: true,
            changed: false,
            output: [
              '=== PODS ===', renderPods(),
              '', '=== DEPLOYMENTS ===', renderDeployments(),
              '', '=== SERVICES ===', renderSvc(),
              '', '=== SCALEDOBJECTS (KEDA) ===', renderScaledObjects()
            ].join('\n')
          };
        }
        return { ok: false, changed: false, output: `error: the server doesn't have a resource type "${rawRes}"` };
      }

      if (sub === 'apply') {
        const fIdx = args.indexOf('-f');
        const target = fIdx !== -1 ? args[fIdx + 1] : args[1];
        if (!target) {
          return { ok: false, changed: false, output: 'error: must specify -f <filename-or-preset>' };
        }
        const preset = PRESETS[target] || PRESETS[`${target}.yaml`];
        if (preset) {
          const exists = deployments.has(preset.name);
          addDeployment(preset, false);
          return {
            ok: true,
            changed: true,
            output: [
              `deployment.apps/${preset.name} ${exists ? 'configured' : 'created'}`,
              `service/${preset.name} ${exists ? 'unchanged' : 'created'}`,
              ...(preset.keda && preset.keda.enabled ? [`scaledobject.keda.sh/${preset.name}-scaler ${exists ? 'configured' : 'created'}`] : [])
            ].join('\n')
          };
        }
        // Inline name fallback
        const cleanName = target.replace(/\.ya?ml$/i, '').replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'custom-app';
        const isGpu = /gpu|llm|ai|vision/.test(cleanName);
        addDeployment({
          name: cleanName,
          namespace: isGpu ? 'almanar-ai' : 'almanar-lab',
          image: isGpu ? `almanar/${cleanName}:latest` : `nginx:1.27-alpine`,
          replicas: 1,
          port: 8080,
          cpuReq: isGpu ? 4 : 1,
          ramReq: isGpu ? 8 : 2,
          gpuReq: isGpu ? 12 : 0,
          gpuRequired: isGpu
        }, false);
        return {
          ok: true,
          changed: true,
          output: `deployment.apps/${cleanName} created\nservice/${cleanName} created`
        };
      }

      if (sub === 'scale') {
        let depName = '';
        let replicas = null;
        for (let i = 1; i < args.length; i++) {
          const a = args[i];
          if (a.startsWith('--replicas=')) {
            replicas = parseInt(a.split('=')[1], 10);
          } else if (a === '--replicas' && args[i + 1]) {
            replicas = parseInt(args[++i], 10);
          } else if (a.includes('/')) {
            depName = a.split('/')[1];
          } else if (a === 'deploy' || a === 'deployment' || a === 'deployments') {
            if (args[i + 1]) depName = args[++i];
          } else if (!depName) {
            depName = a;
          }
        }
        if (!depName || replicas === null || Number.isNaN(replicas)) {
          return { ok: false, changed: false, output: 'Usage: kubectl scale deploy/<name> --replicas=<N>' };
        }
        const dep = deployments.get(depName);
        if (!dep) {
          return { ok: false, changed: false, output: `Error from server (NotFound): deployments.apps "${depName}" not found` };
        }
        dep.replicas = Math.max(0, Math.min(12, replicas));
        reconcileDeployment(dep, false);
        return { ok: true, changed: true, output: `deployment.apps/${dep.name} scaled` };
      }

      if (sub === 'logs') {
        let target = '';
        let tail = null;
        for (let i = 1; i < args.length; i++) {
          const a = args[i];
          if (a.startsWith('--tail=')) {
            tail = parseInt(a.split('=')[1], 10);
          } else if (a === '--tail' && args[i + 1]) {
            tail = parseInt(args[++i], 10);
          } else if (!target && !a.startsWith('-')) {
            target = a;
          }
        }
        if (!target) return { ok: false, changed: false, output: 'Usage: kubectl logs <pod-or-deploy> [--tail=N]' };
        const cleanTarget = target.includes('/') ? target.split('/')[1] : target;
        const pod = pods.find(p => p.name === cleanTarget) || pods.find(p => p.deployment === cleanTarget);
        if (!pod) {
          return { ok: false, changed: false, output: `Error from server (NotFound): pods "${cleanTarget}" not found` };
        }
        const lines = (tail && tail > 0) ? pod.logs.slice(-tail) : pod.logs;
        return { ok: true, changed: false, output: lines.join('\n') };
      }

      if (sub === 'delete') {
        let kind = (args[1] || '').toLowerCase();
        let name = args[2] || '';
        if (kind.includes('/')) {
          [kind, name] = kind.split('/');
        }
        if (!name) return { ok: false, changed: false, output: 'Usage: kubectl delete pod|deploy <name>' };
        if (kind === 'pod' || kind === 'po') {
          const p = pods.find(x => x.name === name);
          if (!p) return { ok: false, changed: false, output: `Error from server (NotFound): pods "${name}" not found` };
          p.phase = 'Terminating';
          p.ready = false;
          p.phaseTimer = 0;
          return { ok: true, changed: true, output: `pod "${p.name}" deleted` };
        }
        if (kind === 'deploy' || kind === 'deployment' || kind === 'deployments') {
          const dep = deployments.get(name);
          if (!dep) return { ok: false, changed: false, output: `Error from server (NotFound): deployments.apps "${name}" not found` };
          dep.replicas = 0;
          reconcileDeployment(dep, false);
          deployments.delete(name);
          services.delete(name);
          scaledObjects.delete(name);
          return { ok: true, changed: true, output: `deployment.apps "${name}" deleted` };
        }
        return { ok: false, changed: false, output: `Unsupported delete resource type "${kind}". Use pod or deploy.` };
      }

      if (sub === 'describe') {
        let kind = (args[1] || '').toLowerCase();
        let name = args[2] || '';
        if (kind.includes('/')) [kind, name] = kind.split('/');
        if (!name) return { ok: false, changed: false, output: 'Usage: kubectl describe node|pod <name>' };

        if (kind === 'node' || kind === 'no') {
          const n = nodes.find(x => x.name === name);
          if (!n) return { ok: false, changed: false, output: `Error from server (NotFound): nodes "${name}" not found` };
          const st = getNodePodStats(n.name);
          const nPods = pods.filter(p => p.node === n.name);
          return {
            ok: true,
            changed: false,
            output: [
              `Name:               ${n.name}`,
              `Roles:              ${n.role}`,
              `Status:             ${n.status}`,
              `InternalIP:         ${n.ip}`,
              `OS Image:           ${n.osImage}`,
              `Container Runtime:  ${n.containerRuntime}`,
              `Capacity:           cpu=${n.cpuCores}, memory=${n.ramGB}Gi, nvidia.com/gpu-vram=${n.gpuVramGB}Gi`,
              `Allocated:          cpu=${st.cpuUsed.toFixed(1)}, memory=${st.ramUsed.toFixed(1)}Gi, gpu-vram=${st.gpuUsed.toFixed(1)}Gi`,
              `Non-terminated Pods (${nPods.length} in total):`,
              ...(nPods.length ? nPods.map(p => `  ${p.namespace}/${p.name}  [${p.phase}]  (${p.cpuReq}c/${p.ramReq}G/${p.gpuReq}G-GPU)`) : ['  <none>'])
            ].join('\n')
          };
        }

        if (kind === 'pod' || kind === 'po') {
          const p = pods.find(x => x.name === name || x.deployment === name);
          if (!p) return { ok: false, changed: false, output: `Error from server (NotFound): pods "${name}" not found` };
          return {
            ok: true,
            changed: false,
            output: [
              `Name:       ${p.name}`,
              `Namespace:  ${p.namespace}`,
              `Node:       ${p.node}`,
              `Status:     ${p.phase}`,
              `Ready:      ${p.ready}`,
              `IP:         ${p.ip}`,
              `Image:      ${p.image}`,
              `Requests:   cpu=${p.cpuReq}, memory=${p.ramReq}Gi, gpu-vram=${p.gpuReq}Gi`,
              `Age:        ${formatDuration(simTimeSec - p.createdAt)}`
            ].join('\n')
          };
        }
        return { ok: false, changed: false, output: `Usage: kubectl describe node|pod <name>` };
      }

      return { ok: false, changed: false, output: `kubectl: '${sub}' is not a supported command. Try 'help'.` };
    }

    function findScaledObject(ref) {
      if (!ref) return null;
      return scaledObjects.get(ref) || Array.from(scaledObjects.values()).find(s => s.name === ref || s.targetDeployment === ref) || null;
    }

    function execKeda(args) {
      const sub = (args[0] || 'status').toLowerCase();
      if (sub === 'status') {
        const list = Array.from(scaledObjects.values());
        if (list.length === 0) return { ok: true, changed: false, output: 'No KEDA ScaledObjects configured.' };
        const rows = list.map(so => {
          const dep = deployments.get(so.targetDeployment);
          const curRep = dep ? dep.replicas : 0;
          const runRep = pods.filter(p => p.deployment === so.targetDeployment && p.phase === 'Running').length;
          return [
            so.name,
            so.targetDeployment,
            `${so.minReplicaCount}->${so.maxReplicaCount}`,
            `${runRep}/${curRep}`,
            so.queueLength,
            `${so.idleElapsed.toFixed(0)}/${so.cooldownPeriod}s`,
            so.state
          ];
        });
        return {
          ok: true,
          changed: false,
          output: formatTable(['SCALEDOBJECT', 'TARGET', 'RANGE', 'READY/DESIRED', 'QUEUE', 'COOLDOWN', 'STATE'], rows)
        };
      }

      if (sub === 'trigger') {
        const name = args[1] || 'inference-llm-gpu';
        const burst = Math.max(1, parseInt(args[2] || '12', 10) || 12);
        const so = findScaledObject(name);
        if (!so) {
          return { ok: false, changed: false, output: `KEDA ScaledObject not found for "${name}".` };
        }
        so.queueLength += burst;
        so.idleElapsed = 0;
        so.state = 'scaling-up';
        // Trigger immediate evaluation so caller sees instant replica intent
        const dep = deployments.get(so.targetDeployment);
        if (dep) {
          const desired = Math.min(so.maxReplicaCount, Math.max(so.minReplicaCount, Math.ceil(so.queueLength / Math.max(1, so.targetValue))));
          if (desired > dep.replicas) {
            dep.replicas = desired;
            reconcileDeployment(dep, false);
          }
        }
        pushEvent('Normal', 'KEDATrigger', `scaledobject/${so.name}`, `Burst +${burst} jobs (queue=${so.queueLength})`);
        return {
          ok: true,
          changed: true,
          output: `KEDA trigger applied on ${so.targetDeployment}: queue=${so.queueLength} (+${burst}), desired replicas=${dep ? dep.replicas : 0} (0->N scaling initiated).`
        };
      }

      if (sub === 'idle') {
        const name = args[1] || 'inference-llm-gpu';
        const so = findScaledObject(name);
        if (!so) {
          return { ok: false, changed: false, output: `KEDA ScaledObject not found for "${name}".` };
        }
        so.queueLength = 0;
        so.drainAccum = 0;
        so.idleElapsed = so.cooldownPeriod;
        so.state = 'cooling-down';
        pushEvent('Normal', 'KEDAIdle', `scaledobject/${so.name}`, `Queue drained to 0; cooldown reached (${so.cooldownPeriod}s)`);
        return {
          ok: true,
          changed: true,
          output: `KEDA ${so.targetDeployment} forced idle: queue=0, cooldown elapsed (${so.cooldownPeriod}s). Scaling down N->0.`
        };
      }

      return { ok: false, changed: false, output: `keda: unknown subcommand '${sub}'. Use status | trigger | idle.` };
    }

    function getSnapshot() {
      let totalCpu = 0, usedCpu = 0;
      let totalRam = 0, usedRam = 0;
      let totalGpu = 0, usedGpu = 0;
      let runningPods = 0, pendingPods = 0, terminatingPods = 0, errorPods = 0;

      const nodeSnapshots = nodes.map(n => {
        const st = getNodePodStats(n.name);
        totalCpu += n.cpuCores; usedCpu += st.cpuUsed;
        totalRam += n.ramGB; usedRam += st.ramUsed;
        totalGpu += n.gpuVramGB; usedGpu += st.gpuUsed;
        runningPods += st.running;
        pendingPods += st.pending;
        terminatingPods += st.terminating;
        errorPods += st.error;

        let podStatus = 'idle';
        if (st.error > 0) podStatus = 'error';
        else if (st.pending > 0) podStatus = 'pending';
        else if (st.terminating > 0 && st.running === 0) podStatus = 'terminating';
        else if (st.terminating > 0) podStatus = 'terminating';
        else if (st.running > 0) podStatus = 'running';

        return {
          name: n.name,
          rackIndex: n.rackIndex,
          role: n.role,
          status: n.status,
          ip: n.ip,
          k3sVersion: n.k3sVersion,
          cpuCores: n.cpuCores,
          ramGB: n.ramGB,
          gpuVramGB: n.gpuVramGB,
          cpuUsed: Number(st.cpuUsed.toFixed(1)),
          ramUsed: Number(st.ramUsed.toFixed(1)),
          gpuUsed: Number(st.gpuUsed.toFixed(1)),
          podCount: st.running + st.pending + st.terminating + st.error,
          runningCount: st.running,
          pendingCount: st.pending,
          terminatingCount: st.terminating,
          errorCount: st.error,
          podStatus
        };
      });

      const soList = Array.from(scaledObjects.values()).map(s => ({ ...s }));
      const totalQueueDepth = soList.reduce((acc, s) => acc + s.queueLength, 0);
      const depList = Array.from(deployments.values()).map(d => ({
        ...d,
        readyReplicas: pods.filter(p => p.deployment === d.name && p.phase === 'Running').length
      }));

      return {
        simTimeSec,
        nodes: nodeSnapshots,
        containers: containers.map(c => ({ ...c })),
        pods: pods.map(p => ({ ...p, logs: undefined })),
        deployments: depList,
        services: Array.from(services.values()).map(s => ({ ...s })),
        scaledObjects: soList,
        load: {
          totalQueueDepth,
          avgCpuPct: totalCpu > 0 ? Math.round((usedCpu / totalCpu) * 100) : 0,
          avgRamPct: totalRam > 0 ? Math.round((usedRam / totalRam) * 100) : 0,
          avgGpuPct: totalGpu > 0 ? Math.round((usedGpu / totalGpu) * 100) : 0,
          runningPods,
          pendingPods,
          terminatingPods,
          errorPods,
          totalReplicas: depList.reduce((acc, d) => acc + d.replicas, 0),
          activeScaledObjects: soList.filter(s => s.state !== 'idle').length
        },
        events: events.slice(-15)
      };
    }

    return {
      execCommand,
      step,
      getSnapshot,
      PRESETS: Object.keys(PRESETS)
    };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createK3sDockerEngine };
  }
  if (typeof window !== 'undefined') {
    window.V10_07_STATE_ENGINE = { createK3sDockerEngine };
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
