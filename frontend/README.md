# LogLens frontend

The React/Vite frontend defaults to the **local demo provider**. Start it from
the repository root with:

```powershell
npm --prefix frontend run dev
```

No backend or MongoDB is needed in demo mode. Use either sample account:

| Role | Email | Password |
| --- | --- | --- |
| Tester | `tester@loglens.demo` | `Tester123!` |
| Developer | `developer@loglens.demo` | `Developer123!` |

**Demo-only warning:** accounts, sessions, report data, and role selection are
stored in browser `localStorage` and can be inspected or changed by the user.
The SHA-256 password digest is not secure password storage. Frontend role
checks do not provide authorization. Do not use real credentials or sensitive
data; the sample credentials are public.

To select the existing Express API provider, set `VITE_DATA_PROVIDER=backend`
in `frontend/.env.local` and restart Vite. Backend mode requires the setup in
the repository-root [README](../README.md). Only `demo` and `backend` are
supported provider values; other non-empty values fail at startup.
