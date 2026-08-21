# 🛡️ CodeWatch — AI-Powered Code Review & Bug Detection

> **Turn a GitHub repository into an actionable engineering report.**
>
> CodeWatch combines deterministic static analysis with Gemini-powered reasoning to detect bugs, security vulnerabilities, performance problems, maintainability issues, and code smells — then gives developers contextual explanations, recommendations, reports, and an AI chat interface for their codebase.

### 🚀 Try CodeWatch

**Live Demo:** `http://codewatch-ai.duckdns.org/`

**GitHub:** https://github.com/Pratiksha3415/codewatch

> **Razorpay AI Builder 2026 — Open Track**

---

## ✨ Why CodeWatch?

Traditional code review can be slow, inconsistent, and difficult to scale. CodeWatch brings together **rule-based analysis + AI reasoning + repository context** in one workflow.

### Core workflow

```text
GitHub Repository / ZIP Upload
            ↓
      Repository Scan
            ↓
   Static Analysis Engine
            ↓
 Bugs · Security · Performance · Maintainability
            ↓
      Gemini AI Review
            ↓
 Contextual Explanations + Recommendations
            ↓
 AI Chat With Codebase
            ↓
      Reports & Insights
```

### What makes it different?

- **Deterministic first:** concrete rule-based checks run before AI review.
- **AI with context:** Gemini receives static-analysis findings and relevant code context instead of operating as a generic chatbot.
- **Repository-aware:** developers can connect GitHub repositories and interact with scan context.
- **Asynchronous scanning:** large uploads are processed without blocking the API.
- **Real-time feedback:** Socket.io streams scan progress and important findings.
- **Production-minded:** authentication, RBAC, rate limiting, Docker, Nginx, CI/CD, and AWS deployment are included.

---

## 🎯 Key Features

| Feature | What it does |
|---|---|
| 🔍 Static Analysis | Detects security, bugs, performance, maintainability and code-smell issues |
| 🤖 Gemini AI Review | Generates contextual summaries, recommendations and improvement suggestions |
| 💬 AI Chat With Codebase | Ask questions grounded in scan results and repository context |
| 🐙 GitHub Integration | Connect repositories, inspect branches and analyze source files |
| ⚡ Async Scan Pipeline | Processes scans asynchronously and returns `202 Accepted` |
| 📡 Real-Time Progress | Socket.io events show scan stages and important findings |
| 📊 Quality Scoring | Calculates security, performance, maintainability, readability and overall scores |
| 📄 PDF Reports | Generates downloadable scan reports |
| 🔐 Secure Authentication | JWT, refresh-token rotation, OAuth, bcrypt and RBAC |
| 🐳 Deployment Ready | Docker, Docker Compose, Nginx, GitHub Actions and AWS EC2/ECR |

---

## 🎬 Demo

### Recommended 5-minute demo flow

1. Sign in to CodeWatch.
2. Create or open a project.
3. Connect a GitHub repository or upload a ZIP.
4. Start a scan.
5. Show real-time scan progress.
6. Open the detected issues and filter by severity/type.
7. Show the AI Review and explain how it complements deterministic analysis.
8. Ask the AI Chat a question about the scanned codebase.
9. Show quality/security scores and the generated report.
10. Briefly explain the architecture and security model.

> **Tip:** The fastest way for a reviewer to understand CodeWatch is to start with the live product, then use the architecture section below to explain how it works.

---

## 💡 Problem → Solution

### Problem

Developers often need to combine multiple tools and manual review steps to understand bugs, vulnerabilities, performance issues, and maintainability problems in a codebase. AI coding assistants can explain code, but a useful review workflow also needs **deterministic findings, prioritization, repository context, and traceable results**.

### Solution

CodeWatch combines a custom static-analysis engine with Gemini AI. Static rules identify concrete issues first; the AI layer then adds contextual review, explanations, recommendations, and codebase-aware conversation. The result is a single workflow for **scan → understand → prioritize → act**.

---

## 📐 1. System Architecture

