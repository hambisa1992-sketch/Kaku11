import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.SQL_HOST,
  port: Number(process.env.SQL_PORT || 5432),
  user: process.env.SQL_ADMIN_USER || process.env.SQL_USER,
  password: process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD,
  database: process.env.SQL_DB_NAME,
  ssl: process.env.SQL_SSL === 'false' ? false : { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000,
});

const migrationId = '20261202_production_evidence_schema_alignment';
const sql = readFileSync(new URL('../drizzle/20261202_production_evidence_schema_alignment.sql', import.meta.url), 'utf8');
const client = await pool.connect();

try {
  await client.query('CREATE TABLE IF NOT EXISTS kaku_schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const existing = await client.query('SELECT id FROM kaku_schema_migrations WHERE id = $1', [migrationId]);

  if (existing.rowCount) {
    process.stdout.write('Production evidence schema alignment migration already applied.\\n');
  } else {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO kaku_schema_migrations (id) VALUES ($1)', [migrationId]);
    await client.query('COMMIT');
    process.stdout.write('Production evidence schema alignment migration applied.\\n');
  }
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
