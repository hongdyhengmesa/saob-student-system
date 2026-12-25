# EduCore API (NestJS + TypeORM)

Backend for the EduCore student management system. It exposes a REST API for
authentication, users, students, teachers, classes, subjects, scores,
attendance, reports and school settings.

## Requirements

- Node.js 20+
- PostgreSQL 14+ (or Docker)

## Quick start with Docker

`docker-compose.yml` runs PostgreSQL using the same `DB_*` values as `.env`.

```bash
npm install
cp .env.example .env        # already present in this checkout
npm run db:up               # start PostgreSQL in Docker
npm run start:dev           # start the API on http://localhost:3000
```

The database name defaults to `sms`, user `postgres`, password `postgres`, and
host port `5433` (5432 often belongs to a local PostgreSQL install). Change
`DB_NAME`, `DB_USERNAME`, `DB_PASSWORD`, or `DB_PORT` in `.env` and restart the
stack with `npm run db:down && npm run db:up`.

Useful database commands:

```bash
npm run db:up      # start PostgreSQL
npm run db:logs    # follow PostgreSQL logs
npm run db:down    # stop PostgreSQL (keeps data)
npm run db:reset   # stop and delete the data volume, then start fresh
```

Connect to it directly:

```bash
psql postgresql://postgres:postgres@localhost:5433/sms
```

## Setup without Docker

```bash
npm install
cp .env.example .env
# edit .env so the DB_* values (or DATABASE_URL) point at your database
npm run start:dev
```

The API listens on `http://localhost:3000` by default. On first start the
database schema is synchronized (unless disabled) and a default administrator
is seeded when the `users` table is empty.

**Development only:** the seeded login is `admin@gmail.com` / `password123`.
In production you **must** set `ADMIN_PASSWORD`, `JWT_SECRET`, and
`CORS_ORIGIN`; the app refuses to use a guessable secret or an open CORS
allowlist in production.

## Environment variables

| Variable          | Default                    | Purpose                                   |
| ----------------- | -------------------------- | ----------------------------------------- |
| `DB_HOST`         | `localhost`                | PostgreSQL host                           |
| `DB_PORT`         | `5433`                     | PostgreSQL host port                      |
| `DB_NAME`         | `sms`                      | Database name                             |
| `DB_USERNAME`     | `postgres`                 | Database user                             |
| `DB_PASSWORD`     | `postgres`                 | Database password                         |
| `DATABASE_URL`    | –                          | Full URL; overrides the `DB_*` values     |
| `JWT_SECRET`      | required (≥ 32 random chars) | Token signing secret; no fallback         |
| `JWT_EXPIRES_IN`  | `1d`                       | Token lifetime                            |
| `PORT`            | `3000`                     | HTTP port                                 |
| `CORS_ORIGIN`     | localhost in dev, required in prod | Comma separated allowed frontend origins |
| `API_PREFIX`      | none                       | Optional global prefix (e.g. `api`)       |
| `MAINTENANCE_MODE` | `false`                   | `true` blocks normal API traffic with 503 |
| `MAINTENANCE_MESSAGE` | built-in text          | Message shown on the maintenance screen  |
| `MAINTENANCE_UNTIL` | none                     | Optional ISO date/time shown to users     |
| `MAINTENANCE_RETRY_SECONDS` | `300`             | `Retry-After` value sent with 503         |
| `DB_SYNCHRONIZE`  | `true` outside production  | Auto-create/update tables                 |
| `DB_SSL`          | `true` (verified)          | `false` local only; `unverified` escape hatch |
| `DB_LOGGING`      | `false`                    | Log SQL queries                           |
| `ADMIN_EMAIL`     | `admin@gmail.com`          | Seeded admin email                        |
| `ADMIN_PASSWORD`  | dev default; required in prod | Seeded admin password                   |
| `ADMIN_USERNAME`  | `admin`                    | Seeded admin username                     |

## Authentication

Every route requires a `Bearer` token except the ones marked `@Public()`.
Roles are stored as numeric ids in `users.role_id` and included in the JWT:

