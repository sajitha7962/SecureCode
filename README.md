# SecureCode – Source Code Vulnerability Analysis Platform

A cybersecurity-focused MERN stack web application for static source-code analysis, vulnerability triage, remediation tracking, and security reporting.

> **Disclaimer:** SecureCode performs deterministic text-pattern static checks without executing uploaded code. Matched findings represent **potential** vulnerabilities and may include false positives or false negatives. It is an educational analysis platform and not a replacement for a full manual security audit.

---

## Tech Stack
- **Backend:** Node.js, Express.js (CommonJS), MongoDB & Mongoose
- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Zod
- **Auth & Security:** `bcryptjs`, `jsonwebtoken` (JWT), RBAC (`developer`, `analyst`, `admin`), `helmet`, `cors`, `express-rate-limit`, `multer`, `adm-zip`, `pdfkit`
- **Testing & CI:** Jest, Supertest, `mongodb-memory-server`, GitHub Actions

---

## Project Structure
```text
SecureCode/
├── .github/workflows/ci.yml
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # Request/response handlers
│   ├── middlewares/     # Auth, RBAC, upload, rate-limit, error handling
│   ├── models/          # 9 Mongoose schemas
│   ├── routes/          # Express route mappings
│   ├── services/        # Static scanner engine & PDF/CSV report generator
│   ├── utils/           # Validation, constants, path safety, seed script
│   ├── uploads/         # Private runtime storage (avatars, submissions, reports)
│   ├── tests/           # Jest + Supertest test suite
│   ├── app.js
│   └── server.js
├── frontend/
│   └── src/
│       ├── components/  # Reusable UI components
│       ├── context/     # Auth state context
│       ├── pages/       # 10 application pages
│       └── services/    # Centralized API fetch layer
└── postman/             # Importable Postman collection
```

---

## Team & Module Ownership
| Member | GitHub | Role & Ownership |
| :--- | :--- | :--- |
| Tamilselvan | `@Tamilselvan-33` | Backend 1 — Repo/CI/Jest setup, DB config, Auth, Profile, Admin, Dashboard APIs |
| Saran | `@r2814473-cloud` | Backend 2 — Projects, Secure Uploads (`.zip` & source files), CSV/PDF Reports APIs |
| Sajitha | `@sajitha7962` | Backend 3 — Static Scanner Engine, Default Scan Rules, Scans & Remediation APIs |
| Nishanth | `@NISHANTH-P-K` | Frontend 1 — App Shell, AuthContext, Login/Register, Profile, Dashboard, Projects, Upload Code |
| Rajesh | `@RajeshRajendran1409` | Frontend 2 — Scan Details, Vulnerability Details, Reports, Admin, Shared UI Components |

---

## Environment Variables (`backend/.env`)
Create `backend/.env` using `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/securecode
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

---

## Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed      # Seeds initial Admin user and default ScanRules
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Tests (Backend)
```bash
cd backend
npm test
```

---

## Supported File Types & Initial Rules
- **Source Extensions:** `.js`, `.jsx`, `.ts`, `.py`, `.java`, `.php` (plus `.zip` archives with Zip-Slip, file-count, and uncompressed-size protections).
- **Initial Static Rules:** Hardcoded credentials/API keys, unsafe dynamic execution (`eval`, `new Function`), risky shell command construction, insecure deserialization patterns, and unsafe query construction.
