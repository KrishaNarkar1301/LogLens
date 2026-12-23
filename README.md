# LogLens

LogLens is a multi-user demo for manually tracking application errors and
collaborating on debugging. It uses Express, MongoDB/Mongoose, and React with
Vite. It does not collect errors automatically through an SDK.

## Frontend-only demo

The frontend runs in **demo mode by default** and does not need the backend or
MongoDB. Start only Vite from the repository root:

```powershell
npm --prefix frontend run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). Log in with either
sample account:

| Role | Email | Password |
| --- | --- | --- |
| Tester | `tester@loglens.demo` | `Tester123!` |
| Developer | `developer@loglens.demo` | `Developer123!` |

You can also sign up with a name, email, password, password confirmation, and
role. New accounts, the current session, seeded error reports, and report
changes are kept in this browser's `localStorage`; refresh preserves them.
Clearing this browser's LogLens site data resets the demo. Demo reports include
examples for the dashboard, filtering, debugging notes, reproduction steps,
status updates, and similarity suggestions.

**This is demo-only authentication, not production security.** Browser storage
and frontend code are visible and editable by the user; role checks in demo
mode are only UI behavior. Signup stores a SHA-256 password digest in
`localStorage`, which is not a suitable password-storage system. Do not enter
real credentials or sensitive error data. The built-in sample passwords are
public demonstration credentials.

To use the existing backend API instead, create `frontend/.env.local` with:

```text
VITE_DATA_PROVIDER=backend
```

Restart Vite after changing the provider. Backend mode requires the MongoDB and
Express setup below; it uses the existing cookie-authenticated APIs. The
`VITE_DATA_PROVIDER` setting is a provider selector, not a secret.

## Local setup

Requirements for backend mode: Node.js and a running MongoDB instance.

Install dependencies from the repository root:

```powershell
npm --prefix backend install
npm --prefix frontend install
```

Copy the example configuration and edit `backend/.env`:

```powershell
Copy-Item backend\.env.example backend\.env
```

Set `MONGODB_URI` to your MongoDB connection string. For a local MongoDB server,
the example points to `mongodb://127.0.0.1:27017/loglens`. For Atlas, use the
connection string provided by your cluster and ensure its database user and
network access are configured.

Set `JWT_SECRET` to a private, random value of at least 32 bytes. You can
generate one with Node:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the generated value into `backend/.env`; never commit it, put it in
frontend configuration, or share it publicly. `.env` files are ignored by Git.

Start the backend and frontend in separate terminals:

```powershell
npm --prefix backend run dev
```

```powershell
npm --prefix frontend run dev
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). The
development server proxies `/api` requests to `http://localhost:5000`. The
backend defaults to port `5000`; `FRONTEND_URL` defaults to
`http://localhost:5173`.

### Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Private random key, minimum 32 bytes, used to sign sessions |
| `PORT` | No | `5000` | Express listening port |
| `FRONTEND_URL` | No | `http://localhost:5173` | Exact browser origin allowed by CORS and state-changing request checks |
| `NODE_ENV` | No | — | Set to `production` to mark the session cookie Secure |

The API health check is `GET /api/health`. It reports when MongoDB is
disconnected.

## Backend accounts, roles, and session security

With `VITE_DATA_PROVIDER=backend`, use the public landing page to choose **Get
started**, create an account with name, email, password, and role, or choose
**Log in** if you already have an account. Signup logs you in immediately.
Sessions persist in a seven-day, HttpOnly JWT cookie; the browser JavaScript
cannot read the token. Choose **Log out** to clear the cookie. Passwords are
bcrypt-hashed, and API responses never include password hashes.

This MVP uses **one shared workspace**: all signed-in users can view the same
reports. Public signup currently allows anyone to choose either role, including
Developer. This is for demonstration with non-sensitive sample data only; it is
not a production authorization policy. In production, default public signup to
Tester and grant Developer access only through administrator approval,
organization invitations, or another verified provisioning process. For real
multi-customer SaaS use, add tenant/workspace membership and scope every
report, relation, dashboard, and lookup to the authenticated tenant.

| Capability | Tester | Developer |
| --- | --- | --- |
| View dashboard and reports | Yes | Yes |
| Create reports | Yes | No |
| Add/update reproduction steps | Yes | No |
| Update report status | No | Yes |
| Add debugging notes | No | Yes |
| View or confirm similar/related reports | No | Yes |

