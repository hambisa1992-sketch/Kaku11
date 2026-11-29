# KAKU deployment guide

## Free public frontend preview (Cloudflare Pages)

This repository uses Vite. Create a Cloudflare Pages project and connect the GitHub repository `hambisa1992-sketch/Kaku11`.

Build settings:
- Framework preset: Vite
- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/`

No Google Cloud billing or Artifact Registry is needed for this static frontend build.

### Backend/API configuration

The frontend now supports the optional build-time variable `VITE_API_BASE_URL`.

- Leave it empty only when the API is served from the same origin as the website.
- If the Express API is hosted separately, set it to the backend origin, with no trailing slash. Example format: `https://your-api-host.example`.
- The backend must allow browser requests from the Cloudflare Pages domain (CORS), and all required API routes must be deployed.
- Do not put database passwords, cron secrets, Firebase Admin private keys, or Gemini server API keys in any `VITE_*` variable. Vite exposes these values to every website visitor.

### Authentication

Firebase Authentication's authorized domains must include the final Cloudflare Pages hostname before Google sign-in can work there. Keep Firebase Admin credentials only in the backend's secret configuration.

### Important limitations

A Pages deployment publishes the React/Vite frontend only. It does not run `server.ts`, PostgreSQL, scheduled collection, or Gemini server operations. Until a backend and database are hosted and configured, live API-backed features may show unavailable/empty states. Do not represent seeded/demo data as current verified news.

## Backend hosting is a separate decision

The Express backend currently depends on PostgreSQL, Firebase Admin, and a server-side Gemini API key. Select a backend/database provider only after checking its current free-tier limits, availability in the required region, and whether it supports persistent PostgreSQL and scheduled jobs. Do not create paid resources without explicit approval.