## 📐 1. System Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                              CLIENT BROWSER                                │
│   React 18 + TypeScript + Vite + Tailwind + Redux Toolkit + React Query   │
└───────────────┬─────────────────────────────────┬────────────────────────┘
                 │ HTTPS / REST                     │ WebSocket
                 ▼                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                          NGINX (Reverse Proxy)                            │
│        SSL Termination · Rate Limiting · Static Asset Caching            │
└───────────────┬─────────────────────────────────┬────────────────────────┘
                 │                                  │
                 ▼                                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    NODE.JS / EXPRESS API (TypeScript)                      │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐ │
│ │    Auth    │ │  Projects  │ │   Scans    │ │  Reports   │ │  Admin   │ │
│ │ JWT+OAuth  │ │   CRUD     │ │  Pipeline  │ │   PDFKit   │ │  Panel   │ │
│ └────────────┘ └────────────┘ └────────────┘ └────────────┘ └──────────┘ │
│ ┌──────────────────────────┐  ┌──────────────────────────────────────┐   │
│ │  Static Analysis Engine   │  │     Socket.io Real-Time Server       │   │
│ │  (Security/Bug/Perf/      │  │  Scan progress · Notifications        │   │
│ │   Maintainability rules)  │  │                                       │   │
│ └──────────────────────────┘  └──────────────────────────────────────┘   │
│ ┌──────────────────────────┐  ┌──────────────────────────────────────┐   │
│ │   Gemini AI Service       │  │     GitHub Integration (OAuth/API)    │   │
│ │  Review / Chat / Explain  │  │  Repos · Branches · Files              │   │
│ └──────────────────────────┘  └──────────────────────────────────────┘   │
└───────────────┬─────────────────────────────────┬────────────────────────┘
                 │                                  │
                 ▼                                  ▼
