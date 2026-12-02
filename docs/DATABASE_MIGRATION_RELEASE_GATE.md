# KAKU Database Migration Release Gate

## Why this gate exists

Production startup must never change the database schema implicitly. The application previously ran `drizzle-kit push` from the `prestart` lifecycle hook. That could apply schema changes during a routine Render restart without a reviewed migration artifact.

The automatic `prestart` schema push has been removed. The repository now exposes explicit `db:generate`, `db:check`, and `db:migrate` scripts.

## Required release sequence

1. Confirm the exact target database and take a provider-managed backup/snapshot.
2. Generate a migration from the reviewed schema change using `bun run db:generate`.
3. Inspect the generated SQL manually. Reject destructive drops, narrowing casts, implicit data fabrication, and non-null additions that have no safe legacy-row strategy.
4. For each new provenance field, preserve historical uncertainty. Backfill only from traceable existing evidence; otherwise leave it NULL or use an explicit unknown/unreviewed state where the schema requires a value.
5. Add preflight queries for row counts, null distributions, duplicate keys, invalid dates/URLs and status values. Save results with the release record.
6. Test the migration against a disposable copy of the production schema and representative legacy rows. Verify both migration success and application reads/writes.
7. Review rollback strategy. Prefer forward corrective migrations for data changes; do not assume a schema rollback can restore deleted or transformed values.
8. Apply the reviewed migration as a deliberate deployment step using `bun run db:migrate`.
9. Deploy the application only after the migration succeeds. Confirm health, empty-data behaviour, collection, review, history and retrieval paths.
10. Keep the backup and migration logs until post-deployment verification is complete.

## Current status

- Automatic schema push at application startup: removed.
- Explicit Drizzle migration commands: available.
- Existing migration journal and generated SQL for this branch: not present in the repository at the time of this review.
- Because no baseline journal exists, `db:generate` may create a full initial schema migration rather than a safe incremental change. Do not apply that output to production until a schema-only snapshot of the actual production database has been captured and reconciled against the repository schema.
- Production schema compatibility: not verified; no production database was accessed.
- Production rows: not inspected or changed.
- Release status: BLOCKED until a migration is generated, reviewed, tested against a safe database copy, and deliberately applied.

## Non-negotiable data handling

- Never manufacture provenance for legacy records.
- Never set a missing publisher, source URL, publication date, reporting period, geographic scope, or verification method from a guess.
- Do not delete legacy records to make a migration pass.
- Quarantine records with incomplete evidence from public factual retrieval while preserving them for editorial review.
- Record migration version, backup reference, operator, execution time, validation results and any exceptions.