The backend enforces these permissions; hiding a button in the UI is not the
security boundary. Both roles can view report details and existing report
status.

The cookie is HttpOnly, SameSite=Lax, host-only, and Secure when
`NODE_ENV=production`. The backend accepts state-changing requests only from
the configured `FRONTEND_URL`. Deploy the frontend and API on a same-site HTTPS
origin. The stateless session lasts up to seven days; clearing a browser cookie
does not revoke a copied token before expiry, so this is not a complete
production session-revocation system.

## Features

- Manually report a title, description, application/module, severity, optional
  stack trace, occurrence time, and reproduction steps.
- View total, open, in-progress, resolved, and critical report counts.
- Search titles/descriptions; filter by application, severity, and status;
  browse paginated results.
- Open details, track report status, and add timestamped debugging notes
  (developer role).
- Review possible matches based on normalized title/description words and
  Jaccard similarity, then explicitly confirm related pairs (developer role).
- Confirmed pairs remain separate reports; nothing is automatically merged.

Similarity is lexical, not semantic: differently worded reports may not be
suggested, and generic shared wording can cause noisy matches. Results use a
0.25 threshold and a maximum candidate set of 500 reports sharing tokens.

## REST API

All routes return JSON. Errors use `{ "error": { "code": "...", "message":
"..." } }`. Auth endpoints are public except `/me`; every `/api/errors` route
requires a valid session cookie.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API and MongoDB readiness |
| `POST` | `/api/auth/signup` | Public, rate-limited | Create account and start a session |
| `POST` | `/api/auth/login` | Public, rate-limited | Log in and start a session |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Signed in | Return current safe user details |
| `GET` | `/api/errors/dashboard/summary` | Tester, Developer | Dashboard counts |
| `GET` | `/api/errors` | Tester, Developer | Search/filter/paginate (`q`, `application`, `severity`, `status`, `page`, `limit`, `sortBy`, `order`) |
| `POST` | `/api/errors` | Tester | Create a report |
| `GET` | `/api/errors/:id` | Tester, Developer | Report details and notes; only developers receive related-report data |
| `PATCH` | `/api/errors/:id/reproduction` | Tester | Set reproduction steps |
| `PATCH` | `/api/errors/:id/status` | Developer | Set `open`, `in_progress`, or `resolved` |
| `POST` | `/api/errors/:id/notes` | Developer | Add a timestamped debugging note |
| `GET` | `/api/errors/:id/similar` | Developer | Get ranked lexical suggestions |
| `POST` | `/api/errors/:id/related/:relatedId/confirm` | Developer | Confirm related reports without merging |

## Data models

`User` stores name, normalized unique email, bcrypt password hash, role, and
timestamps. `ErrorReport` stores report fields, status, reproduction steps,
occurrence and creation/update timestamps, notes, and derived normalized
tokens. `ErrorRelation` records a canonical pair of distinct report IDs and
confirmation time; the relationship is informational only.

## Tests and checks

Run from the repository root:

```powershell
npm --prefix backend test
npm --prefix frontend run test -- --run
npm --prefix frontend run lint
npm --prefix frontend run build
```

Backend API/auth tests stub Mongoose at the persistence boundary; they do not
replace a manual check against a real MongoDB server.

## Manual smoke tests

### Demo mode (frontend only)

1. Start Vite without starting MongoDB or Express. Sign in as each sample role;
   verify the dashboard and error list load.
2. As Tester, create a report with reproduction steps, open it, and edit those
   steps. Refresh and verify the report remains.
3. As Developer, update a report's status, add a debugging note, review
   similarity suggestions, and confirm a related report. Confirm reports are
   still separate after confirmation.
4. Sign up with mismatched passwords and verify the error; then use matching
   passwords to create an account. Refresh to verify the session persists,
   log out, and verify a protected route redirects to login.

### Backend mode

With MongoDB and both development servers running, verify cookie authentication
and API-enforced role permissions:

1. Sign up as Tester, refresh the page, and confirm the session stays active.
   Log out and verify a protected `/dashboard` or `/errors` URL sends you to
   login.
2. As Tester, create a report and edit reproduction steps. Try status, notes,
   and similarity actions; the backend should deny developer-only operations.
3. Sign up as Developer in a separate browser profile. Confirm you can update
   status, add a note, and view/confirm suggestions, but cannot create reports
   or edit reproduction steps.