| id | role          | can manage                                                |
| -- | ------------- | --------------------------------------------------------- |
| 1  | `admin`       | everything: users, school settings, announcements, academic data |
| 2  | `teacher`     | read academic data only                                   |
| 3  | `staff`       | read academic data only                                   |
| 4  | `head_teacher`| students, teachers, classes, subjects, scores, attendance  |

Read routes for academic data accept any signed-in user. Write routes
(create/update/delete on `/students`, `/teachers`, `/classes`, `/subjects`,
`/scores`, `/attendance`) require `role_id = 1` or `4`. User management,
`PATCH /settings/:id`, `PATCH /maintenance` and announcement management are
admin-only.
`GET /users/me` and `PATCH /users/me` (display name) work for every signed-in
user; password changes go through `POST /auth/change-password`.

```bash
# Log in
curl -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@gmail.com","password":"password123"}'

# Use the returned token
curl http://localhost:3000/students \
  -H "Authorization: Bearer <access_token>"
```

## Maintenance / upgrade mode

There are two switches; maintenance is on when **either** is on:

1. **Runtime toggle (no restart).** Sign in as an administrator, open
   **Settings → Maintenance mode**, enable it and press *Apply maintenance
   settings*. The value is stored in the `maintenance_settings` table and takes
   effect on the very next request. Turn it off from the same card when the
   update is finished. This is the normal way to do it.
2. **Environment flag (emergency override).** Set `MAINTENANCE_MODE=true` and
   restart the backend. While this is `true`, maintenance stays on even if an
   admin turns the database toggle off, so it is useful if the UI is
   unreachable. Remove the variable (or set it to `false`) to give control back
   to the admin toggle.

While maintenance is on:

- normal API requests return `503` with `code: MAINTENANCE_MODE` and a
  `Retry-After` header;
- `GET /maintenance`, `GET /health` and `POST /auth/login` remain reachable so
  the frontend can detect recovery and a signed-out admin can still log in;
- requests carrying a valid admin JWT keep working, so an admin can open
  Settings and switch maintenance off;
- the Vue frontend shows a full-screen maintenance notice to everyone else and
  reloads automatically once maintenance is switched off.

`GET /maintenance` is public and returns:

```json
{
  "enabled": true,
  "message": "We are upgrading EduCore right now.",
  "until": "2026-11-24T10:00:00.000Z",
  "retryAfterSeconds": 300,
  "source": "database",
  "envForced": false
}
```

`PATCH /maintenance` is admin-only (`role_id = 1`):

```json
{ "enabled": true, "message": "Back soon", "until": "2026-11-24T10:00:00Z" }
```

`message` and `until` are optional (`until: null` clears it). The env variables
`MAINTENANCE_MESSAGE`, `MAINTENANCE_UNTIL` and `MAINTENANCE_RETRY_SECONDS`
provide fallbacks when no admin message has been saved.

If you deploy with `DB_SYNCHRONIZE=false`, create the `maintenance_settings`
table (via your migration process) before using the database toggle. Until then
the API safely falls back to the environment flag only.

## Security behaviour

- **Validation:** every DTO is validated with a global `ValidationPipe`.
  Unknown fields are rejected (`forbidNonWhitelisted: true`), so mass-assignment
  attempts fail with `400` instead of being silently applied. Clients must only
  send documented fields.
- **Database:** all search values are bound parameters; sort columns come from
  fixed maps, never from string interpolation. `LIKE` wildcards in user input
  are escaped.
- **Rate limits:** global ceiling of 120 requests/minute/IP; login and
  password changes are limited to 5/minute/IP. QR submissions use the global
  limit so students on shared school Wi-Fi can check in together.
- **Headers:** Helmet sets HSTS, `X-Content-Type-Options`,
  `X-Frame-Options` and a restrictive CSP.
- **Links:** announcement `link_url` accepts only valid `http`/`https` URLs.
- **Production requirements:** `JWT_SECRET`, `CORS_ORIGIN` and `ADMIN_PASSWORD`
  must be set. See `SECURITY.md` at the repository root for the full rationale.

## Main endpoints

