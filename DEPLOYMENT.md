# KAKU deployment guide

## Cloudflare Pages frontend

Connect `hambisa1992-sketch/Kaku11` to Cloudflare Pages.

- Framework preset: Vite
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`

Set the Cloudflare Pages build variable `VITE_API_BASE_URL` to the deployed Render API origin (for example, `https://kaku-api.onrender.com`, without a trailing slash). Do not guess the final hostname; copy the URL shown by Render.

## Render web service

Create a Node web service from this repository.

- Name: `kaku-api`
- Branch: `main` (or the approved deployment branch after merge)
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Health check path: `/api/health`

Production startup does not mutate the database schema. Apply reviewed migrations explicitly from the Render Shell after deployment and before enabling features that depend on new tables. For the tourism destination intake migration, run `npm run db:migrate:tourism`. The migration is additive and idempotent; it records its completion in `kaku_schema_migrations`. Back up the dedicated KAKU database before applying schema changes. Never point this service at any unrelated application database.

### Render environment variables

Set these in Render's Environment page; never commit secrets or put them in Cloudflare's `VITE_*` variables.

| Variable | Value |
| --- | --- |
| `CORS_ORIGINS` | `https://kaku-ethiopia.pages.dev` |
| `GEMINI_API_KEY` | Your Gemini API key |
| `SQL_HOST` | PostgreSQL host from your provider |
| `SQL_PORT` | Provider's PostgreSQL port (usually `5432`) |
| `SQL_DB_NAME` | Database name |
| `SQL_USER` | Database user with schema creation/alter permissions |
| `SQL_PASSWORD` | Database password |
| `SQL_SSL` | `true` for hosted PostgreSQL with TLS |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Complete Firebase Admin service-account JSON |
| `KAKU_CRON_SECRET` | Long random secret shared with GitHub Actions |
| `KAKU_ADMIN_EMAIL` | Optional initial administrator email |

The migration command accepts `SQL_ADMIN_USER` and `SQL_ADMIN_PASSWORD` when a separate database administrator is required. If omitted, it uses `SQL_USER` and `SQL_PASSWORD`; the configured user must be allowed to create the migration table and destination-intake table.

For Firebase Admin, create a service-account key in the Firebase project that matches `firebase-applet-config.json`. Paste the entire JSON into the Render secret field. Never send the private key in chat or commit it to GitHub.

## Hourly collection

The repository includes `.github/workflows/hourly-collection.yml`, scheduled at minute 17 of every hour. Add these GitHub repository Actions secrets:

- `KAKU_CRON_URL`: the exact Render service URL, without a trailing slash.
- `KAKU_CRON_SECRET`: the same value configured in Render.

The workflow triggers `POST /api/cron/collect`. A free Render instance may sleep when idle, so the first request after inactivity can be delayed while it wakes. GitHub Actions scheduling is separate from the web process scheduler and does not guarantee minute-exact execution.

## Tourism intake release gate

1. Merge the reviewed tourism integration PR only after TypeScript, security/unit tests, PostgreSQL integration tests, and visual review pass.
2. Confirm the Render API deployment is healthy.
3. In the Render Shell for the KAKU API service, run `npm run db:migrate:tourism` once. The command is safe to rerun and reports when the migration is already applied.
4. Confirm `/api/tourism/sources` returns registered database sources (or an empty list) and the public destination suggestion form can submit to the API.
5. Confirm the Admin Console Tourism Intake tab is accessible only to authorized editors/admins.

The frontend may render before the migration, but destination submissions and the Admin review queue will return an error until the migration has been applied. Do not fabricate or insert sample destination/source records to make the interface appear populated.

## Connect the frontend

After Render deploys successfully, copy its actual service URL into Cloudflare Pages as `VITE_API_BASE_URL`, then redeploy the Pages site. Keep Firebase Authentication's authorized domains configured to include `kaku-ethiopia.pages.dev`.

## Security and data integrity

- Use a new, dedicated PostgreSQL database for KAKU; do not reuse the OL-BRIGHT database or any other production database.
- Hosted PostgreSQL connections use TLS by default. Set `SQL_SSL=false` only for local development.
- Never expose database credentials, Firebase Admin keys, Gemini keys, or cron secrets in frontend variables.
- The static Pages deployment alone does not run the API, PostgreSQL, Gemini operations, or collection scheduler.
- Seeded baseline records are not proof of current events. Display source, publication time, collection time, and verification status for current intelligence.
- Select a persistent PostgreSQL provider only after checking its current free-tier limits, retention, backup, and inactivity policies. Do not create paid resources without explicit approval.
