import { sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { sha256 } from '../lib/security.ts';

let schemaReady: Promise<void> | null = null;
let cleanupTimer: ReturnType<typeof setInterval> | undefined;

async function ensureRateLimitTable(): Promise<void> {
  if (!schemaReady) {
    schemaReady = db.execute(sql`
      CREATE TABLE IF NOT EXISTS kaku_api_rate_limits (
        bucket_key text PRIMARY KEY,
        request_count integer NOT NULL,
        reset_at timestamptz NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW()
      )
    `).then(() => undefined).catch((error) => {
      schemaReady = null;
      throw error;
    });
  }

  await schemaReady;

  if (!cleanupTimer) {
    cleanupTimer = setInterval(() => {
      void db.execute(sql`
        DELETE FROM kaku_api_rate_limits
        WHERE reset_at < NOW() - INTERVAL '24 hours'
      `).catch((error) => {
        console.error('KAKU rate-limit cleanup failed:', error);
      });
    }, 60 * 60 * 1000);
    cleanupTimer.unref?.();
  }
}

/**
 * Enforces an atomic, shared fixed-window limit in PostgreSQL.
 * The hashed bucket key avoids storing raw client IP addresses in this table.
 */
export interface RateLimitOptions {
  /** Stable logical endpoint scope; use this for parameterized routes. */
  scope?: string;
  /** Use authenticated account identity instead of the request IP. */
  identity?: 'ip' | 'user';
}

export function rateLimit(maxRequests: number, windowMs: number, options: RateLimitOptions = {}) {
  return (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const authRequest = req as import('express').Request & { dbUser?: { uid: string } };
    const identity = options.identity === 'user'
      ? `user:${authRequest.dbUser?.uid || `anonymous:${clientIp}`}`
      : `ip:${clientIp}`;
    const routeKey = options.scope || `${req.method}:${req.baseUrl}${req.path}`;
    const bucketKey = sha256(`${identity}:${routeKey}`);

    void (async () => {
      await ensureRateLimitTable();

      const result = await db.execute(sql`
        INSERT INTO kaku_api_rate_limits (bucket_key, request_count, reset_at, updated_at)
        VALUES (
          ${bucketKey},
          1,
          NOW() + (${windowMs}::double precision * INTERVAL '1 millisecond'),
          NOW()
        )
        ON CONFLICT (bucket_key) DO UPDATE SET
          request_count = CASE
            WHEN kaku_api_rate_limits.reset_at <= NOW() THEN 1
            ELSE kaku_api_rate_limits.request_count + 1
          END,
          reset_at = CASE
            WHEN kaku_api_rate_limits.reset_at <= NOW() THEN EXCLUDED.reset_at
            ELSE kaku_api_rate_limits.reset_at
          END,
          updated_at = NOW()
        RETURNING
          request_count,
          GREATEST(1, CEIL(EXTRACT(EPOCH FROM (reset_at - NOW()))))::int AS retry_after_seconds
      `);

      const row = result.rows[0] as
        | { request_count: number; retry_after_seconds: number }
        | undefined;

      if (!row) throw new Error('Rate-limit counter did not return a result.');

      if (Number(row.request_count) > maxRequests) {
        res.setHeader('Retry-After', String(Math.max(1, Number(row.retry_after_seconds) || 1)));
        res.status(429).json({
          error: 'Rate limit exceeded. Please wait before submitting another request.',
        });
        return;
      }

      next();
    })().catch((error) => {
      console.error('KAKU shared rate-limit check failed:', error);
      if (!res.headersSent) {
        res.status(503).json({
          error: 'Request protection is temporarily unavailable. Please retry shortly.',
        });
      }
    });
  };
}
