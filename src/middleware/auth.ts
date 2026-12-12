import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { DEMO_ACCOUNTS, ensureSeeded } from '../db/seed.ts';

export interface AuthenticatedDbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: 'ophthalmologist' | 'researcher' | 'administrator';
  specialty: string;
  institution: string;
  isDemo: boolean;
}

export interface AuthRequest extends Request {
  dbUser?: AuthenticatedDbUser;
}

const DEMO_SECRET =
  process.env['DEMO_SESSION_SECRET'] ||
  crypto
    .createHash('sha256')
    .update(process.env['SQL_PASSWORD'] || 'oculytics-demo-ephemeral-key')
    .digest('hex');

export function signDemoToken(payload: {
  uid: string;
  role: string;
  exp: number;
}): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', DEMO_SECRET)
    .update(encoded)
    .digest('base64url');
  return `demo.${encoded}.${sig}`;
}

function verifyDemoToken(
  token: string,
): { uid: string; role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'demo') return null;
  const [, encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', DEMO_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as { uid: string; role: string; exp: number };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function syncOrFetchDbUser(params: {
  uid: string;
  email: string;
  displayName: string;
  isDemo?: boolean;
  defaultRole?: 'ophthalmologist' | 'researcher' | 'administrator';
}): Promise<AuthenticatedDbUser> {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.uid, params.uid))
    .limit(1);

  if (existing[0]) {
    return {
      id: existing[0].id,
      uid: existing[0].uid,
      email: existing[0].email,
      displayName: existing[0].displayName,
      role: existing[0].role as AuthenticatedDbUser['role'],
      specialty: existing[0].specialty,
      institution: existing[0].institution,
      isDemo: existing[0].isDemo,
    };
  }

  const demoMatch = DEMO_ACCOUNTS.find((a) => a.uid === params.uid);
  const inserted = await db
    .insert(users)
    .values({
      uid: params.uid,
      email: params.email,
      displayName: params.displayName,
      role: demoMatch?.role || params.defaultRole || 'ophthalmologist',
      specialty: demoMatch?.specialty || 'Clinical Ophthalmology',
      institution: demoMatch?.institution || 'OCULYTICS Partner Clinic',
      isDemo: Boolean(params.isDemo || demoMatch),
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: params.email,
        displayName: params.displayName,
      },
    })
    .returning();

  const u = inserted[0];
  return {
    id: u.id,
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    role: u.role as AuthenticatedDbUser['role'],
    specialty: u.specialty,
    institution: u.institution,
    isDemo: u.isDemo,
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing bearer token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty bearer token' });
    return;
  }

  try {
    await ensureSeeded();

    if (token.startsWith('demo.')) {
      const demoClaims = verifyDemoToken(token);
      if (!demoClaims) {
        res.status(401).json({ error: 'Unauthorized: Invalid or expired demo token' });
        return;
      }
      const account = DEMO_ACCOUNTS.find((a) => a.uid === demoClaims.uid);
      if (!account) {
        res.status(401).json({ error: 'Unauthorized: Unknown demo account' });
        return;
      }
      req.dbUser = await syncOrFetchDbUser({
        uid: account.uid,
        email: account.email,
        displayName: account.displayName,
        isDemo: true,
        defaultRole: account.role as AuthenticatedDbUser['role'],
      });
      next();
      return;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    req.dbUser = await syncOrFetchDbUser({
      uid: decoded.uid,
      email: decoded.email || `${decoded.uid}@oculytics.local`,
      displayName: decoded.name || decoded.email || 'OCULYTICS Clinician',
      isDemo: false,
    });
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Token verification failed' });
  }
};

export const requireRole =
  (roles: Array<'ophthalmologist' | 'researcher' | 'administrator'>) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.dbUser) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (!roles.includes(req.dbUser.role)) {
      res.status(403).json({
        error: `Forbidden: Requires role ${roles.join(' or ')}`,
      });
      return;
    }
    next();
  };
