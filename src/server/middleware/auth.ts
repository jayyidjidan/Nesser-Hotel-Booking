import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import { revokedTokens, users } from '../../db/schema.ts';
import { adminAuth } from '../../lib/firebase-admin.ts';
import { sendError } from '../utils/response.ts';

const RUNTIME_JWT_FALLBACK = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET.trim()
    : RUNTIME_JWT_FALLBACK;
}

export interface AuthenticatedUser {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  status: 'active' | 'inactive';
  tokenVersion: number;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
  authTokenJti?: string;
  authTokenExp?: number;
}

export interface JwtClaims {
  sub: string;
  email: string;
  role: 'customer' | 'admin';
  tv: number;
  jti: string;
  exp?: number;
}

export function signUserToken(user: {
  id: number;
  email: string;
  role: string;
  tokenVersion: number;
}): { token: string; jti: string; expiresIn: string } {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';
  const token = jwt.sign(
    {
      sub: String(user.id),
      email: user.email,
      role: user.role === 'admin' ? 'admin' : 'customer',
      tv: user.tokenVersion,
      jti,
    },
    getJwtSecret(),
    { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] }
  );
  return { token, jti, expiresIn };
}

export async function syncFirebaseUserToDb(decoded: {
  uid: string;
  email?: string;
  name?: string;
}): Promise<AuthenticatedUser> {
  const email = (decoded.email || `${decoded.uid}@firebase.local`).toLowerCase();
  const displayName = decoded.name?.trim() || email.split('@')[0] || 'Guest';
  const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const existingByEmail = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  let resolvedRole: 'customer' | 'admin' = 'customer';
  if (envAdminEmail && email === envAdminEmail) {
    resolvedRole = 'admin';
  } else if (existingByEmail[0]?.role === 'admin') {
    resolvedRole = 'admin';
  }

  if (existingByEmail.length > 0) {
    const current = existingByEmail[0];
    const [updated] = await db
      .update(users)
      .set({
        uid: decoded.uid,
        name: current.name || displayName,
        role: resolvedRole,
        updatedAt: new Date(),
      })
      .where(eq(users.id, current.id))
      .returning();

    return {
      id: updated.id,
      uid: updated.uid,
      name: updated.name,
      email: updated.email,
      role: updated.role === 'admin' ? 'admin' : 'customer',
      status: updated.status === 'inactive' ? 'inactive' : 'active',
      tokenVersion: updated.tokenVersion,
    };
  }

  const [upserted] = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      name: displayName,
      email,
      role: resolvedRole,
      status: 'active',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        updatedAt: new Date(),
      },
    })
    .returning();

  return {
    id: upserted.id,
    uid: upserted.uid,
    name: upserted.name,
    email: upserted.email,
    role: upserted.role === 'admin' ? 'admin' : 'customer',
    status: upserted.status === 'inactive' ? 'inactive' : 'active',
    tokenVersion: upserted.tokenVersion,
  };
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 401, 'Unauthorized: Missing Bearer token');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendError(res, 401, 'Unauthorized: Empty token');
  }

  // 1. Try verifying as server-issued JWT first
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JwtClaims;
    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0 || !decoded.jti) {
      return sendError(res, 401, 'Unauthorized: Invalid token claims');
    }

    const revoked = await db
      .select({ id: revokedTokens.id })
      .from(revokedTokens)
      .where(eq(revokedTokens.jti, decoded.jti));
    if (revoked.length > 0) {
      return sendError(res, 401, 'Unauthorized: Token has been invalidated');
    }

    const [dbUser] = await db.select().from(users).where(eq(users.id, userId));
    if (!dbUser) {
      return sendError(res, 401, 'Unauthorized: User not found');
    }
    if (dbUser.tokenVersion !== decoded.tv) {
      return sendError(res, 401, 'Unauthorized: Session expired');
    }
    if (dbUser.status !== 'active') {
      return sendError(res, 403, 'Account is inactive');
    }

    req.user = {
      id: dbUser.id,
      uid: dbUser.uid,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role === 'admin' ? 'admin' : 'customer',
      status: 'active',
      tokenVersion: dbUser.tokenVersion,
    };
    req.authTokenJti = decoded.jti;
    req.authTokenExp = decoded.exp;
    return next();
  } catch {
    // Fall through to Firebase ID Token verification
  }

  // 2. Try verifying as Firebase ID token
  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    const syncedUser = await syncFirebaseUserToDb({
      uid: decodedFirebase.uid,
      email: decodedFirebase.email,
      name: decodedFirebase.name,
    });

    if (syncedUser.status !== 'active') {
      return sendError(res, 403, 'Account is inactive');
    }

    req.user = syncedUser;
    return next();
  } catch {
    return sendError(res, 401, 'Unauthorized: Invalid or expired token');
  }
}

export function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return sendError(res, 401, 'Unauthorized');
  }
  if (req.user.role !== 'admin') {
    return sendError(res, 403, 'Forbidden: Administrator access required');
  }
  return next();
}

// Sliding-window rate limiter for auth endpoints
const rateBuckets = new Map<string, number[]>();

export function authRateLimiter(maxRequests = 120, windowMs = 60_000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const timestamps = (rateBuckets.get(key) || []).filter(
      (ts) => now - ts < windowMs
    );
    if (timestamps.length >= maxRequests) {
      return sendError(res, 429, 'Too many requests. Please try again shortly.');
    }
    timestamps.push(now);
    rateBuckets.set(key, timestamps);
    return next();
  };
}
