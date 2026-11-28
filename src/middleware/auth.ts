import { Request, Response, NextFunction } from 'express';
import { DecodedIdToken } from 'firebase-admin/auth';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  tier: string;
  dailyQueryLimit: number;
  queriesUsedToday: number;
  lastQueryDate: string | null;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

const INITIAL_ADMIN_EMAIL = (process.env.KAKU_ADMIN_EMAIL || 'hambisa1992@gmail.com').trim().toLowerCase();

/**
 * Bootstrap administrator eligibility is based only on a verified, explicitly
 * configured owner email. Database emptiness must never grant privileges.
 */
export function isInitialAdminCandidate(decoded: Pick<DecodedIdToken, 'email' | 'email_verified'>): boolean {
  const email = (decoded.email || '').trim().toLowerCase();
  return Boolean(INITIAL_ADMIN_EMAIL) && decoded.email_verified === true && email === INITIAL_ADMIN_EMAIL;
}

export async function getOrCreateDbUser(decoded: DecodedIdToken): Promise<DbUser> {
  const email = (decoded.email || '').toLowerCase();
  const displayName = typeof decoded.name === 'string' ? decoded.name : null;

  try {
    const existing = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);
    if (existing.length > 0) {
      return existing[0];
    }

    // Never grant admin privileges merely because this is the first account.
    const shouldBeAdmin = isInitialAdminCandidate(decoded);
    const role = shouldBeAdmin ? 'admin' : 'public';
    const tier = shouldBeAdmin ? 'KAKU_ENTERPRISE' : 'KAKU_PUBLIC';
    const dailyQueryLimit = shouldBeAdmin ? 1000 : 25;

    const inserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || `${decoded.uid}@users.kaku.local`,
        displayName,
        role,
        tier,
        dailyQueryLimit,
        queriesUsedToday: 0,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || `${decoded.uid}@users.kaku.local`,
          displayName,
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user synchronization failed:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await adminAuth.verifyIdToken(token);
        req.user = decoded;
        req.dbUser = await getOrCreateDbUser(decoded);
      } catch {
        // Unauthenticated / expired token falls back to anonymous public access on optional routes
      }
    }
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await getOrCreateDbUser(decoded);
    next();
  } catch (error) {
    console.error('Firebase token verification error:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.dbUser.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
};
