# Deploying ClassPulse

ClassPulse runs as two pieces:

| Piece | Host | What runs |
| --- | --- | --- |
| API + database | Render | FastAPI in Docker (`backend/`) + Render PostgreSQL |
| Frontend | Netlify | Static Vite build of `dist/` |

The browser talks to the Render API directly, so sessions use a
`SameSite=None; Secure` cookie and the API allows the Netlify origin through CORS.
Both are already handled in code and configuration; the steps below are what you
do in the two dashboards.

---

## 1. Backend + database on Render

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint**, pick the repo, and apply `render.yaml`.
   That creates:
   - `classpulse-db` — PostgreSQL 16 (free plan; Render's free databases expire,
     so move to a paid plan before a real pilot).
   - `classpulse-api` — Docker web service built from `backend/Dockerfile`,
     health-checked at `/api/health`.
3. When Render prompts for the `sync: false` variables, set:
   - `JWT_SECRET` — a fresh 64-character secret. Generate one with
     `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
   - `CORS_ORIGINS` — your Netlify origin, e.g. `https://classpulse.netlify.app`
     (no trailing slash; comma-separate extra origins).
   - `OPENAI_API_KEY` / `DEEPGRAM_API_KEY` — optional; leave empty for the
     keyless browser-dictation + rules-based assessment path.
4. Deploy. The container runs `alembic upgrade head` and then uvicorn on Render's
   `$PORT`, so the schema is created on first boot.
5. Check `https://<your-service>.onrender.com/api/health` returns
   `{"status":"ok"}`.

`DATABASE_URL` is injected by Render in `postgres://…` form. The app rewrites it
to `postgresql+psycopg://` (SQLAlchemy 2.x + psycopg 3), so do not edit it by hand.
If you connect from outside Render, append `?sslmode=require`.

### Notes

- The service is single-instance, which keeps the in-memory rate limits and the
  startup migration simple. If you scale out, add a shared limiter and move
  migrations to a pre-deploy step.
- Free web services sleep after inactivity; the first request afterwards is slow.
- `COOKIE_SAMESITE=none` is set in the blueprint. Keep it: the frontend and API are
  different sites, and same-site (`lax`/`strict`) cookies would never be sent.
  SameSite=None requires HTTPS, which Render and Netlify both provide.

## 2. Frontend on Netlify

1. In Netlify, **Add new site → Import an existing project**, pick the repo.
2. Build settings come from `netlify.toml`:
   - build command `npm run build`
   - publish directory `dist`
   - Node 22
3. Set the API URL to the Render service:

   ```toml
   [build.environment]
     VITE_API_URL = "https://classpulse-api.onrender.com/api"
   ```

   `netlify.toml` already contains this line — change the host if your Render
   service has a different name. You can also delete it and set `VITE_API_URL`
   under **Site settings → Build & deploy → Environment** instead; the env var
   wins either way.
4. Deploy, then open the site, create a teacher account, and confirm the network
   tab shows requests to `https://<service>.onrender.com/api/...` returning 2xx.
5. Add the deployed Netlify URL to Render's `CORS_ORIGINS` (and redeploy the API
   if you changed it) so credentialed requests are accepted.

`netlify.toml` also rewrites every non-API path to `index.html` for the React
router.

### Optional: avoid cross-site cookies with a Netlify proxy

If you would rather keep cookies first-party (for third-party-cookie
restrictions or a custom domain), proxy the API through Netlify instead of
calling Render directly:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://classpulse-api.onrender.com/api/:splat"
  status = 200
  force = true
```

Then remove `VITE_API_URL` (the frontend falls back to `/api`) and set
`COOKIE_SAMESITE=strict` on Render. Keep the SPA rewrite after the `/api` rule.

## 3. Checklist after the first deploy

- [ ] `/api/health` on Render returns ok.
- [ ] Sign-up and sign-in work from the Netlify URL; the browser stores
      `classpulse_teacher_session` (HttpOnly) and `classpulse_teacher_csrf`.
- [ ] Creating a class, publishing a checkpoint, and joining as a student work
      in a private window.
- [ ] Teacher dashboard refresh (5 s polling) shows the student answer.
- [ ] CSV/PDF export downloads on the Netlify origin.
- [ ] Data survives a Render redeploy (it lives in PostgreSQL, not the container).

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| CORS error in the browser console | `CORS_ORIGINS` does not exactly match the Netlify origin (scheme + host, no trailing slash). |
| 401 after signing in | Cookies blocked: `COOKIE_SAMESITE` must be `none` on Render, and the site must be HTTPS. |
| API calls return HTML | `VITE_API_URL` is missing, so requests hit Netlify's SPA rewrite. Set it and redeploy. |
| `ModuleNotFoundError: psycopg2` | `DATABASE_URL` was edited to a plain `postgres://`; let the app rewrite it, or use `postgresql+psycopg://`. |
| `JWT_SECRET must be a unique value…` | Production requires a secret of at least 32 characters. |
| Migrations fail on boot | Check Render logs for the Alembic error; the database must be in the same region and reachable internally. |
