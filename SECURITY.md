# Security Policy

**M.GH.AL | VLaaS v6.0**  
Maintained by **Mohammad Ghaleb Alaosimi / محمد غالب العصيمي** & **Arafat Al-Kamil / عرفات الكامل**  
**Al-Manar College for Science & Technology / كلية المنار للعلوم والتكنولوجيا**

## Supported Versions

| Version | Supported |
| --- | --- |
| `v6.0` (`main`) | Yes |
| `< v6.0` | No |

## Responsible Disclosure

Do **not** open a public GitHub issue for security vulnerabilities. Email **`m.gh.alaosimi@gmail.com`** with subject `[SECURITY] VLaaS v6.0 — <Summary>`, including affected files and reproduction steps.

## Zero-Secret Guarantee & SHA-256 Integrity

- Zero hardcoded secrets, tokens, or credentials are permitted anywhere in the repository; all production secrets (`VLAAS_JWT_SECRET`, `DATABASE_URL`) are injected strictly via cloud platform environment variables.
- Lab grading receipts are verified via canonical **SHA-256** digests (`/api/v1/grade/verify`).