┌────────────────────────────┐    ┌──────────────────────────────────────┐
│        MongoDB Atlas         │    │   Cloudinary / AWS S3 (file storage)  │
│  Users·Projects·Scans·Issues │    │   ZIP uploads, generated reports       │
│  Repositories·Reports·Notifs │    └──────────────────────────────────────┘
└────────────────────────────┘
```

### Request Flow — "Upload & Scan"

1. User uploads a ZIP via `POST /api/scans/upload` (multipart).
2. API creates a `Scan` document (`status: pending`) and responds `202 Accepted` immediately.
3. Async pipeline: extract ZIP → collect source files → run **Static Analysis Engine** → persist `Issue` documents → compute quality scores → call **Gemini API** for AI review → mark scan `completed`.
4. Throughout the pipeline, **Socket.io** emits `SCAN_PROGRESS`, `NEW_VULNERABILITY`, `NEW_BUG`, and `SCAN_COMPLETED` events to the initiating user's room.
5. Frontend listens via `socket.ts`, updates Redux `ui.scanProgress`, and shows toast notifications.
6. User can later generate a PDF report (`POST /api/reports/generate/:scanId`) or chat with the codebase (`POST /api/chat/:scanId`).

---

## 📁 2. Folder Structure

```
codewatch/
├── shared/
│   └── types/index.ts            # Shared TS interfaces (FE + BE)
│
├── backend/
│   ├── src/
│   │   ├── index.ts               # App entrypoint
│   │   ├── config/
│   │   │   ├── database.ts        # Mongoose connection
│   │   │   └── passport.ts        # Google/GitHub OAuth strategies
│   │   ├── models/index.ts        # All Mongoose schemas
│   │   ├── middleware/
│   │   │   ├── auth.ts            # JWT auth + RBAC
│   │   │   └── errorHandler.ts
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   ├── project.controller.ts
│   │   │   └── scan.controller.ts
│   │   ├── services/
│   │   │   ├── analysis.engine.ts # Static analysis rules engine
│   │   │   ├── gemini.service.ts  # Gemini AI integration
│   │   │   ├── email.service.ts
│   │   │   └── notification.service.ts
│   │   ├── routes/                # auth, project, scan, repository,
│   │   │                          # report, notification, admin, chat
│   │   ├── socket/index.ts        # Socket.io server + room management
│   │   └── utils/                 # logger, jwt, AppError
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── main.tsx / App.tsx
│   │   ├── pages/                 # Login, Dashboard, Projects, Scan...
│   │   ├── components/
│   │   │   ├── layout/             # Sidebar, TopBar, AppLayout
│   │   │   └── projects/           # CreateProjectModal
│   │   ├── store/                  # Redux Toolkit slices
│   │   ├── services/               # api.ts (axios), socket.ts
│   │   └── index.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.ts
│
├── nginx/
│   ├── codewatch.conf              # Production reverse-proxy config
│   └── proxy_params.conf
│
├── .github/workflows/
│   ├── ci.yml                      # Lint, test, build, docker validate
│   └── deploy.yml                  # Build → ECR → EC2 deploy
│
├── docker-compose.yml
└── .env.example
```

---

## 🗄️ 3. Database Schema (MongoDB / Mongoose)

All schemas live in `backend/src/models/index.ts`.

### User
| Field | Type | Notes |
|---|---|---|
| email | String | unique, indexed, lowercase |
| password | String | bcrypt-hashed, `select: false` |
| name, avatar | String | |
| role | enum `developer \| team_lead \| admin` | indexed |
| googleId, githubId | String | sparse indexes, OAuth |
| githubAccessToken | String | `select: false` |
| isEmailVerified, isActive | Boolean | |
| refreshTokens | String[] | rotated, hashed |
| passwordResetToken/Expires | | for forgot-password flow |

### Project
| Field | Type | Notes |
|---|---|---|
| name, description | String | text-indexed for search |
| owner | ObjectId → User | indexed |
| members | `[{ user, role }]` | indexed on `members.user` |
| language | `[javascript\|typescript\|java\|python]` | |
| repositoryUrl, githubRepoId, defaultBranch | String | |
| totalScans, lastScanAt | Number/Date | |
| qualityScore, securityScore | Number 0-100 | |

### Scan
| Field | Type | Notes |
|---|---|---|
| project | ObjectId → Project | indexed with `createdAt` |
| initiatedBy | ObjectId → User | |
| status | enum `pending\|running\|completed\|failed` | indexed |
| filesScanned, linesScanned, duration | Number | |
| scores | `{security, performance, maintainability, readability, overall}` | |
| summary | `{totalIssues, critical, high, medium, low, bugs, vulnerabilities, codeSmells, duplications}` | |
| aiReview | `{summary, codeSmells[], refactoringSuggestions[], ..., maintainabilityScore, readabilityScore, performanceScore}` | |

### Issue
| Field | Type | Notes |
|---|---|---|
| scan, project | ObjectId | indexed |
| type | enum `bug\|security\|performance\|maintainability\|style` | indexed with project |
| category | String | e.g. `sql_injection`, `n_plus_one` |
| severity | enum `critical\|high\|medium\|low\|info` | indexed with project |
| filePath, lineStart, lineEnd, codeSnippet, suggestion | | |
| isResolved, resolvedBy, resolvedAt | | |

### Repository
ObjectId refs to `Project`/`User`, GitHub metadata (`githubRepoId` unique, `fullName`, `cloneUrl`, `branches[]`).

### Report
ObjectId refs to `Scan`/`Project`/`User`, `fileUrl`, `fileSize`, `format` (`pdf|html|json`).

### Notification
`user` ref, `type` enum, `title`, `message`, `data`, `isRead`. TTL index auto-expires after 30 days.

---

## 🔌 4. REST API Reference

Base URL: `/api`

### Auth (`/auth`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | – | Create account, sends verification email |
| POST | `/login` | – | Returns `{ user, accessToken, refreshToken }`, sets refresh cookie |
| POST | `/refresh` | cookie | Rotates tokens |
| POST | `/logout` | ✅ | Revokes refresh token |
| GET | `/me` | ✅ | Current user profile |
| POST | `/forgot-password` | – | Sends reset email (always 200) |
| POST | `/reset-password` | – | `{ token, password }` |
| POST | `/verify-email` | – | `{ token }` |
| PATCH | `/profile` | ✅ | Update name/avatar |
| GET | `/google`, `/github` | – | OAuth redirect entrypoints |
| GET | `/google/callback`, `/github/callback` | – | OAuth callback → redirects to `/oauth-callback?token=` |

### Projects (`/projects`) — all require auth
| Method | Path | Description |
|---|---|---|
| GET | `/dashboard` | Aggregated stats (projects, scans, bugs, vulns, recent scans) |
| GET | `/` | List projects (paginated, `?search=`) |
| POST | `/` | Create `{ name, description?, language[], repositoryUrl? }` |
| GET | `/:id` | Project detail + 5 most recent scans |
| PUT | `/:id` | Update (owner only) |
| DELETE | `/:id` | Cascade-deletes scans & issues (owner only) |
| PATCH | `/:id/archive` | Soft-archive |
| GET | `/:id/stats` | Aggregated score trends + severity breakdown |

### Scans (`/scans`) — all require auth
| Method | Path | Description |
|---|---|---|
| POST | `/upload` | `multipart/form-data`: `file` (zip ≤50MB), `projectId`, `branch`. Returns `202` immediately, runs pipeline async |
| GET | `/` | List scans (`?projectId=&status=`) |
| GET | `/:id` | Scan detail + paginated issues (`?severity=&type=`) |
| PATCH | `/issues/:issueId/resolve` | Mark issue resolved |

### Repositories (`/repositories`)
| Method | Path | Description |
|---|---|---|
| GET | `/github/repos` | List user's GitHub repos (requires connected GitHub) |
| GET | `/github/repos/:owner/:repo/branches` | List branches |
| POST | `/connect` | Link a GitHub repo to a project |

### Reports (`/reports`)
| Method | Path | Description |
|---|---|---|
| POST | `/generate/:scanId` | Generates PDF (PDFKit), returns base64 + saves `Report` record |
| GET | `/` | List reports (`?projectId=`) |

### Notifications (`/notifications`)
| GET `/` · PATCH `/:id/read` · PATCH `/read-all` |

### Admin (`/admin`) — `role: admin` only
| GET `/analytics` · GET `/users` · PATCH `/users/:id/role` · PATCH `/users/:id/toggle-active` · GET `/scans` |

### AI Chat (`/chat`)
| POST | `/:scanId` | `{ message, history[] }` → Gemini response grounded in scan context |

**Standard Response Envelope**
```json
{ "success": true, "data": { ... }, "message": "...", "pagination": { "page":1,"limit":10,"total":42,"totalPages":5,"hasNext":true,"hasPrev":false } }
```
Errors: `{ "success": false, "message": "...", "errors": [{ "field": "email", "message": "Invalid email" }] }`

---

## 🤖 5. Static Analysis Engine

Implemented in `backend/src/services/analysis.engine.ts`. Runs **before** AI review on every uploaded file (`.js .jsx .ts .tsx .java .py`, max 200 files, 500KB each).

| Category | Detection Examples | Severity |
|---|---|---|
| **Security** | SQL injection (`query + '...'`), XSS (`innerHTML = ${user}`), hardcoded secrets (passwords/API keys/AWS creds), weak hashing (MD5/SHA1), `eval()`, missing input validation on Express routes | critical → medium |
| **Bugs** | `==` vs `===`, unhandled callback errors, unhandled Promise rejections, null/undefined access | high → low |
| **Performance** | Nested loops (O(n²)/O(n³)), sync fs/process calls, N+1 query patterns inside loops, `setInterval` without `clearInterval` | high → medium |
| **Maintainability** | Functions >50 lines, TODO/FIXME markers, magic numbers, duplicate code blocks (≥3 occurrences) | medium → info |
| **Code Smells** | `console.log` in source, cyclomatic complexity (decision points) | low |

**Scoring**: each category starts at 100 and is reduced by severity-weighted deductions (`critical -20, high -10, medium -5, low -2`). `readability = 100 - avgComplexity*2`. `overall = average of all four`.

---

## 🧠 6. AI Integration (Gemini)

`backend/src/services/gemini.service.ts` uses `gemini-1.5-flash`:

- **`reviewCode()`** — sends up to 5 file snippets + static-analysis summary, returns structured JSON: `summary`, `codeSmells[]`, `refactoringSuggestions[]`, `performanceImprovements[]`, `securityRecommendations[]`, `bestPractices[]`, plus `maintainabilityScore/readabilityScore/performanceScore` (0-100). Falls back to a safe default if Gemini errors.
- **`chatWithCodebase()`** — multi-turn chat grounded in scan summary + top issues (used by the "AI Chat With Codebase" tab).
- **`explainCode()` / `generateFix()`** — on-demand helpers for future per-issue "Explain"/"Fix" buttons.

---

## 🔄 7. Real-Time (Socket.io)

Server: `backend/src/socket/index.ts`. Auth via JWT in `socket.handshake.auth.token`. Each user auto-joins `user:<id>`.

| Event | Payload | Trigger |
|---|---|---|
| `SCAN_STARTED` | `{ scanId, projectId, projectName }` | Pipeline begins |
| `SCAN_PROGRESS` | `{ scanId, progress, stage }` | Each pipeline stage (5→100%) |
| `NEW_VULNERABILITY` / `NEW_BUG` | `{ scanId, issue }` | Critical/high issue detected |
| `SCAN_COMPLETED` | `{ scanId, projectId, summary }` | Pipeline success |
| `SCAN_FAILED` | `{ scanId, error }` | Pipeline error |
| `NOTIFICATION` | `INotification` | Any `createNotification()` call |

Frontend: `frontend/src/services/socket.ts` dispatches Redux actions (`setScanProgress`, `addNotification`) and shows `react-hot-toast` alerts.

---

## 🎨 8. Frontend Pages

| Route | Page | Highlights |
|---|---|---|
| `/login`, `/register` | Auth | Password strength meter, Google OAuth button |
| `/forgot-password`, `/reset-password`, `/verify-email` | Auth flows | |
| `/dashboard` | Dashboard | Stat cards, quality/security trend (Recharts Area), code-health Radar, recent scans |
| `/projects` | Projects | Grid of cards w/ quality/security scores, create modal |
| `/projects/:id` | Project Detail | Drag-and-drop ZIP upload (`react-dropzone`), live scan progress bar, GitHub connect card, scan history |
| `/scans/:id` | Scan Detail | Score cards, severity pie + bar charts, **Issues** (filterable, expandable, resolve), **AI Review** tab, **AI Chat** tab |
| `/reports` | Reports | List + download generated PDFs |
| `/settings` | Settings | Profile, security (GitHub connect), notification preferences |
| `/admin` | Admin (RBAC) | System analytics, user management table (role/active toggle) |

Design system: dark "deep navy" theme (`#0a0e1a` background, `surface-*` blue accent palette), Inter + JetBrains Mono fonts, reusable `.card`, `.btn-*`, `.badge-*`, `.input` utility classes in `index.css`.

