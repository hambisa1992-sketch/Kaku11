import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { Pool } from 'pg';

const ssl = process.env.SQL_SSL === 'false' ? false : { rejectUnauthorized: false };
const pool = new Pool(process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl, connectionTimeoutMillis: 15000 }
  : {
      host: process.env.SQL_HOST,
      port: Number(process.env.SQL_PORT || 5432),
      user: process.env.SQL_ADMIN_USER || process.env.SQL_USER,
      password: process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME || 'neondb',
      ssl,
      connectionTimeoutMillis: 15000,
    });

const migrationId = '20261203_economic_indicator_history';
const migrationSql = readFileSync(
  new URL('../drizzle/20261203_economic_indicator_history.sql', import.meta.url),
  'utf8',
);
const client = await pool.connect();

try {
  await client.query(
    'CREATE TABLE IF NOT EXISTS public.kaku_schema_migrations (id text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  const existing = await client.query(
    'SELECT id FROM public.kaku_schema_migrations WHERE id = $1',
    [migrationId],
  );

  if (existing.rowCount) {
    process.stdout.write('Economic indicator history migration already applied.\\n');
  } else {
    await client.query('BEGIN');
    await client.query(migrationSql);
    await client.query(
      'INSERT INTO public.kaku_schema_migrations (id) VALUES ($1)',
      [migrationId],
    );
    await client.query('COMMIT');
    process.stdout.write('Economic indicator history migration applied.\\n');
  }
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw error;
} finally {
  client.release();
  await pool.end();
}
