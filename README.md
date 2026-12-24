# Code0 Technical Assessment

This repository contains three assessment tasks:

- **Task 1 — MERN Development (`Task-1-MERN-Development/`)**: **DevTrack**, a full-stack developer productivity and placement-prep tracking platform built with MongoDB, Express.js, React.js, and Node.js.
- **Task 2 — Code0 Testing (`Task-2-Code0-Testing/`)**: Functional testing of the Code0 VS Code extension using an existing public GitHub repository.
- **Task 3 — Product Management (`Task-3-Product-Management/`)**: Product exploration, improvement opportunities, feature proposals, and PRD for Code0.

---

## DevTrack — Architecture & Overview

DevTrack unifies placement preparation across four interconnected modules backed by JWT authentication and user-scoped MongoDB Atlas collections:

1. **Productivity Dashboard (`/dashboard`)** — Live KPIs (DSA solved, active projects, pending/completed tasks, daily goal progress), interactive Daily Goal targets with `+/−` stepper, upcoming deadlines, recent tasks, streak chip, and 7-day activity mini-chart.
2. **Task Management (`/tasks`)** — Kanban board (HTML5 drag-and-drop + quick move buttons) and List view with search, priority/status filters, overdue indicators, and full CRUD modal.
3. **DSA Problem Tracker (`/dsa`)** — SDE-sheet style tracker (Striver, Blind 75, Love Babbar, NeetCode 150) with overall and Easy/Medium/Hard progress bars, topic-wise accordions + flat table toggle, external links, approach notes, and auto-sync to daily goals & streaks.
4. **Project Tracker (`/projects`)** — Personal, Academic, Open Source, and Hackathon builds with status tabs, tech-stack chip editor, completion progress slider, GitHub & live demo links, and search by name/technology.
5. **Progress Analytics (`/analytics`)** — Powered by MongoDB aggregations and Recharts: Weekly Progress bar chart (7 days / 4 weeks), 90-day GitHub-style coding consistency heatmap, current/longest streak cards, task completion donut chart, DSA difficulty donut chart, and topic mastery horizontal bar chart.

```mermaid
flowchart LR
  U[Student / Developer Browser] --> FE["React + Vite Client\n(Axios + JWT Interceptor)"]
  FE -->|"REST API + Bearer JWT"| API["Express 5 API Server\n(CORS + Error Handler)"]
  API --> MW["JWT Auth Middleware\n(protect)"]
  MW --> C1["Auth Controller\n/api/auth"]
  MW --> C2["Task Controller\n/api/tasks"]
  MW --> C3["DSA Controller\n/api/dsa"]
  MW --> C4["Project Controller\n/api/projects"]
  MW --> C5["Dashboard & Analytics\n/api/dashboard, /api/analytics"]
  C1 & C2 & C3 & C4 & C5 --> DB[("MongoDB Atlas\n(Mongoose 9)")]
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Axios, Recharts, Lucide Icons, Modern CSS Design System |
| **Backend** | Node.js, Express 5, Mongoose 9, CORS, dotenv |
| **Database** | MongoDB Atlas |
| **Auth & Security** | `bcryptjs` (salt rounds: 12), `jsonwebtoken` (7d JWT Bearer auth) |

---

## Folder Structure

```text
Task-1-MERN-Development/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── api/axios.js               # Axios instance, JWT interceptor, 401 auto-logout
│       ├── components/
│       │   ├── AppLayout.jsx          # Collapsible sidebar + top bar + daily goal pill
│       │   ├── BrandLogo.jsx          # DevTrack SVG logo mark
│       │   ├── DsaProblemModal.jsx    # Add/Edit DSA problem modal
│       │   ├── ProjectModal.jsx       # Add/Edit project modal with tech chips
│       │   ├── ProtectedRoute.jsx     # Auth gate redirecting to /login
│       │   └── TaskModal.jsx          # Add/Edit task modal
│       ├── context/AuthContext.jsx    # Global session & daily goal snapshot
│       ├── pages/
│       │   ├── AnalyticsPage.jsx      # Recharts dashboards & 90-day heatmap
│       │   ├── DashboardPage.jsx      # Live KPIs, goals widget, deadlines, mini-chart
│       │   ├── DsaPage.jsx            # SDE-sheet accordion + flat table
│       │   ├── LoginPage.jsx          # Split-screen SaaS login
│       │   ├── ProjectsPage.jsx       # Project card workspace
│       │   ├── RegisterPage.jsx       # Split-screen SaaS register + strength meter
│       │   └── TasksPage.jsx          # Kanban board + List view
│       ├── utils/formatters.js        # Date, overdue, initials helpers
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js                      # Express app, CORS, health checks, routes
    ├── config/db.js                   # MongoDB Atlas connection
    ├── controllers/
    │   ├── analyticsController.js
    │   ├── authController.js
    │   ├── dashboardController.js
    │   ├── dsaController.js
    │   ├── projectController.js
    │   └── taskController.js
    ├── middleware/
    │   ├── authMiddleware.js          # protect JWT middleware
    │   └── errorMiddleware.js         # 404 & centralized error handler
    ├── models/
    │   ├── DailyGoal.js
    │   ├── DSAProblem.js
    │   ├── Project.js
    │   ├── Task.js
    │   └── User.js
    ├── routes/
    │   ├── analyticsRoutes.js
    │   ├── authRoutes.js
    │   ├── dashboardRoutes.js
    │   ├── dsaRoutes.js
    │   ├── projectRoutes.js
    │   └── taskRoutes.js
    ├── scripts/
    │   └── seed.js                    # Optional demo data seed script
    └── utils/
        ├── analyticsService.js        # MongoDB aggregations & streak engine
        ├── dailyGoalSync.js           # Auto-sync daily tasks & solved DSA counts
        └── date.js