---

## 🔐 9. Security Implementation

- **JWT** access (15m) + refresh (7d, httpOnly cookie, rotated & hashed in DB) — `utils/jwt.ts`
- **bcrypt** password hashing (cost 12) — `models/index.ts` pre-save hook
- **RBAC** via `authorize(...roles)` middleware (`developer / team_lead / admin`)
- **Helmet** with CSP, **CORS** locked to `CLIENT_URL`
- **express-rate-limit**: global 100 req/15min, auth endpoints 10 req/15min
- **express-validator** on register/login/project creation
- Refresh-token rotation + reuse detection (old token invalidated on refresh)
- Notification TTL index (auto-cleanup after 30 days)
- Generic responses on `/forgot-password` to prevent user enumeration

---

## 🚀 10. Deployment

### Local Development
```bash
# Backend
cd backend && cp .env.example .env   # fill in secrets
npm install && npm run dev           # http://localhost:5000

# Frontend
cd frontend && npm install
npm run dev                          # http://localhost:5173 (proxies /api → :5000)
```

### Docker Compose (single host)
```bash
cp .env.example .env   # fill in all secrets
docker compose up -d --build
# Frontend: http://localhost
# Backend health: http://localhost:5000/health
```

### AWS EC2 Production
1. Provision Ubuntu 22.04 EC2 (t3.medium+), open ports 80/443/22.
2. Install Docker + Docker Compose plugin.
3. Clone repo to `/opt/codewatch`, create `.env` with production secrets (MongoDB Atlas URI recommended over self-hosted).
4. `docker compose up -d --build`.
5. Install Certbot, obtain TLS cert for your domain.
6. Copy `nginx/codewatch.conf` + `nginx/proxy_params.conf` to `/etc/nginx/sites-available/`, symlink to `sites-enabled`, `nginx -t && systemctl reload nginx`.
7. Point frontend container to listen on `127.0.0.1:8080` (adjust `docker-compose.yml` port mapping) so host Nginx fronts both frontend & backend.