| Method | Path                     | Notes                                  |
| ------ | ------------------------ | -------------------------------------- |
| GET    | `/`                      | Public service info                    |
| GET    | `/health`                | Public health check                    |
| POST   | `/auth/login`            | Public login                           |
| GET    | `/auth/profile`          | Current user profile                   |
| POST   | `/auth/change-password`  | Change own password                    |
| POST   | `/auth/forgot-password`  | Request a password reset code by email |
| POST   | `/auth/reset-password`   | Set a new password with email + code   |
| GET    | `/users/me`              | Current user (any signed-in user)      |
| PATCH  | `/users/me`              | Update own display name                |
| GET    | `/users`                 | Admin only                             |
| POST   | `/users`                 | Admin only; `role_id` accepts 1-4      |
| GET    | `/students`              | `search`, `class_id`, `status`, `sort`, `order`, `page`, `limit` |
| GET    | `/students/:id`          | Single student                         |
| GET    | `/teachers`              | `search`, `main_subject`, `sort`, `order`, `page`, `limit` |
| GET    | `/teachers/:id`          | Single teacher                         |
| GET    | `/classes`               | All classes                            |
| GET    | `/scores`                | `year`, `month` (1-12), `semester` (1-2), `class_name`, `search` |
| GET    | `/scores/roster`         | `month`, `year` and optional `class_name` — enrolled students with their result |
| GET    | `/scores/:id`            | Single monthly result                  |
| POST   | `/scores`                | Create a monthly result                |
| PATCH  | `/scores/:id`            | Update a result (or move it to another month) |
| DELETE | `/scores/:id`            | Delete a result                        |
| GET    | `/settings/:id`          | School settings (id `1` is created on demand) |
| PATCH  | `/settings/:id`          | Admin only                             |
| GET    | `/schedule`              | Timetable; optional `classId`, `subjectId`, `teacherId`, `weekday` |
| GET    | `/schedule/now`          | Current and next class slot in school time |
| GET    | `/schedule/:id`          | Single timetable entry                 |
| POST   | `/schedule`              | Academic managers only                 |
| PATCH  | `/schedule/:id`          | Academic managers only                 |
| DELETE | `/schedule/:id`          | Academic managers only                 |

`/students` and `/teachers` return a plain array by default. Add `page` and/or
`limit` to receive `{ data, meta: { total, page, limit, totalPages } }` instead.

## Weekly class schedule

The timetable stores one entry per `classId + weekday + periodId`:

- `weekday` is `1` (Monday) through `6` (Saturday).
- `periodId` is `1`–`7`: morning `07:00–08:00`, `08:00–09:00`, `09:00–10:00`,
  `10:00–11:00`; afternoon `14:00–15:00`, `15:00–16:00`, `16:00–17:00`.
- `teacherId` is optional. Subjects must belong to the class grade level, using
  the same section/grade matching rule as attendance.
- `GET /schedule/now` returns the current and next slot (including their
  entries) in the school timezone from `settings.timezone`, defaulting to
  `Asia/Phnom_Penh`. The Attendance page uses it to preselect the class and
  subject for marking.

```bash
curl -X POST "http://localhost:3000/schedule" \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"classId":1,"subjectId":2,"teacherId":null,"weekday":1,"periodId":3}'
```

## Monthly scores

Scores are stored as one result per student, class, month and year:

- Semester 1 covers January - June (`month` 1-6).
- Semester 2 covers July - December (`month` 7-12).
- `semester` is always derived from `month`, so callers only send `month`.
- `year` defaults to the current year when omitted.
- `rank` is calculated inside the same class, month and year, and is
  recalculated automatically whenever a result is created, moved or deleted.
- Full marks are grade-aware: in Grades 7 and 8 Khmer is out of 100 and the
  other seven subjects are out of 50 (450 total); in Grade 9 Math and Khmer are
  out of 100, Biology, Geography and History are out of 35, and the other three
  subjects are out of 50 (455 total); in other grades every subject is out of 50
  (400 total). `average` and the letter `grade` are calculated against that
  total, and marks above the maximum are rejected with HTTP 400.

