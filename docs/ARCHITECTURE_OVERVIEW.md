# M.GH.AL | VLaaS v6.0 — Architecture Overview

**Authors:** Mohammad Ghaleb Alaosimi & Arafat Al-Kamil
**Institution:** Al-Manar College for Science & Technology
**License:** MIT | **Cost Baseline:** $0 Open-Source

## Directory Responsibilities
- `frontend/`: Standalone 100% offline 3D WebGL lab (`index.html`, `modules/*.html`, local `vendor/three/`).
- `backend/`: Cloud API layer (REST + WebSocket telemetry + JWT auth, built in Round 06).
- `infra/k8s/`: Production Kubernetes/k3s manifests (`00-namespace.yaml` through `04-local-registry.yaml`).
- `infra/nginx/`: Lightweight Alpine Nginx MIME & caching config for `.mjs`/`.js` ES modules.
- `scripts/`: Automated DevSecOps QA gates (`verify_repo_r01.py`).
- `.github/workflows/`: CI/CD & GitHub Pages automation.
