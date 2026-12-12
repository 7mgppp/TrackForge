# TrackForge

A full-stack MERN (MongoDB, Express, React, Node.js) project and issue tracking application featuring a light SaaS interface inspired by modern engineering trackers, role- and membership-scoped REST APIs, Kanban workflow management, issue comments, and dashboard analytics.

> **Verification Status Notice:** Automated backend integration tests (`14/14` passing against an in-memory MongoDB 8.3 instance), frontend adapter unit tests (`4/4` passing), and the Vite production build all pass cleanly. Live MongoDB Atlas connectivity has been verified: the backend starts cleanly on port `5001` and `GET http://localhost:5001/api/health` returned `HTTP 200` with `"database": "connected"`. Login and Dashboard screenshots have been captured; full live end-to-end UI workflow testing (project creation, issues, Kanban, comments), remaining screenshots, and a CodeZero frontend review remain **pending**. This repository has not been deployed to production.

---

## 1. Problem Statement & Motivation

Engineering teams need a clear, low-friction workspace to organize projects, triage issues across workflow stages, assign ownership, discuss work in context, and monitor delivery progress without visual clutter or leaky permissions.

TrackForge was built as a focused software engineering assessment project to demonstrate:
- A cohesive, accessible light-mode SaaS frontend architecture with reusable design-system primitives.
- A modular, layered Express + Mongoose REST API enforcing JWT authentication, project membership isolation, atomic sequential issue keys (e.g., `TF-101`), and audit activity logging.
- Clean separation between domain contracts (backend) and UI state/adapters (frontend), backed by automated tests.

---

## 2. Features

### Frontend (`client/`)
- **Authentication & Session Handling:** Registration and sign-in screens with accessible form validation, Show/Hide password toggles, JWT persistence, automatic `401` session expiration handling, route guards (`ProtectedRoute` / `PublicOnlyRoute`), and client-side sign-out (including collapsed sidebar access).
- **Dashboard:** Time-aware greeting, KPI metric cards (Open, In Progress, Completed, Active Projects), My Assigned Issues list, Projects Overview with completion progress bars, Issues by Status breakdown, and a Recent Activity feed.
- **Projects Management:** Searchable and status-filterable Projects page with Grid and Table views, project creation modal (with optional member selection), and a Project Details view with tabbed **Overview**, **Issues**, and **Board** views plus confirmed project deletion.
- **Issues & Triage:** Multi-facet URL-synced filtering (search query, project, status, priority, assignee including `Unassigned`) with filter reset, tabular issue view, and issue creation modal with project-scoped assignees, due dates, and labels.
- **Kanban Board:** 5-column workflow board (`Backlog`, `Todo`, `In Progress`, `In Review`, `Done`) with drag-and-drop status transitions, optimistic updates with automatic rollback on API failure, inline column quick-add triggers, filter reset, and keyboard-accessible cards.
- **Issue Detail Slide-Over Drawer:** Deep-linkable (`?issue=TF-101`) native `<dialog>` drawer supporting inline status/priority/assignee/due-date updates, inline title/description/labels editing, a live chronological **Comments** thread, and confirmed issue deletion.
- **UI System & Feedback:** Custom Tailwind CSS v4 light design tokens (off-white canvas, white cards, hairline borders, Cobalt Blue primary accent), top-layer toast notifications via the Popover API, confirmation dialogs, loading skeletons, empty states, and a global error/retry banner.

### Backend (`server/`)
- **Layered REST API:** Strict separation across `routes/`, `validators/`, `middleware/`, `controllers/`, `services/`, `models/`, `config/`, and `utils/`.
- **Security & Validation:** `helmet` security headers, configured CORS, `bcryptjs` password hashing (`select: false`), JWT Bearer verification, `express-validator` request validation, and centralized operational/Mongoose/JWT error normalization.
- **Atomic Issue Keys:** Race-free sequential keys (`<PROJECT_KEY>-101`, `<PROJECT_KEY>-102`) generated via atomic `$inc` on `Project.issueCounter`.
- **Audit Activity & Aggregations:** Automatic `Activity` recording on project/issue/comment events and MongoDB aggregation pipelines for workspace/project dashboard statistics.
- **Fail-Fast Configuration:** Startup validation outside `NODE_ENV=test` refuses to boot silently if `MONGODB_URI` or `JWT_SECRET` is missing.

---