```bash
# All Semester 1 results for 2026 in class 7A
curl "http://localhost:3000/scores?year=2026&semester=1&class_name=7A" \
  -H "Authorization: Bearer <access_token>"

# Create the February result for a student
curl -X POST http://localhost:3000/scores \
  -H "Authorization: Bearer <access_token>" \
  -H 'Content-Type: application/json' \
  -d '{"student_name":"Kim Tola","class_name":"7A","gender":"Male","month":2,"year":2026,"math":45,"khmer":75,"physics":40,"chemistry":38,"biology":35,"geography":42,"history":40,"english":45}'
```

Rows created before monthly scores existed are assigned to January, Semester 1
of the current year by the column defaults.

### Students enrolled in a class

`GET /scores/roster?month=5&year=2026` returns every enrolled student (by
`students.class_id`), each with the result they already have for that month.
Add `class_name=7A` to narrow it to one class. Students without a result come
back with `score_id: null`, `has_score: false` and `null` mark fields, so the UI
can list them in the Scores table before any marks are entered.

```json
[
  {
    "student_id": 12,
    "student_code": "STU001",
    "student_name": "Kim Tola",
    "class_name": "7A",
    "gender": "Male",
    "score_id": null,
    "has_score": false,
    "month": 5,
    "year": 2026,
    "semester": 1,
    "math": null
  }
]
```

A result can now be linked to an enrolled student with `student_id`:

```bash
curl -X POST http://localhost:3000/scores \
  -H "Authorization: Bearer <access_token>" \
  -H 'Content-Type: application/json' \
  -d '{"student_id":12,"month":5,"year":2026,"math":80,"khmer":75,"physics":40,"chemistry":38,"biology":35,"geography":42,"history":40,"english":45}'
```

When `student_id` is present, `student_name`, `class_name` and `gender` are read
from the student (and its class) instead of the request body, so the rest of
those fields are optional. Name-only payloads still work for legacy clients.
The link is nullable and uses `ON DELETE SET NULL`, so deleting a student keeps
its historical results.

## Notifications

Signed-in users of every role have a notification inbox. The full contract is
in `../docs/notifications-api.md`.

| Method | Path                          | Notes                                  |
| ------ | ----------------------------- | -------------------------------------- |
| GET    | `/notifications`              | `page`, `limit`, `unreadOnly`; paginated |
| GET    | `/notifications/unread-count` | `{ count }`                            |
| POST   | `/notifications/:id/read`     | Only the owner can mark a row read     |
| POST   | `/notifications/read-all`     | `{ success, updated }`                 |

Rows are produced server-side for student enrolments (staff), monthly scores
(the linked student) and Help Hub events. Writes are best-effort: a notification
failure is logged but never rolls back the action that caused it. Announcements
keep their own feed and read state; the frontend merges both sources.

If `DB_SYNCHRONIZE=false` in production, create the `notifications` table and
its two indexes via your migration process before enabling these routes.

## Deploying to Render + Netlify

The repository root contains `render.yaml` and `netlify.toml`, so both hosts can
deploy this monorepo without copying files manually.

1. Push the repo to GitHub (`main` is used in the examples below).
2. In Render, choose **New → Blueprint**, connect the repo, select `main`, and
   use `render.yaml`. Render creates:
   - `educore-db` (Postgres, Singapore)
   - `educore-api` (NestJS web service, Singapore)
3. Provide only the prompted values:
   - `DB_SYNCHRONIZE`: enter `true` on the first deploy so the empty database
     gets its tables. After the first successful deploy, change it to `false`
     in the Render dashboard.
   - `ADMIN_PASSWORD`
   - `CORS_ORIGIN` (use a temporary `https://example.netlify.app` if the
     frontend is not deployed yet, then update it after step 4)
   - all `MAIL_OAUTH_*` values for the Gmail sender

   `JWT_SECRET` is generated by Render, so do not paste a placeholder there.
   `FRONTEND_URL` is not used by this project: the reset email contains a
   6-digit code, not a link.
4. In Netlify, **Add new site → Import an existing project**, select the same
   repo. `netlify.toml` sets the base to `sms_frontend`, builds with `npm run
   build`, publishes `dist`, and adds the Vue SPA rewrite. Add this build-time
   environment variable:
   ```env
   VITE_API_URL=https://educore-api.onrender.com
   ```
   Use the real Render service URL shown in the dashboard.
