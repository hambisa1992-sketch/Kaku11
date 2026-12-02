# Running the tourism database migration with GitHub Actions

KAKU's tourism destination-intake migration is additive and idempotent. This workflow is
manual-only (`workflow_dispatch`): it does not run on deploy, application startup, or every
push. It executes only `bun run db:migrate:tourism`; it does not run
`drizzle-kit push`, alter existing application tables, or drop data.

## 1. Add repository secrets

In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
Add the following values from the database provider's connection settings:

| Secret | Required | Meaning |
| --- | --- | --- |
| `SQL_HOST` | Yes | Database host name |
| `SQL_PORT` | No | Database port; defaults to 5432 |
| `SQL_USER` | One of these | Standard database username (or use `SQL_ADMIN_USER`) |
| `SQL_PASSWORD` | One of these | Standard database password (or use `SQL_ADMIN_PASSWORD`) |
| `SQL_DB_NAME` | Yes | Database name |
| `SQL_SSL` | No | Use `true` for TLS (default); use `false` only if the provider requires no TLS |
| `SQL_ADMIN_USER` | One of these | Migration-specific username; takes precedence over `SQL_USER` |
| `SQL_ADMIN_PASSWORD` | One of these | Migration-specific password; takes precedence over `SQL_PASSWORD` |

Do not put database credentials in source files, workflow YAML, issues, or chat messages.

## 2. Run the workflow

1. Open the repository's **Actions** tab.
2. Select **Run tourism database migration**.
3. Choose **Run workflow** on the `main` branch.
4. Open the run and confirm the final step reports either that the migration was applied
   or that it had already been applied.

The migration records its ID in `kaku_schema_migrations`, so rerunning it is safe and reports
that it is already applied.

## 3. If the connection fails

A GitHub-hosted runner must be allowed to reach the database host and port. Some database
providers restrict inbound connections by IP address or private network. If the run fails
with a network timeout, connection refusal, or DNS error, check the database provider's
network-access / IP-allowlist settings. Do not make the database publicly accessible without
provider-supported safeguards. Use the provider's own SQL console or another approved
network path if GitHub-hosted runners are not permitted.

This workflow does not prove the production API can read the new table. After a successful
migration, verify the tourism intake API and admin review queue separately.

The migration creates the destination-intake table and its review indexes, plus the migration ledger entry. It does not seed destination profiles, approve submissions, or publish tourism content.
