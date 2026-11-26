# ⚖️ LegalTech Case Management Platform

Manage court cases, hearings, documents and lawyer-client communication with **real-time status tracking**.

**Stack:** React · Node.js/Express · Socket.io · Sequelize (SQLite by default, PostgreSQL optional) · JWT auth with role-based access control

## Quick start (3 terminals-worth of commands)

Requires Node.js 18+.

```bash
npm run install:all      # installs backend + frontend dependencies
npm run seed             # creates the database with demo data
npm run backend          # API + WebSocket server  -> http://localhost:5000
npm run frontend         # React app               -> http://localhost:3000   (new terminal)
```

No database setup needed: it uses a local SQLite file. To use PostgreSQL instead, run `docker compose up -d` and set `DB_DIALECT=postgres` in `backend/.env`.

### Demo accounts (password for all: `password123`)

| Role | Email | Notes |
|---|---|---|
| Lawyer | lawyer@firm.com | Asha Mehta - owns 2 cases |
| Lawyer | vikram@firm.com | Vikram Rao - owns 2 cases |
| Client | client@example.com | Rohan Kapoor |
| Client | neha@example.com | Neha Singh |
| Admin | admin@firm.com | Sees all cases |

## 5-minute demo script

1. **Auth + roles:** Sign in as `lawyer@firm.com`. Show the dashboard (stats, upcoming hearings, recent cases).
2. **Real-time tracking (the headline feature):** Open a second browser window (or incognito) signed in as `client@example.com`. Open the same case, **CIV-2026-001**, in both.
3. In the lawyer window change the status dropdown. The client's tracker, badge and activity log update **instantly with a toast**, no refresh.
4. Schedule a hearing as the lawyer, then it appears live for the client and the case auto-advances to "Hearing Scheduled".
5. **Documents:** Upload one *Visible to client* and one *Internal only* document. The client sees only the first. Upload the same title again to show **versioning (v2)**.
6. **Messaging:** Chat between both windows in real time.
7. **Security:** As the client, try to open Neha's case by URL, which returns 403. Mention JWT, bcrypt, RBAC, per-case authorization and the audit trail.

## Architecture

```
React SPA ──REST (axios + JWT)──▶ Express API ──Sequelize──▶ SQLite / PostgreSQL
    ▲                                  │
    └────── Socket.io (JWT auth) ◀─────┘   controllers emit events to per-case rooms
```

- **Per-case rooms:** a socket may only join `case:<id>` rooms for cases the user is authorised to see; the server re-checks on every join.
- **Event flow:** status change → DB update + `StatusLog` row → `status_updated` emitted to the case room → open dashboards update.
- **Internal documents** are never broadcast to the case room, since clients are members of it.

## Data model

`User` · `Case` · `CaseParty` · `Hearing` · `Document` (versioned) · `Message` · `StatusLog` (append-only audit trail)

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | public (register always creates a *client*) |
| GET | `/api/auth/me` · `/api/auth/users?role=` | authenticated / staff |
| GET/POST | `/api/cases` | scoped by role / admin, partner, lawyer |
| GET | `/api/cases/:id` · `/:id/status-history` | case participants |
| PATCH | `/api/cases/:id/status` | staff |
| POST | `/api/hearings` · PUT `/api/hearings/:id` · GET `/upcoming`, `/case/:id` | staff / scoped |
| POST | `/api/documents` (multipart) · GET `/case/:id` · GET `/:id/download` | staff upload; clients see only client-visible docs |
| POST/GET | `/api/messages` · `/api/messages/case/:id` | case participants |

## Tests

```bash
npm test
```
Runs a 20-check API smoke test (auth, RBAC, audit log, document visibility and versioning, messaging) and a 3-check real-time test (live push, room-level authorization, invalid-JWT rejection).

## Security notes

bcrypt password hashing · JWT auth on REST and WebSockets · role + per-resource authorization · helmet headers · login rate limiting · upload size limit · no self-assigned privileged roles. Before going to production: use a real `JWT_SECRET`, HTTPS, database migrations instead of `sync()`, S3-style storage with signed URLs, file-type validation and virus scanning, and refresh tokens / MFA.

## Roadmap (not built yet)

Billing and time tracking, email/SMS hearing reminders, calendar sync, e-signatures, OCR for scanned orders, court e-filing integrations, full-text search.