### CI/CD (GitHub Actions)
- **`ci.yml`** — on push/PR: lint + test backend (with MongoDB service container) and frontend, type-check, build, validate Docker builds.
- **`deploy.yml`** — on push to `main`: build & push images to ECR, SSH into EC2, `docker compose pull && up -d`, health-check `/health`.

Required GitHub Secrets: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `ECR_REGISTRY`, `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`, `PRODUCTION_DOMAIN`.

---

## 🧠 Build Challenges & Technical Decisions

### 1. Combining deterministic analysis with AI

A major design challenge was avoiding a system that relies entirely on LLM output. CodeWatch therefore runs static analysis first and passes the resulting findings and selected code context into Gemini for contextual review.

### 2. Non-blocking repository scans

Repository analysis can involve many files and expensive processing. The scan endpoint creates a pending scan and immediately returns `202 Accepted`, while the analysis pipeline continues asynchronously.

### 3. Real-time scan visibility

Long-running scans need useful feedback. Socket.io is used to emit scan lifecycle events, progress updates, and important findings so the frontend can update the UI without polling.

### 4. Secure multi-user access

The platform includes JWT access tokens, rotated refresh tokens, OAuth, RBAC, password hashing, Helmet/CSP, CORS restrictions, rate limiting, and request validation.

