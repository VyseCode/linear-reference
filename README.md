# Orbit — Linear-style issue tracker

A reference implementation inspired by **Linear**. Orbit is a focused issue-tracking workspace: teams, projects, cycles, labels, list and board views, assignment workflows, comments, activity history, notifications and a velocity dashboard.

> This is a self-contained local reference. It does **not** connect to real external services. See [Simulation boundary](#simulation-boundary).

## Features

- **Teams & membership** — team keys, admins/members, add or remove members, last-admin protection, per-team data isolation.
- **Projects** — goals with leads, status, target dates and linked issue counts.
- **Issues** — title, description, six statuses, five priorities, assignee, labels, estimate, due date, cycle, project and auto-numbered keys (`ENG-14`, `DSGN-6`).
- **Discovery** — list view with search, status/priority/assignee/team/cycle filters, sorting and bounded pagination; board view with drag-and-drop status changes.
- **Assignment workflow** — assign to members only, activity history for every status/priority/assignee/label/cycle/project change, in-app notifications.
- **Cycles** — one active cycle per team (database-enforced), progress tracking, completion lock, velocity report.
- **Labels** — per-team CRUD, case-insensitive duplicate protection, safe unlinking on delete.
- **Dashboards** — my issues, open/in-progress/completed stats and per-cycle velocity.
- **Keyboard shortcuts** — `C` new issue, `/` issues, `G` then `I`/`B` navigate; on an issue: `A` assign to me, `S` next status, `P` next priority, `M` focus comment.
- **UI** — original "mission control" identity: dark navy rail, warm paper canvas, signal-orange accent, crisp 6–10px radii, inline SVG icons, accessible labels/focus, empty/loading/error states, responsive layout.

## Stack

Next.js 16.4.6 App Router · React 19 · Tailwind CSS 4 · TypeScript · MongoDB + Mongoose · bcryptjs · jose (JWT in HTTP-only cookie) · zod.

## Setup

Requirements: Node.js 20.9+, a local MongoDB on `127.0.0.1:27017`.

```bash
npm install
cp .env.example .env.local
npm run seed          # creates indexes, wipes ONLY linear_ref, loads demo data
npm run dev           # http://localhost:3000 (or set PORT=3223)
```

`.env.local`:

| Variable | Default | Notes |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/linear_ref` | Seeder refuses any database other than `linear_ref`. |
| `JWT_SECRET` | dev placeholder | Change before any real deployment. |
| `NOTIFICATION_ADAPTER` | `in-app` | `in-app` or `console`; see boundary below. |

The seed is re-runnable and idempotent: 6 users, 2 teams, 3 projects, 7 labels, 4 cycles, 18 issues, 4 comments, 6 activities, 3 notifications.

### Demo accounts

All passwords are `password123`.

| Email | Teams / role |
| --- | --- |
| `avery@orbit.dev` | Engineering — admin |
| `marcus@orbit.dev` | Engineering — admin |
| `priya@orbit.dev` | Engineering + Design System — member |
| `daniel@orbit.dev` | Engineering — member |
| `sofia@orbit.dev` | Design System — admin |
| `mei@orbit.dev` | Design System — member |

## Local deploy

```bash
npm run build && npm start -- -p 3223
```

Quality gates used during verification: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run seed`.

## API

All endpoints except auth require the session cookie. `401` = signed out, `403` = not a team member / insufficient role, `404` = missing resource.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account, set session |
| POST | `/api/auth/login` | Sign in, set session |
| POST | `/api/auth/logout` | Clear session |
| GET | `/api/auth/me` | Current user (or `user: null`) |
| GET, POST | `/api/teams` | My teams / create team |
| GET | `/api/teams/[id]` | Team with members |
| POST | `/api/teams/[id]/members` | Add member by email (admin) |
| DELETE | `/api/teams/[id]/members/[userId]` | Remove member (admin) |
| GET, POST | `/api/projects` | Projects / create (admin) |
| GET, PATCH, DELETE | `/api/projects/[id]` | Project detail / edit / delete |
| GET, POST | `/api/labels` | Labels for a team / create (admin) |
| PATCH, DELETE | `/api/labels/[id]` | Edit / delete label (admin) |
| GET, POST | `/api/cycles` | Cycles for a team / create (admin) |
| GET, PATCH, DELETE | `/api/cycles/[id]` | Cycle detail, progress / activate / complete / delete |
| GET, POST | `/api/issues` | Filtered, sorted, paginated issues / create |
| GET, PATCH, DELETE | `/api/issues/[id]` | Issue detail / edit / delete |
| GET, POST | `/api/issues/[id]/comments` | Comments / add comment |
| GET | `/api/issues/[id]/activity` | Status/field change history |
| GET | `/api/board` | Issues grouped by status for a team |
| GET | `/api/dashboard` | Stats for a team |
| GET | `/api/dashboard/my-issues` | Issues assigned to the viewer |
| GET | `/api/dashboard/velocity` | Completed vs committed per cycle |
| GET | `/api/notifications` | Inbox for the viewer |
| POST | `/api/notifications/[id]/read` | Mark own notification read |

## Simulation boundary

No real external services are integrated: **email, Slack/Discord, SSO/OAuth, GitHub commit linking, realtime/WebRTC collaboration, calendar sync and file/CDN uploads are out of scope**. Nothing attempts a network call to those providers.

The only outbound-style concern — notifications — sits behind a swappable interface in `lib/notifications.ts`:

```
NotificationAdapter { name: string; send(input: NotificationInput): Promise<void> }
```

- The default `InAppNotificationAdapter` writes a genuine notification document to MongoDB and renders it in the inbox; a `ConsoleNotificationAdapter` is included as a second implementation.
- `notify()` validates every input with a zod schema **at the adapter boundary** and isolates delivery failures so they never break the workflow that triggered them.
- **Swap path:** implement `NotificationAdapter` (e.g. `EmailNotificationAdapter` using your provider SDK), register it in the `adapters` map, then set `NOTIFICATION_ADAPTER=email` in `.env.local`. No route or UI changes are needed.

All other app logic — authentication, authorization, team scoping, workflow rules, indexes, validation, activity history and UI — is real and runs entirely against the local database.

## Known limitations

- Search uses escaped regex matching over title/key/description; a text index exists but ranking is not exposed.
- Notifications are polled on navigation rather than pushed over a websocket (see boundary).
- No file attachments, no issue templates, no sub-issues and no bulk edit.
- Route-level loading skeletons are applied to index pages; detail pages rely on error/not-found boundaries so missing resources return a true HTTP 404.
- The JWT secret and Mongo URI are local-development defaults; production needs real secrets and TLS.
