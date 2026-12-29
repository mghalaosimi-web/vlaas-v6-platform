# دليل النشر السحابي المجاني ($0) — M.GH.AL | VLaaS v6.0

> **المؤلفون / Authors:** محمد غالب العصيمي وعرفات الكامل (Mohammad Ghaleb Alaosimi & Arafat Al-Kamil)  
> **المؤسسة / Institution:** كلية المنار للعلوم والتكنولوجيا (Al-Manar College for Science & Technology)  
> **التكلفة الإجمالية:** `$0/month` عبر الباقات المجانية بدون بطاقة ائتمان

## 1. رفع المستودع إلى GitHub

```bash
git init
git add .
git commit -m "feat(vlaas-v6): release zero-cost cloud virtual lab platform"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

## 2. تفعيل GitHub Pages تلقائياً
1. افتح المستودع على GitHub → **Settings → Pages → Build and deployment → Source**.
2. اختر **GitHub Actions** (يعمل تلقائياً عبر `.github/workflows/deploy-pages.yml` لنشر `frontend/`).
3. الرابط المباشر: `https://<YOUR_GITHUB_USERNAME>.github.io/<YOUR_REPO_NAME>/`.

## 3. نشر الواجهة الأمامية `frontend/` ($0)
- **Vercel:** استورد المستودع (يقرأ `vercel.json` تلقائياً) أو نفّذ `npx vercel --prod`.
- **Netlify:** استورد المستودع (يقرأ `netlify.toml` تلقائياً) أو نفّذ `npx netlify-cli deploy --prod --dir=frontend`.
- **Cloudflare Pages:** اربط المستودع وحدد **Build output directory** = `frontend` بدون أمر بناء.

## 4. نشر الخلفية السحابية Backend ($0)
اختر `backend/node-api` أو `backend/fastapi-api` وولّد مفتاح JWT عشوائياً محلياً:

```bash
openssl rand -hex 32
```

- **Render:** اختر **New → Blueprint** واختر المستودع (`render.yaml`) وأضف `VLAAS_JWT_SECRET` و`CORS_ORIGINS` و`DATABASE_URL` في Environment Variables فقط (لا ترفعها إلى Git).
- **Railway:** اختر **Deploy from GitHub repo**، اضبط Root Directory إلى `backend/node-api` أو `backend/fastapi-api` وأضف نفس متغيرات البيئة.

## 5. تهيئة قاعدة البيانات Supabase PostgreSQL ($0)
1. أنشئ مشروعاً مجانياً في Supabase وافتح **SQL Editor → New query**.
2. نفّذ `infra/db/schema.sql` أولاً (6 جداول Idempotent + فهارس + Trigger).
3. نفّذ `infra/db/seed.sql` ثانياً (`ON CONFLICT DO NOTHING`).
4. انسخ رابط `DATABASE_URL` من إعدادات Supabase إلى Render أو Railway.

## 6. التحقق من الجسر السحابي `frontend/js/cloud-bridge.js`

```javascript
VLaaSCloudBridge.setApiBase('https://<YOUR_BACKEND_DOMAIN>');
VLaaSCloudBridge.probeHealth().then(console.log);
```

- عند توفر الخادم يعمل المختبر بوضع `ONLINE` مع بث WebSocket حي.
- عند انقطاع الشبكة أو سكون الخادم ينتقل المختبر صامتاً إلى `OFFLINE` بدون أي أخطاء مع حفظ أحداث NOC محلياً.