5. Back in Render, set `CORS_ORIGIN` to the real Netlify origin
   (for example `https://educore-school.netlify.app`) and redeploy the API.
6. Verify:
   ```bash
   curl https://educore-api.onrender.com/health
   ```

The exact production environment contract is in `.env.production.example`.
You can check a local environment before deploying with:

```bash
npm run env:check
```

The checked-in Blueprint uses **free** plans so no payment is required. Free web
services sleep after inactivity, so the first request after idle is slow, and
free Postgres has a limited lifetime. For real school data, change both `plan`
values in `render.yaml` to `0.5c-512mb` (web) and `0.5c-1g` (database).

Free web services cannot run `preDeployCommand`, so apply the index migration
manually after the first successful deploy:

```bash
# Local machine, using the Render Postgres external connection string:
DATABASE_URL='postgresql://...' DB_SSL=true npm run migrate:indexes
```

The first deploy uses `DB_SYNCHRONIZE=true` to create the tables. Change that
Render environment variable to `false` immediately after the first successful
deploy so normal restarts never alter the schema.

For a local database:

```bash
npm run build
DATABASE_URL='postgresql://...' DB_SSL=false npm run db:prepare
```

## Hosting performance checklist

For a hosted deployment, use these settings so the API stays fast under
concurrent requests:

```env
NODE_ENV=production
DATABASE_URL=postgresql://user:password@host:5432/educore
DB_SSL=true
DB_SYNCHRONIZE=false           # true only for the first empty-database deploy
DB_LOGGING=false
DB_POOL_MAX=10                 # lower for serverless/hosted Postgres limits
TRUST_PROXY=1                  # only when behind a trusted reverse proxy
COMPRESS_RESPONSES=true        # disable only if the proxy already compresses
CORS_ORIGIN=https://your-site.netlify.app
```

Production uses `DB_SYNCHRONIZE=false`, so schema/index changes are not applied
by the web process. After creating the tables, apply the idempotent index
migration with:

```bash
npm run migrate:indexes
# or directly:
psql "$DATABASE_URL" -f migrations/001-performance-indexes.sql
```

The free Render plan has no `preDeployCommand`, so run this once manually. Paid
plans can add `preDeployCommand: npm run db:prepare` to do it automatically.

The indexes match the entity definitions and cover the hot filters (students,
scores, notifications, announcements, password reset codes). The API also
compresses responses over 1 KB, uses a bounded DB connection pool, keeps HTTP
connections warm, and enables graceful shutdown so deploys do not drop active
requests.

`TRUST_PROXY` must be `1` (or the proxy IP/chain) when hosted behind a reverse
proxy; otherwise throttling will see the proxy IP instead of the client. Leave
it unset when the API is exposed directly, because trusting a spoofed
`X-Forwarded-For` header would bypass rate limits.

## Scripts

```bash
npm run start:dev   # watch mode
npm run start       # run once
npm run build       # compile to dist/
npm run start:prod  # run compiled build
npm run test        # unit tests
npm run test:e2e    # e2e tests
npm run db:up       # start PostgreSQL (Docker)
npm run db:down     # stop PostgreSQL
npm run db:prepare  # bootstrap schema if empty, then apply SQL migrations
npm run migrate:indexes # apply idempotent SQL migrations only
npm run env:check   # validate keys/values against this project
```

## Attendance QR deployment

Apply `migrations/002-attendance-qr.sql` before deploying the updated API when
schema synchronization is disabled. The existing `npm run migrate:indexes`
runner applies all SQL migrations using the configured database connection.
Deploy the API and frontend together. The previous permanent class links
prompt students to scan the current code.

The teacher opens **Attendance → Class QR** for a class and subject.
The server stores a token digest for each issuer, class and subject. Opening or
refreshing a code replaces that row. Multiple students can use the current
code until the server's 60-second deadline. Closing the popup stops rotation.
The last code remains usable until its deadline. Student check-in uses the
school's current date and attendance window. Staff scanning student cards use
the separate authenticated endpoint.