```

---

## Environment Setup & Running Locally

### 1. Configure Environment Variables

**Backend (`Task-1-MERN-Development/server/.env`):**
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/devtrack
JWT_SECRET=<your-strong-secret>
CLIENT_URL=http://localhost:5173
```
> Make sure your current IP address is whitelisted in **MongoDB Atlas → Network Access**.

**Frontend (`Task-1-MERN-Development/client/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install & Run

```powershell
# Terminal 1 — Backend API
cd Task-1-MERN-Development/server
npm install
npm run dev

# Terminal 2 — Frontend Client
cd Task-1-MERN-Development/client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Optional Demo Seed Script

Populate realistic sample DSA problems (22), tasks (10), projects (5), and today's daily goal for instant chart/tracker demos:

```powershell
cd Task-1-MERN-Development/server
npm run seed
```
- **Default demo credentials:** `demo@devtrack.io` / `DevTrack@123` (override via `SEED_EMAIL` and `SEED_PASSWORD` env vars).

---

## REST API Reference

All routes except `/`, `/api/health`, `/api/auth/register`, and `/api/auth/login` require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | No | Basic API status check |
| `GET` | `/api/health` | No | Health check with timestamp |
| `POST` | `/api/auth/register` | No | Register new user, return JWT + safe user |
| `POST` | `/api/auth/login` | No | Authenticate user, return JWT + safe user |
| `GET` | `/api/auth/me` | Yes | Return current authenticated user profile |
| `GET` | `/api/tasks` | Yes | List tasks (`?status=&priority=&search=`), sorted by deadline |
| `GET` | `/api/tasks/:id` | Yes | Get single task scoped to user |
| `POST` | `/api/tasks` | Yes | Create task (auto-sets `completedAt` if `completed`) |
| `PUT` | `/api/tasks/:id` | Yes | Update task & sync daily goal completion |
| `DELETE` | `/api/tasks/:id` | Yes | Delete task & sync daily goal completion |
| `GET` | `/api/dsa` | Yes | List DSA problems (`?topic=&difficulty=&status=&sheetTag=&search=`) |
| `GET` | `/api/dsa/stats` | Yes | MongoDB aggregation: totals, difficulty, topic & sheet breakdown |
| `POST` | `/api/dsa` | Yes | Create DSA problem (sets `solvedAt` if `Solved`) |
| `PUT` | `/api/dsa/:id` | Yes | Update DSA problem, toggle `solvedAt`, sync daily goal |
| `DELETE` | `/api/dsa/:id` | Yes | Delete DSA problem & sync daily goal |
| `GET` | `/api/projects` | Yes | List projects (`?status=&category=&search=`) |
| `POST` | `/api/projects` | Yes | Create project with tech tags & URL validation |
| `PUT` | `/api/projects/:id` | Yes | Update project (auto-sets `progress: 100` on `Completed`) |
| `DELETE` | `/api/projects/:id` | Yes | Delete project |
| `GET` | `/api/dashboard/summary` | Yes | Live KPIs, daily goal, upcoming/recent tasks, streak, 7d activity |
| `PUT` | `/api/dashboard/daily-goal` | Yes | Update daily/weekly targets & problem counter |
| `GET` | `/api/analytics` | Yes | Aggregations for 7d/4w progress, 90d heatmap, streaks, task & DSA charts |
