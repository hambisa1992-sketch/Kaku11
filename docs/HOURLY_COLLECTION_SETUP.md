# Hourly source collection setup

KAKU already contains a protected endpoint at `POST /api/cron/collect`. This workflow calls it once per hour and asks the server to collect only sources whose `nextRunAt` is due. It does not force every source to run every hour.

## Required GitHub Actions secrets

Open the repository on GitHub:

1. Go to **Settings → Secrets and variables → Actions**.
2. Add repository secret `KAKU_CRON_URL` with the HTTPS base URL of the deployed KAKU service (no trailing path is required).
3. Add repository secret `KAKU_CRON_SECRET` with exactly the same strong random value configured as the server environment variable `KAKU_CRON_SECRET`.
4. Do not put either secret in source code, workflow YAML, commits, screenshots or chat messages.

## Run and verify

- The schedule is at minute 17 of every UTC hour (also minute 17 Ethiopia time).
- GitHub Actions scheduled workflows can be delayed and are not a precision scheduler.
- Use **Actions → KAKU hourly source collection → Run workflow** for a manual smoke test after configuring both secrets.
- The run summary reports HTTP status, due jobs executed, completed and failed.
- A successful workflow run means the endpoint responded and reported no failed jobs. It does not prove that every publisher had new content.
- Check the KAKU ingestion job history and each source's last successful collection / next run time after the first manual run.

## Important operating limits

- The endpoint uses `KAKU_CRON_SECRET`; missing server configuration returns 503 and an invalid secret returns 401.
- The endpoint runs only sources whose due time has arrived. Seed source frequencies include 30, 60, 120, 360 and 1440 minutes. News publishers do not necessarily publish new material every hour.
- Keep collection frequency respectful of publisher limits, robots/access rules and terms. Sources that block automated access must remain disabled or require permission; do not attempt to bypass access controls.
- GitHub Actions is a fallback scheduler. For strict production SLAs, use a managed scheduler with retry, alerting and delivery monitoring.
- The workflow does not change server configuration or create the GitHub secrets automatically. A repository administrator must configure the secrets.