## 3. Technology Stack

### Frontend (`client/package.json`)
| Technology | Version | Purpose |
| --- | --- | --- |
| React & React DOM | `^19.3.1` | Component UI library |
| Vite | `^8.4.2` | Dev server and production bundler |
| React Router | `^7.18.7` | Nested layout routing and URL query state |
| Tailwind CSS & `@tailwindcss/vite` | `^4.3.5` | Utility styling and `@theme` design tokens |
| Axios | `^1.22.0` | HTTP client with auth/error interceptors |
| Lucide React | `^1.90.0` | Icon library |

### Backend (`server/package.json`)
| Technology | Version | Purpose |
| --- | --- | --- |
| Node.js (ESM) | `v24.x` | Runtime (`"type": "module"`, built-in `node --watch` & `node --test`) |
| Express.js | `^5.3.0` | HTTP framework with native async error forwarding |
| Mongoose | `^9.13.4` | MongoDB ODM, schemas, validation, and aggregations |
| `bcryptjs` | `^3.0.3` | Password hashing and verification |
| `jsonwebtoken` | `^9.0.3` | Stateless JWT signing and verification |
| `express-validator` | `^7.3.2` | Declarative request payload and query validation |
| `helmet` / `cors` / `morgan` / `dotenv` | `^9.0.0` / `^2.8.6` / `^1.12.1` / `^18.0.10` | Security headers, CORS, request logging, env config |
| `supertest` & `mongodb-memory-server` *(dev)* | `^7.3.2` / `^12.0.0` | Automated HTTP & real MongoDB integration testing |

---

