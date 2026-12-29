# M.GH.AL | VLaaS v6.0 — Living 3D AI Cloud Lab

**منصة المختبرات السحابية الافتراضية ثلاثية الأبعاد (Virtual Labs as a Service — v6.0)**  
إعداد: **محمد غالب العصيمي (Mohammad Ghaleb Alaosimi)** و**عرفات الكامل (Arafat Al-Kamil)**  
**كلية المنار للعلوم والتكنولوجيا (Al-Manar College for Science & Technology)**

---

## نظرة عامة (Overview)
منصة تعليمية وتقنية متكاملة ثلاثية الأبعاد مبنية بالكامل على مكدس مفتوح المصدر وتكلفة تشغيل سحابي **\$0** مع دعم كامل للعمل بدون إنترنت (Offline-First PWA & Local Desktop Launcher)، وهوية بصرية عنابية-عاجية-ذهبية صارمة (`M.GH.AL`).

## الوحدات والواجهات (Frontend Modules)
| الوحدة | المسار | الوظيفة |
|---|---|---|
| البوابة الرئيسية | `frontend/index.html` | لوحة التنقل الرئيسية، PWA، وحالة الاتصال السحابي (`ONLINE`/`OFFLINE`) |
| القاعة المخبرية الحية 3D | `frontend/modules/lab-hall.html` | بيئة 3D واقعية (6 محطات عمل، 8 سويتشات، UPS/CRAC)، نظام `VLaaS OS`، الشخصيات الحية، الخريطة المصغرة 2D، وحاكم الأداء 60 FPS |
| نظام التشغيل المدمج | `frontend/modules/vlaas-os.html` | سطح مكتب تفاعلي، طرفية أوامر محلية، استوديو كود، متصفح، ومدير ملفات |
| التوأم الرقمي لمركز البيانات | `frontend/modules/digital-twin.html` | محاكاة مركز البيانات، التبديل الساخن (Hot-Swap NVMe/GPU)، الرؤية الحرارية، وسجل NOC |
| ميدان الأمن السيبراني 3D | `frontend/modules/cyber-range.html` | سيناريوهات دفاع وهجوم سيبراني تفاعلية ثلاثية الأبعاد |
| مساحة العمل المقسمة | `frontend/modules/split-workspace.html` | بيئة تطبيق عملي متزامنة (كود + معاينة/طرفية) |
| غرفة عمليات المحاضر | `frontend/modules/instructor.html` | مراقبة الطلاب، التقييم اللحظي، وإدارة السيناريوهات |
| لوحة الإدارة والتحكم | `frontend/modules/admin.html` | إدارة الحصص والموارد والصلاحيات |

## التشغيل السريع (Quick Start — Offline Desktop)
```bash
# Windows: انقر نقرتين على START_VLAAS_WINDOWS.bat أو نفّذ:
python start_vlaas.py

# macOS / Linux:
chmod +x start_vlaas_mac_linux.sh && ./start_vlaas_mac_linux.sh
```
يفتح التطبيق تلقائياً على: `http://127.0.0.1:8080/index.html`

## البنية الخلفية والنشر السحابي المجاني (`$0`)
- **Node.js Express API (`backend/node-api/server.js`)**: منفذ `NODE_API_PORT=8080`، توثيق HS256 JWT بدون اعتمادات خارجية، وتوثيق درجات SHA-256 عبر `/api/v1/grade/verify`.
- **FastAPI Telemetry (`backend/fastapi-api/main.py`)**: منفذ `FASTAPI_PORT=8000`، بث لحظي عبر WebSocket `/ws/telemetry`.
- **PostgreSQL / Supabase (`infra/db/schema.sql`, `seed.sql`)**: 6 جداول علائقية متكاملة.
- **ملفات النشر الجاهزة**: `.github/workflows/deploy-pages.yml`، `vercel.json`، `netlify.toml`، `render.yaml`، `Dockerfile`، `docker-compose.yml`، و`infra/k8s/`.
- راجع دليل النشر الكامل في `docs/CLOUD_DEPLOYMENT_GUIDE.md` وأوامر الرفع في `GITHUB_UPLOAD_COMMANDS.txt`.

## بوابات ضمان الجودة التراكمية (9 Automated QA Gates)
| البوابة | السكريبت | النطاق |
|---|---|---|
| R01 | `scripts/verify_repo_r01.py` | بنية المستودع وملفات النشر السحابي |
| R02 | `scripts/verify_r02_hardware.py` | العتاد الواقعي 3D (محطات العمل، السويتشات، UPS/CRAC) |
| R03 | `scripts/verify_r03_os.py` | نظام التشغيل المدمج `VLaaS OS` والـ Raycaster |
| R05 | `scripts/verify_r05_datacenter.py` | التبديل الساخن لمركز البيانات، الرؤية الحرارية، وسجل NOC |
| R06 | `scripts/verify_r06_backend.py` | الواجهة الخلفية Node/FastAPI، الجداول، و`cloud-bridge.js` |
| R07 | `scripts/verify_r07_living_minimap.py` | الفريق الحي، الخريطة المصغرة 2D، المخرج الذكي، والصوت المكاني |
| R08 | `scripts/verify_r08_devops.py` | خطوط GitHub Actions CI/CD وحوكمة المستودع |
| R09 | `scripts/verify_r09_pwa_qa.py` | تطبيق PWA، Service Worker، حاكم الأداء 60 FPS، وتجاوب الجوال |
| R10 | `scripts/verify_r10_golden_release.py` | اختبار الدخان الحي (HTTP 200 + MIME) والفحص الأمني الشامل |

## الهوية البصرية الصارمة (M.GH.AL Brand Palette)
- **Deep Burgundy**: `#6D1838` | `#4B0F26` | `#2E0918`
- **Warm Ivory**: `#F5F0E6` | `#FFFDF9`
- **Antique Gold**: `#C5A15A` | `#E6D1A1` | `#8B6F36`

## الترخيص (License)
مرخص بموجب رخصة **MIT (2026)** — راجع ملف `LICENSE`.
