import 'dotenv/config';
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

const migrationId = '20261212_source_reliability_nullable';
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
    process.stdout.write('Source reliability nullability migration already applied.\\n');
  } else {
    await client.query('BEGIN');
    await client.query(
      'ALTER TABLE IF EXISTS public.knowledge_records ALTER COLUMN source_reliability_score DROP NOT NULL',
    );
    await client.query(
      'INSERT INTO public.kaku_schema_migrations (id) VALUES ($1)',
      [migrationId],
    );
    await client.query('COMMIT');
    process.stdout.write('Source reliability nullability migration applied.\\n');
  }

  const result = await client.query(
    "SELECT is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'knowledge_records' AND column_name = 'source_reliability_score'",
  );
  if (result.rows[0]?.is_nullable !== 'YES') {
    throw new Error('source_reliability_score is still NOT NULL after migration.');
  }
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw error;
} finally {
  client.release();
  await pool.end();
}
