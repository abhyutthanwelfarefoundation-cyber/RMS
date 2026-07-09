# Roster — Recruitment Tracker CRM

A multi-user recruitment tracking CRM for a staffing agency: five configurable
call/interview/selection/performance/joining trackers, a client submissions
directory, role-based access (Admin / Recruiter), and CSV import/export —
all in a single deployable Node.js service with a SQLite database.

## Tech stack

- **Frontend**: React 18 + Vite (plain JS)
- **Backend**: Node.js (>=22.5) + Express 4
- **Database**: SQLite via Node's built-in `node:sqlite` module — no native
  build step, no `better-sqlite3`, no Postgres.
- **Auth**: JWT in an `httpOnly` cookie, passwords hashed with bcrypt.
- **Deploy**: one Express service serves the built React app itself — no
  second host, no CORS/cookie cross-domain complexity.

## Repo structure

```
/
  client/   React + Vite app
  server/   Express API; serves client/dist in production
  README.md
  .gitignore
```

---

## Local development

You'll need **Node.js 22.5 or newer** (the app was built and tested against
22.22.2).

### 1. Server

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and set a real `JWT_SECRET` (any long random string —
e.g. run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
and paste the output). The server refuses to start without one.

```bash
npm run dev
```

This starts the API on `http://localhost:4000` (SQLite file created at
`server/data/data.sqlite`, gitignored).

### 2. Client

In a second terminal:

```bash
cd client
npm install
npm run dev
```

This starts the Vite dev server on `http://localhost:5173`, proxying `/api/*`
requests to the Express server on port 4000.

Open `http://localhost:5173`. The **first account you create becomes an
Administrator** (a one-time "bootstrap" screen). After that, only Admins can
add further team members from **Admin → Team Members**.

---

## Production deploy (Render.com)

The whole app deploys as **one web service**. Render builds the React app,
then starts Express, which serves the built frontend and the `/api/*` routes
from the same origin — no CORS or cross-domain cookie issues.

### Steps

1. Push this repo to GitHub (or GitLab/Bitbucket).
2. In Render, create a **New Web Service** pointing at the repo.
3. **Build command**:
   ```
   cd client && npm install && npm run build && cd ../server && npm install
   ```
4. **Start command**:
   ```
   cd server && npm start
   ```
5. **Environment variables** (Render dashboard → Environment):
   | Key | Value |
   |---|---|
   | `JWT_SECRET` | a long random string (required — the server won't boot without it) |
   | `NODE_ENV` | `production` |
   | `CLIENT_ORIGIN` | your Render URL, e.g. `https://your-app.onrender.com` |
   | `NODE_VERSION` | `22.12.0` (or higher — `node:sqlite` needs a recent Node; Render often defaults to an older LTS otherwise) |
   | `PORT` | leave unset — Render provides this automatically |
6. **Persistent disk (required)**: SQLite writes to `server/data/data.sqlite`
   on the local filesystem. Render's filesystem is **ephemeral** by default —
   every deploy or restart wipes it. Add a persistent disk under the service's
   **Disks** tab:
   - Mount path: `/opt/render/project/src/server/data`
   - Size: 1 GB is plenty to start
   Without this, all trackers, clients, and users disappear on the next
   deploy or restart.
7. Deploy. On first load, visit the app URL and complete the bootstrap screen
   to create your admin account.

### Why these specific choices

- **Single service, not split frontend/backend hosts** — avoids CORS and
  cross-site cookie configuration entirely, since the `httpOnly` auth cookie
  is same-origin.
- **`node:sqlite` instead of `better-sqlite3`** — no native compilation
  (`node-gyp`/Python) required at build time, which is a common source of
  broken deploys on free-tier hosting.
- **Persistent disk** — without one, the "database" resets on every deploy,
  which is the single most common way this kind of app silently loses data
  in production.

---

## Data model

Trackers and client submissions store their custom fields as a JSON object
per row, validated against a JSON column-definition list, rather than real
SQL columns. This is deliberate: it lets anyone add, rename, or delete a
field from the UI without ever running `ALTER TABLE` or building dynamic SQL,
which removes an entire class of SQL-injection risk by design. All actual
database queries are parameterized.

## Security notes

- Login is rate-limited (15 attempts / 15 minutes).
- Passwords require 8+ characters and are hashed with bcrypt (cost factor 10).
- The JWT lives in an `httpOnly`, `SameSite=Lax` cookie — never in
  `localStorage`.
- CSV export escapes any cell starting with `=`, `+`, `-`, or `@` to prevent
  spreadsheet formula injection when the file is opened in Excel/Sheets.
- CSV import runs inside a database transaction — a malformed file can't
  half-apply.
- An Admin can disable, re-enable, change the role of, or delete other users,
  but can't deactivate or delete their own account (to prevent accidental
  lockout).

## Features at a glance

- **5 fixed trackers** (Daily Calling Sheet, Interview Tracker, Selection
  Tracker, Monthly Performance, Joining Tracker), each with an inline-editable
  grid, add/delete rows, add/rename/delete columns, CSV import (replace or
  append) and export, and row attribution (who added it, when).
- **Client directory** — add/delete clients, quick submitted/selected/joined
  stats per client, and a per-client candidate grid with the same grid
  capabilities as the trackers.
- **Dashboard** — row counts across every tracker plus client totals, and an
  Admin-only "Reset all data" action (wipes tracker/client data, keeps user
  accounts).
- **Team management** (Admin only) — create Recruiter/Admin accounts with a
  temporary password, disable/enable/delete accounts.