### 5. Repository-aware AI interaction

The AI chat is grounded in scan summaries and top issues so developers can ask questions about an analyzed codebase instead of interacting with an isolated generic chatbot.

---

## 📌 Project Snapshot

- **Project:** CodeWatch
- **Category:** AI Developer Productivity / Software Engineering
- **Submission Track:** Open Track
- **Primary AI:** Google Gemini
- **Frontend:** React + TypeScript
- **Backend:** Node.js + Express + TypeScript
- **Database:** MongoDB
- **Real-Time:** Socket.io
- **DevOps:** Docker, Nginx, GitHub Actions, AWS
- **Repository:** https://github.com/Pratiksha3415/codewatch

> **Before submitting:** replace `YOUR_LIVE_DEMO_URL` and `YOUR_PITCH_VIDEO_URL` at the top with the final public links.

---

## 🧩 11. Tech Stack Summary

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Redux Toolkit, React Router 6, Axios, TanStack Query, Recharts, Socket.io-client, react-dropzone, react-hot-toast |
| Backend | Node.js, Express, TypeScript, Mongoose, Socket.io, Passport (Google + GitHub OAuth), PDFKit, Multer, Unzipper, Winston |
| AI | Google Gemini (`@google/generative-ai`, `gemini-1.5-flash`) |
| Database | MongoDB 7 |
| Auth | JWT + refresh-token rotation, Google & GitHub OAuth, bcrypt, RBAC |
| DevOps | Docker, Docker Compose, Nginx, GitHub Actions, AWS EC2/ECR |
