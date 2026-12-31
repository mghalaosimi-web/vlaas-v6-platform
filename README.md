# M.GH.AL | VLaaS v6.0 — Living 3D AI Cloud Lab

> ## ⚠️ تنبيه وتوجيه عاجل للوكيل القادم (URGENT HANDOFF PROMPT FOR NEXT AI AGENT)
>
> **اقرأ هذا قبل كتابة أي سطر كود:**
>
> 1. **الوضع الحالي غير مكتمل ولا يرقى للمطلوب:** التصميم ثلاثي الأبعاد الحالي في `campus-v10/AlManar_College_V10_Grand_Lab_Linux_Offline.html` يفتقر إلى **الفن المعماري الواقعي**، وبوابة الكلية والمبنى من الخارج والداخل والمشي الواقعي والتفاصيل الهندسية تحتاج إلى إعادة بناء وتجسيد احترافي حقيقي وليس أشكالاً هندسية بسيطة.
> 2. **خطوتك الأولى الإلزامية قبل أي تعديل برمجي:**
>    - **اطلب من المستخدم (محمد غالب العصيمي) إرسال الصور الحقيقية** للبوابة الرئيسية، الواجهة الخارجية، الشارع، القاعات، والمعامل.
>    - **اطلب من المستخدم وصف كل دور ومرفق بالتفصيل** (الأدوار F1–F6 والسطح F7، توزيع الغرف، الألوان، الإضاءة، الشخصيات، وطريقة المشي والحركة).
> 3. **هدفك:** بعد استلام الصور والوصف من المستخدم، قم بتجسيد وتجسيـم المبنى والبوابة والقاعات والشخصيات **كما هي في الواقع تماماً** بأعلى جودة معمارية وإضاءة ومشي واقعي، مع التحقق البصري الفعلي من كل زاوية.
>
> **Instructions for the Next AI Agent:**
> - Do **NOT** assume or guess the 3D campus layout or architecture. The current 3D build lacks realistic architectural artistry, realistic walking physics, and faithful gate/interior modeling.
> - **First**, ask the user for the **real reference photos** (gate, exterior, interior halls, labs) and ask the user to **describe every floor and room** in detail.
> - **Then**, model and sculpt the 3D gate, exterior, floors, realistic walking, and characters faithfully to match the real college from those photos and descriptions.

---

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

---

## Project Ownership & Developer Links | الملكية وروابط المطور

**Project:** VLaaS v6 Platform  
**Engineering Identity:** M.GH.AL  
**Developer:** Mohammed Ghaleb Alaosimi  
**Role:** Full-Stack Developer · Software Engineer · IT Student  
**Part of the M.GH.AL Technology Ecosystem** — Developed and maintained by **Mohammed Ghaleb Alaosimi**.

### Project & Portfolio Links | روابط المشروع والموقع الرسمي

- **Repository:** [VLaaS v6 Platform on GitHub](https://github.com/mghalaosimi-web/vlaas-v6-platform)
- **Live Website (Cloudflare Pages):** [mghalaosimi.pages.dev](https://mghalaosimi.pages.dev)
- **M.GH.AL Official Portfolio (Vercel):** [mghalaosimi-web.vercel.app](https://mghalaosimi-web.vercel.app)

### Developer & Professional Profiles | الملف المهني للمطور

- **GitHub:** [mghalaosimi-web](https://github.com/mghalaosimi-web)
- **LinkedIn:** [Mohammed Alaosimi](https://www.linkedin.com/in/mohammed-alaosimi-038155443/)
- **ORCID:** [0009-0000-6007-3170](https://orcid.org/0009-0000-6007-3170)
- **Credly:** [Mohammed Ghaleb Al-Aosimi](https://www.credly.com/users/mohammed-ghaleb-al-aosimi)

### Contact & Social Links | روابط التواصل

- **Instagram:** [@q_v94](https://www.instagram.com/q_v94/)
- **TikTok:** [@m.gh.al.2006](https://www.tiktok.com/@m.gh.al.2006)
