# Contributing to M.GH.AL | VLaaS v6.0

Maintained by **Mohammad Ghaleb Alaosimi / محمد غالب العصيمي** & **Arafat Al-Kamil / عرفات الكامل** — **Al-Manar College for Science & Technology / كلية المنار للعلوم والتكنولوجيا**.

## Branching & Local QA

Create short-lived branches (`feat/*`, `fix/*`, `docs/*`) from `main` and run all cumulative QA gates before opening a PR:

```bash
python3 scripts/verify_repo_r01.py
python3 scripts/verify_r02_hardware.py
python3 scripts/verify_r03_os.py
python3 scripts/verify_r05_datacenter.py
python3 scripts/verify_r06_backend.py
python3 scripts/verify_r07_living_minimap.py
python3 scripts/verify_r08_devops.py
```

## Strict Brand Palette Rules

Only the 8 approved M.GH.AL brand hex codes are permitted in UI/3D modules:
- Deep Burgundy: `#6D1838`, `#4B0F26`, `#2E0918`
- Warm Ivory: `#F5F0E6`, `#FFFDF9`
- Antique Gold: `#C5A15A`, `#E6D1A1`, `#8B6F36`
