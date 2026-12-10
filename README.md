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
└── postman/
    └── SecureCode.postman_collection.json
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

## Environment Variables
Create `backend/.env` using `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/securecode
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Create `frontend/.env` using `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed      # Seeds initial Admin, Analyst, Developer users and 13 default ScanRules
npm run dev
```

**Seeded Accounts (`npm run seed`):**
- **Admin:** `admin@securecode.dev` / `Admin@1234`
- **Analyst:** `analyst@securecode.dev` / `Analyst@1234`
- **Developer:** `developer@securecode.dev` / `Developer@1234`

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3. Automated Tests & Lint
```bash
cd backend
npm test          # Runs Jest + Supertest against isolated mongodb-memory-server

cd ../frontend
npm run lint      # Runs oxlint
npm run build     # Runs Vite production build
```

### 4. Postman Collection
Import `postman/SecureCode.postman_collection.json` into Postman to test every REST endpoint across Auth, Profile, Dashboard, Projects, Submissions, Scans, Vulnerabilities, Reports, and Admin.

---

## Supported File Types & Default Scan Rules
- **Source Extensions:** `.js`, `.jsx`, `.ts`, `.py`, `.java`, `.php`
- **Archive Support:** `.zip` uploads with Zip-Slip path-traversal rejection, max 30 source files, max 10 MB uncompressed size, and automatic exclusion of `node_modules/`, `.git/`, `dist/`, `build/`, and `__pycache__/`.
- **Default Static Rules (13 Rules):**
  - `SEC-ALL-001` — Hardcoded secrets/credentials
  - `SEC-JS-001` / `SEC-TS-001` / `SEC-PY-001` — Unsafe dynamic execution (`eval`, `Function`, `exec`)
  - `SEC-JS-002` / `SEC-PY-002` / `SEC-JAVA-001` / `SEC-PHP-001` — Risky shell-command execution
  - `SEC-PY-003` / `SEC-JAVA-002` / `SEC-PHP-002` — Insecure deserialization patterns
  - `SEC-JS-003` — Unsafe database query construction (`$where` / SQL string concatenation)
  - `SEC-JS-004` — Potential DOM XSS sinks (`innerHTML` / `dangerouslySetInnerHTML`)

---

## Known Limitations
- The v1 scanner uses line-by-line regular-expression pattern matching rather than full AST or inter-procedural data-flow analysis, so multi-line constructs or dynamic taint paths may produce false positives or false negatives.
- Uploaded source code is read strictly as text and never executed.
