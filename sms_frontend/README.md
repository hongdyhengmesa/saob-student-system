# EduCore Frontend (Vue 3 + Vite + Tailwind)

Single-page dashboard for the EduCore student management system. It talks to
the NestJS API in `../sms_backend`.

## Requirements

- Node.js 20+
- A running backend (see `../sms_backend/README.md`)

## Setup

```bash
npm install
cp .env.example .env
# VITE_API_URL should point at the API, e.g. http://localhost:3000
npm run dev
```

The dev server prints the local URL (usually `http://localhost:5173`). Log in
with the seeded admin account:

```
email:    admin@gmail.com
password: password123
```

## Maintenance screen

When the backend is being updated, users see a full-screen maintenance notice
instead of a broken app. This applies to every page, including the public
landing page and QR check-in.

- The frontend checks `GET /maintenance` on startup.
- Any API response with `503` and `code: MAINTENANCE_MODE` also switches the UI
  to the maintenance screen, even if the user was already signed in.
- If the API cannot be reached at all, the app fails closed and shows the same
  notice.
- While the notice is shown, the status is polled every 15 seconds; when the
  backend comes back with maintenance off, the page reloads automatically.
- **Admins are the exception:** they keep the normal app with an amber banner
  linking to Settings, so they can switch maintenance off from the
  **Maintenance mode** card. A signed-out admin can use the *Sign in to manage
  maintenance* link on the notice to reach the login page.

The normal way to turn maintenance on/off is that **Settings → Maintenance
mode** card — it is stored in the database and needs no backend restart. The
`MAINTENANCE_MODE` environment variable remains as an emergency override; see
`../sms_backend/README.md`.

Unknown URLs show a friendly 404 page (`src/views/NotFoundView.vue`) instead of
redirecting to the landing page.

## Notifications

Every signed-in role has a notification bell and a full inbox at
`/notifications`. The bell merges the announcement feed with event
notifications from `GET /notifications` (student enrolments, monthly scores and
Help Hub activity); the inbox lists events with All/Unread filters, mark-as-read
and paging. Read state is stored server-side — the bell no longer keeps its own
`read_notification_keys` preference list. See `../docs/notifications-api.md`.

## Roles

The admin account can open **Users** in the sidebar to create accounts and
assign one of four roles:

| Role          | Access                                                    |
| ------------- | --------------------------------------------------------- |
| Administrator | Everything, including users, settings and announcements    |
| Head Teacher  | Create/update/delete students, teachers, classes, subjects, scores and attendance |
| Teacher       | View academic data                                        |
| Staff         | View academic data                                        |

Non-admin users can still edit their own display name and password from
**Settings**. The API enforces the same permissions; the UI only hides actions
that would be rejected.

## Environment

| Variable       | Default                 | Purpose              |
| -------------- | ----------------------- | -------------------- |
| `VITE_API_URL` | `http://localhost:3000` | Base URL of the API  |

To target a deployed API instead, set `VITE_API_URL` to that origin (for
example `https://sms-backend-k8gc.onrender.com`). The deployed backend must be
running the current code, including the `/auth` endpoints, or login will fail.

## Deploying to Netlify

The root `netlify.toml` already configures this folder:

- Base directory: `sms_frontend`
- Build command: `npm run build`
- Publish directory: `dist`
- Node version: `22`
- SPA rewrite: all unknown routes serve `/index.html`

When importing the GitHub repo into Netlify, add the build-time environment
variable:

```env
VITE_API_URL=https://educore-api.onrender.com
```

Replace the value with the real Render web service URL. `VITE_*` variables are
baked into the bundle at build time, so redeploy the frontend after changing it.

After the Netlify site is live, update the backend's `CORS_ORIGIN` Render
environment variable to the Netlify origin and redeploy the API. The backend
does not need `FRONTEND_URL`: password-reset emails contain a 6-digit code, not
a link.

## How it fits together

- `src/services/api.js` is the single axios instance. It adds the JWT from
  local storage to every request and redirects to `/login` when the API
  returns `401`.
- `src/utils/auth.js` owns token/user storage and token expiry checks.
- `src/router/index.js` guards every private route: users without a valid,
  unexpired token are sent to the login page with a `redirect` query param.
- Views use the shared services instead of calling `axios` directly, so
  authentication, base URL and error messages are handled consistently.

## Scripts

```bash
npm run dev      # start the dev server
npm run build    # production build into dist/
npm run preview  # preview the production build
```
# saob-system

## Attendance QR on student phones

Use a school HTTPS address that both the teacher and students can reach.
By default, Class QR uses the frontend origin in the teacher's address bar.
If teachers use a separate internal address, set `VITE_CHECK_IN_ORIGIN` to
the public frontend origin and rebuild. Both frontends must use the same API.
Set `VITE_API_URL` to a reachable API and include the frontend origins in
the backend's `CORS_ORIGIN`. The web server must serve the app on direct
requests to `/c/<class>/<subject>`. Netlify already has this rewrite.

For local testing, use a trusted network and the computer's LAN address.
Run Vite with `npm run dev -- --host <LAN-IP>`, allow that frontend origin
in the API, and use the computer's reachable API URL in `VITE_API_URL`.
Open the LAN URL on the teacher's computer. A localhost link points to the
student's own device. Use the phone's camera app to open the link. The
in-browser scanner requires HTTPS on phones.

Students submit their student code before the countdown ends. An expired
code or a manual refresh requires another scan. Printed and downloaded class
codes expire on the same schedule. Student ID cards remain reusable.

### Temporary cross-network check-in

For a short classroom test, start the local API and the Vite dev server. With
`cloudflared` available on PATH, run `npm run qr:public` in a separate frontend
terminal and leave it running. Wait for the public URL, then open **Class QR**
or refresh the current code. A configured `VITE_CHECK_IN_ORIGIN` takes priority.
The temporary URL changes on restart.

The gateway serves a separate check-in build and only forwards attendance
policy, token verification and student submission. Students can scan the
teacher's QR with a phone camera, open the temporary URL on a computer and
scan with its webcam, or use the teacher's **Copy link** during the 60-second
window. Check-in traffic goes through Cloudflare. The computer hosting the
API and gateway must stay online and awake.

Stop the gateway with Ctrl+C after class. The dev app ignores the temporary
origin if the gateway stops updating its local session file. Never point a
public tunnel directly at the Vite server or the unrestricted school API.