## 4. Application Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                           Frontend (React + Vite)                          │
│  Pages & Domain Components  ──▶  AuthContext / WorkspaceContext            │
│                                        │                                   │
│                                        ▼                                   │
│             services/*  ──▶  adapters.js (enum/field mapping)              │
│                                        │                                   │
│                                        ▼                                   │
│               api.js (Axios + Bearer JWT + 401 handler)                    │
└────────────────────────────────────────┬───────────────────────────────────┘
                                         │ HTTP / JSON (/api/*)
┌────────────────────────────────────────▼───────────────────────────────────┐
│                          Backend (Express + Node.js)                       │
│  Routes  ──▶  Auth & Role Middleware  ──▶  express-validator               │
│                                                  │                         │
│                                                  ▼                         │
│  Controllers (thin adapters)  ──▶  Services (business rules & RBAC)        │
│                                                  │                         │
│                                                  ▼                         │
│           Mongoose Models (User, Project, Issue, Comment, Activity)        │
└────────────────────────────────────────┬───────────────────────────────────┘
                                         │
                                         ▼
                                   MongoDB Database
```

### Key Architectural Decisions
- **Centralized Frontend Adapter (`client/src/services/adapters.js`):** The backend exposes canonical `SCREAMING_SNAKE_CASE` enums (`BACKLOG`, `IN_PROGRESS`, `URGENT`, `ACTIVE`) and MongoDB `_id` / `issueKey` fields. All inbound/outbound mapping (enum casing, `_id → id`, `issueKey → key`, empty string `'' ↔ null`, deterministic project/avatar colors, and human-readable activity formatting) is isolated in one unit-tested module.
- **Thin Controllers & Isolated Services (`server/src/`):** Route handlers contain zero business logic. Services own database queries, authorization checks, atomic key allocation, cascade deletes, and activity recording.

---

## 5. Folder Structure

```text
TrackForge/
├── README.md
├── .gitignore
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css                     # Tailwind v4 @theme tokens & dialog/form rules
│   │   ├── components/
│   │   │   ├── ui/                       # Avatar, Badge, Button, Card, Checkbox, ConfirmDialog,
│   │   │   │                             # Drawer, EmptyState, FormField, Input, Modal, Select,
│   │   │   │                             # Skeleton, Table, Tabs, Textarea, Toast
│   │   │   ├── layout/                   # AppLayout, AuthLayout, PageHeader, Sidebar, Topbar
│   │   │   └── domain/                   # CreateIssueModal, CreateProjectModal, IssueDetailDrawer,
│   │   │                                 # IssueTableView, KanbanBoardView, status/priority/key badges
│   │   ├── context/                      # AuthContext, SidebarContext, ToastContext, WorkspaceContext
│   │   ├── pages/
│   │   │   ├── auth/                     # LoginPage, RegisterPage
│   │   │   ├── dashboard/                # DashboardPage
│   │   │   ├── projects/                 # ProjectsPage, ProjectDetailPage
│   │   │   ├── issues/                   # IssuesPage
│   │   │   ├── board/                    # KanbanBoardPage
│   │   │   └── NotFoundPage.jsx
│   │   ├── routes/                       # AppRouter, ProtectedRoute, PublicOnlyRoute
│   │   ├── services/                     # api, adapters, authService, projectService,
│   │   │                                 # issueService, commentService, userService, dashboardService
│   │   └── utils/                        # cn, constants, formatters
│   └── tests/
│       └── adapters.test.js              # Unit tests for frontend API adapters
└── server/
    ├── .env.example
    ├── package.json
    ├── src/
    │   ├── app.js                        # Express middleware, /api mount, 404 & error handler
    │   ├── server.js                     # Fail-fast env/DB startup & SIGINT/SIGTERM shutdown
    │   ├── config/                       # env.js, db.js
    │   ├── models/                       # User, Project, Issue, Comment, Activity, index
    │   ├── validators/                   # auth, user, project, issue, comment, dashboard
    │   ├── middleware/                   # authMiddleware, roleMiddleware, validateMiddleware,
    │   │                                 # notFoundMiddleware, errorMiddleware
    │   ├── services/                     # auth, user, project, issue, comment, activity, dashboard
    │   ├── controllers/                  # auth, user, project, issue, comment, dashboard
    │   ├── routes/                       # index, auth, user, project, issue, dashboard
    │   └── utils/                        # AppError, jwt, response
    └── tests/
        ├── helpers/testDb.js             # mongodb-memory-server harness
        ├── layer1-core.test.js
        ├── layer2-models.test.js
        ├── layer3-auth.test.js
        ├── layer4-projects.test.js
        ├── layer5-issues-comments.test.js
        ├── layer6-dashboard.test.js
        └── layer7-targeted-updates.test.js
```

---

## 6. Authentication & Authorization

### Authentication Flow
- **Registration (`POST /api/auth/register`):** Validates input, enforces unique lowercase email (`409 EMAIL_TAKEN`), hashes password via `bcryptjs` (`pre('save')` hook), assigns `role: 'MEMBER'` (preventing client-side role escalation), and returns `{ user, token }`.
- **Login (`POST /api/auth/login`):** Verifies credentials using `User.comparePassword()` and returns generic `401 INVALID_CREDENTIALS` on failure to avoid account enumeration.
- **Session Verification (`GET /api/auth/me`):** Protected by `authenticate` middleware (`Authorization: Bearer <token>`), which verifies the JWT via `JWT_SECRET` and reloads the active user from MongoDB (excluding `password`).
- **Client-Side Logout:** Clears the stored JWT from `localStorage`, resets `AuthContext` and all cached `WorkspaceContext` collections so subsequent users never see stale data, and redirects to `/login`. An Axios response interceptor also invokes logout on `401` responses from protected endpoints.

### Role & Project Membership Authorization
- **System Roles:** `ADMIN` and `MEMBER`.
- **Project Access:** `GET /api/projects` and `GET /api/projects/:id` allow access only to the project `owner`, listed `members`, or `ADMIN` (`403 FORBIDDEN` for outsiders).
- **Project Mutations:** `PATCH /api/projects/:id` and `DELETE /api/projects/:id` are restricted to the project `owner` or `ADMIN`.
- **Issue Access & Assignment:** Issue creation, inspection, updates, and comments require access to the parent project. Assigning an issue enforces that the target user exists and belongs to the target project (`400 INVALID_ASSIGNEE` / `ASSIGNEE_NOT_PROJECT_MEMBER`).
- **Issue Deletion:** Restricted to the issue `reporter`, the parent project `owner`, or `ADMIN`.
- **Anti-Enumeration User Lookup (`GET /api/users`):** Returns only safe fields (`_id`, `name`, `email`, `avatar`, `role`). Standard `MEMBER` users can only see themselves and collaborators from shared projects (or members of a specific accessible `?project=`), preventing arbitrary user enumeration across the database.

---

## 7. API Endpoint Overview

### Response Envelopes
- **Success:** `{ "success": true, "data": { ... }, "meta": { "page", "limit", "total", "totalPages" } }` (`meta` included on paginated lists).
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`.
- **Health (`GET /api/health`):** Returns `200` (`{ status: "ok", message, database, timestamp }`) when healthy, or `503` (`status: "degraded"`) outside test mode if the database is disconnected.

### Endpoints

| Group | Method & Path | Access | Summary |
| --- | --- | --- | --- |
| **Health** | `GET /api/health` | Public | Server liveness and MongoDB connection state |
| **Auth** | `POST /api/auth/register` | Public | Register a new `MEMBER` account and return JWT |
| | `POST /api/auth/login` | Public | Authenticate with email/password and return JWT |
| | `GET /api/auth/me` | Authenticated | Return the currently authenticated user |
| **Users** | `GET /api/users` | Authenticated | Scoped safe user list (`?project=`, `?search=`, `?limit=`) |
| **Projects** | `GET /api/projects` | Authenticated | List accessible projects (`?status=`, `?search=`, pagination) |
| | `POST /api/projects` | Authenticated | Create a project (creator becomes `owner` and member) |
| | `GET /api/projects/:id` | Member / Owner / Admin | Get project by ObjectId or `key`, including `issueCounts.byStatus` |
| | `PATCH /api/projects/:id` | Owner / Admin | Update project metadata, status, or members |
| | `DELETE /api/projects/:id` | Owner / Admin | Delete project and cascade-delete its issues, comments, and activity |
| **Issues** | `GET /api/issues` | Authenticated | List accessible issues (`?project=`, `?status=`, `?priority=`, `?assignee=`, `?reporter=`, `?label=`, `?search=`, `?sort=`, pagination) |
| | `POST /api/issues` | Project Member | Create issue with atomic sequential `issueKey` |
| | `GET /api/issues/:id` | Project Member | Get issue by ObjectId or `issueKey` (e.g., `TF-101`) with `commentCount` |
| | `PATCH /api/issues/:id` | Project Member | Update issue fields and log status/assignment activity |
| | `DELETE /api/issues/:id` | Reporter / Owner / Admin | Delete issue and its comments; log `ISSUE_DELETED` activity |
| **Comments** | `GET /api/issues/:id/comments` | Project Member | List issue comments chronologically |
| | `POST /api/issues/:id/comments` | Project Member | Add a comment and log `COMMENT_ADDED` activity |
| **Dashboard** | `GET /api/dashboard/stats` | Authenticated | Aggregated totals, `byStatus`, `byPriority`, `myAssignedCount`, and `projectProgress` (optional `?project=`) |
| | `GET /api/dashboard/activity` | Authenticated | Recent workspace or project activity feed (`?project=`, `?limit=`) |

---

## 8. Database Models & Relationships

```text
User (1) ──── owns ──── (N) Project (1) ──── contains ──── (N) Issue (1) ──── has ──── (N) Comment
  │                         │                                    │                            │
  └─── member of (M:N) ─────┘                                    │                            │
  ├─── reporter / assignee of ───────────────────────────────────┘                            │
  ├─── author of ─────────────────────────────────────────────────────────────────────────────┘
  └─── actor in (1:N) ──▶ Activity (references Project, optional Issue)
```

| Model | Key Fields & Constraints | Key Indexes |
| --- | --- | --- |
| **User** | `name`, `email` (unique, lowercase), `password` (bcrypt hashed, `select: false`), `avatar`, `role` (`ADMIN`, `MEMBER`), timestamps | `{ email: 1 }` (unique) |
| **Project** | `name`, `key` (unique, uppercase `2–10` chars), `description`, `owner` (`User`), `members` (`[User]`), `status` (`ACTIVE`, `PLANNED`, `COMPLETED`, `ARCHIVED`), `issueCounter` (`select: false`), timestamps | `{ key: 1 }` (unique), `{ owner: 1 }`, `{ members: 1 }`, `{ status: 1, updatedAt: -1 }` |
| **Issue** | `title`, `description`, `issueKey` (unique), `project` (`Project`), `assignee` (`User \| null`), `reporter` (`User`), `status` (`BACKLOG`, `TODO`, `IN_PROGRESS`, `IN_REVIEW`, `DONE`), `priority` (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), `dueDate`, `labels` (max 10), timestamps | `{ issueKey: 1 }` (unique), `{ project: 1, status: 1, updatedAt: -1 }`, `{ assignee: 1, status: 1 }`, `{ priority: 1, status: 1 }` |
| **Comment** | `issue` (`Issue`), `author` (`User`), `content` (`1–4000` chars), timestamps | `{ issue: 1, createdAt: 1 }` |
| **Activity** | `actor` (`User`), `project` (`Project`), `issue` (`Issue \| null`), `action` (8-value enum), `metadata` (`Mixed`), `createdAt` (immutable) | `{ project: 1, createdAt: -1 }`, `{ issue: 1, createdAt: -1 }`, `{ createdAt: -1 }` |

---

## 9. Installation & Local Setup

### Prerequisites
- **Node.js** `v20+` (developed and tested on Node `v24.14.1` and npm `11.11.0`)
- A **MongoDB** database (local MongoDB instance or MongoDB Atlas cluster with valid database user credentials and network access)

### Install Dependencies

Frontend and backend use separate `package.json` files:

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

---

## 10. Environment Variable Configuration

Real `.env` files are excluded from version control via `.gitignore` (verified with `git check-ignore` on `server/.env`, `client/.env`, and `*.env.local`). Never commit real credentials or secrets.

Copy the example templates before running locally:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Backend (`server/.env`)
| Variable | Example / Default | Description |
| --- | --- | --- |
| `PORT` | `5001` | HTTP port (`5001` avoids macOS AirPlay Receiver on port `5000`) |
| `NODE_ENV` | `development` | Runtime environment (`development`, `test`, `production`) |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin for the React frontend |
| `MONGODB_URI` | `mongodb://localhost:27017/trackforge` | **Required outside tests.** Local MongoDB or MongoDB Atlas URI |
| `JWT_SECRET` | *(generate locally)* | **Required outside tests.** Generate via `openssl rand -base64 48` |
| `JWT_EXPIRES_IN` | `7d` | JWT access token expiration window |
| `BCRYPT_SALT_ROUNDS` | `12` | Cost factor for `bcryptjs` hashing (`4–15`) |

### Frontend (`client/.env`)
| Variable | Example / Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5001/api` | Base URL for Axios requests to the Express API |

---

## 11. Running Frontend & Backend

Start each application independently in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5001)
cd server
npm run dev      # Auto-reloads via node --watch src/server.js
# or: npm start

# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev      # Vite development server
```

Once MongoDB is reachable and the backend has booted, verify the API health endpoint:

```bash
curl http://localhost:5001/api/health
```

---

## 12. Running Tests & Production Build

### Automated Tests (Verified Passing)

Automated tests do **not** require an external MongoDB Atlas connection; backend tests run against an isolated, real MongoDB 8.3 instance managed by `mongodb-memory-server`.

```bash
# Backend integration & model test suite (14 tests across 7 test files)
cd server
npm test

# Frontend adapter unit tests (4 tests)
cd ../client
npm test
```

**Verified Automated Results:**
- **Backend (`npm --prefix server test`):** `14 / 14` passing (`0` failures, `0` warnings) — covers health/404/400/fail-fast config, all 5 Mongoose schemas & unique indexes, auth & RBAC, projects CRUD & isolation, issues/comments & atomic keys, dashboard aggregations, `BACKLOG` status, assignee membership validation, and anti-enumeration `GET /api/users`.
- **Frontend (`npm --prefix client test`):** `4 / 4` passing — covers enum round-trips (including `BACKLOG`), populated ref normalization, `_id → id`, `issueKey → key`, unassigned `null ↔ ''` handling, deterministic colors, and activity/dashboard stat adaptation.

### Frontend Production Build (Verified Passing)

```bash
cd client
npm run build
```

- Verified passing via Vite `8.4.2` with zero compilation errors (`dist/` output).

### Live Verification Status
- **MongoDB Atlas & Health Check (Verified):** The backend starts successfully on port `5001` connected to MongoDB Atlas, and `GET http://localhost:5001/api/health` returned `HTTP 200` with `"status": "ok"` and `"database": "connected"`.
- **Full End-to-End UI Workflows (Pending):** Live browser testing of registration, login, project creation, issue creation/editing, Kanban drag-and-drop, and comments against MongoDB Atlas has not yet been executed.

---

## 13. Screenshots

### Login Screen (`/login`)

![TrackForge Login Screen](./LOGIN.png)

### Dashboard — After Login (`/`)

![TrackForge Dashboard](./MAIN%20PAGE.png)

*Additional workspace views (`Projects`, `Project Details`, `Issues`, and `Kanban Board` with the `IssueDetailDrawer` and `Comments` thread) are implemented in `client/src/pages/`.*

---

## 14. AI Development Experience (Code0 & Antigravity)

This project was developed with structured, transparent assistance from two AI tools with clear separation of responsibilities:

### How Code0 (CodeZero) Was Used
**Code0 (CodeZero)** was used for repository exploration and independent code review rather than direct code generation. Having an independent reviewer inspect the repository against the frontend caught integration mismatches early and drove the Phase 2.5 remediation pass.

**Specific tasks completed using Code0:**
1. **Independent Phase 2 Backend Review:** Explored the Express and Mongoose codebase (`models/`, `services/`, `controllers/`, `routes/`, and `middleware/`) to audit REST contracts, error handling, and project membership isolation.
2. **Enum & Field Contract Compatibility Analysis:** Identified discrepancies between backend `SCREAMING_SNAKE_CASE` enums and frontend lowercase Kanban columns (including `BACKLOG` support), as well as populated user references (`owner`, `members`, `assignee`, `reporter`), `_id` vs `id`, and `Activity` metadata formatting — directly motivating the centralized `client/src/services/adapters.js` layer.
3. **Database & Startup Reliability Review:** Flagged that the development server could start silently when `MONGODB_URI` was unset, leading to fail-fast startup checks for `MONGODB_URI` and `JWT_SECRET` and degraded `503` health reporting when disconnected.
4. **Role Model, Project Metadata & Logout Audit:** Highlighted the unused `MANAGER` role, unpersisted project UI inputs (`color` and `targetDate`), and the need for a clean client-side JWT logout flow that resets cached workspace state — all resolved during Phase 2.5 remediation.

*(A final Code0 frontend review pass remains pending after full live browser walkthrough testing.)*

### How Antigravity Was Used
- **Architecture & Implementation:** Scaffolded the `client/` and `server/` MERN workspaces, designed and built the light SaaS UI system (Tailwind v4 tokens, native `<dialog>` modals/drawers, responsive layout, API services/adapters), and built the layered Express + Mongoose backend.
- **Testing, QA & Debugging:** Authored 18 automated tests (`14` backend integration/model tests + `4` frontend adapter unit tests), performed a frontend-only QA audit fixing prioritized P0/P1/P2 UI and accessibility defects, diagnosed the initial MongoDB Atlas authentication error without exposing secrets, verified live Atlas startup and `/api/health`, and configured the GitHub Pages CI workflow.

---

## 15. Known Limitations

1. **Live End-to-End UI Verification Pending:** Live MongoDB Atlas connectivity and `GET /api/health` (`HTTP 200`, `"database": "connected"`) are verified, while full live browser testing of registration, login, project creation, issue/Kanban workflows, and comments (along with screenshots and a CodeZero frontend review) has not yet been completed.
2. **No Deployment / Production Hardening Yet:** Built and tested for local development/assessment; not deployed to a hosting provider.
3. **Stateless JWT Only:** Uses Bearer JWTs stored in `localStorage` with client-side logout; no refresh-token rotation, HTTP-only cookie session flow, or server-side token revocation list.
4. **No Rate Limiting or Brute-Force Throttling:** `/api/auth/login` and `/api/auth/register` do not yet enforce `express-rate-limit`.
5. **Comment Editing & Deletion Not Implemented:** Comments currently support listing (`GET`) and creation (`POST`) only.
6. **Non-Transactional Cascades:** Project and issue cascade deletes execute coordinated Mongoose `deleteMany` operations rather than multi-document ACID transactions (ensuring compatibility with standalone MongoDB as well as replica sets).

---

## 16. Future Improvements

- Complete live end-to-end verification against MongoDB Atlas and capture final application screenshots.
- Add automated frontend component/E2E tests (e.g., Playwright or Vitest + React Testing Library) covering full auth, Kanban drag-and-drop, and comment workflows.
- Add comment editing/deletion, project member invitation/management UI inside Project Details, and server-side pagination controls in the Issues table.
- Harden authentication for production with HTTP-only refresh cookies, token revocation, and request rate limiting.
- Add keyboard-driven Kanban column movement (e.g., `@dnd-kit` sortable keyboard sensor) and a `Cmd/Ctrl+K` command palette.
