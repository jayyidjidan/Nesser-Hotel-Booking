import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { revokedTokens, users } from '../../db/schema.ts';
import {
  authRateLimiter,
  requireAuth,
  signUserToken,
  type AuthRequest,
} from '../middleware/auth.ts';
import { sendError, sendSuccess } from '../utils/response.ts';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeUser(u: {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: Date;
  updatedAt?: Date;
}) {
  return {
    id: u.id,
    uid: u.uid,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    created_at: u.createdAt,
    updated_at: u.updatedAt ?? u.createdAt,
  };
}

// Check if initial admin setup/claim is available
router.get('/admin-status', async (_req, res) => {
  try {
    const [{ value: adminCount }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    const envAdminPasscode = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0
    );
    return sendSuccess(res, 200, 'Admin status retrieved', {
      has_admin: Number(adminCount) > 0 || envAdminPasscode,
      needs_admin_setup: Number(adminCount) === 0 && !envAdminPasscode,
    });
  } catch (err) {
    console.error('Admin status error:', err);
    return sendError(res, 500, 'Failed to check administrator status');
  }
});

// One-time first-run Admin Claim bootstrap route (locks once an admin exists or ADMIN_PASSCODE is set)
router.post('/claim-admin', authRateLimiter(), async (req, res) => {
  try {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return sendError(
        res,
        409,
        'Administrator account is already managed via environment configuration'
      );
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const errors: Record<string, string[]> = {};
    if (name.length < 2) errors.name = ['Name must be at least 2 characters'];
    if (!EMAIL_RE.test(email)) errors.email = ['Valid email address is required'];
    if (password.length < 8) errors.password = ['Password must be at least 8 characters'];
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const createdAdmin = await db.transaction(async (tx) => {
      const [{ value: adminCount }] = await tx
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, 'admin'));
      if (Number(adminCount) > 0) {
        return null;
      }

      const existing = await tx.select().from(users).where(eq(users.email, email));
      if (existing.length > 0) {
        const [promoted] = await tx
          .update(users)
          .set({
            name,
            passwordHash,
            role: 'admin',
            status: 'active',
            updatedAt: new Date(),
          })
          .where(eq(users.id, existing[0].id))
          .returning();
        return promoted;
      }

      const [inserted] = await tx
        .insert(users)
        .values({
          name,
          email,
          passwordHash,
          role: 'admin',
          status: 'active',
        })
        .returning();
      return inserted;
    });

    if (!createdAdmin) {
      return sendError(res, 409, 'An administrator account has already been claimed');
    }

    const { token, expiresIn } = signUserToken(createdAdmin);
    return sendSuccess(res, 201, 'Administrator account claimed successfully', {
      user: serializeUser(createdAdmin),
      token,
      token_type: 'Bearer',
      expires_in: expiresIn,
    });
  } catch (err) {
    console.error('Claim admin error:', err);
    return sendError(res, 500, 'Failed to claim administrator account');
  }
});

// POST /api/v1/auth/register
router.post('/register', authRateLimiter(), async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const errors: Record<string, string[]> = {};
    if (name.length < 2) {
      errors.name = ['Name must be at least 2 characters'];
    }
    if (!EMAIL_RE.test(email)) {
      errors.email = ['A valid email address is required'];
    }
    if (password.length < 8) {
      errors.password = ['Password must be at least 8 characters'];
    }

    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const existing = await db.select().from(users).where(eq(users.email, email));
    if (existing.length > 0) {
      return sendError(res, 409, 'Email is already registered', {
        email: ['Email is already registered'],
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        role: 'customer',
        status: 'active',
      })
      .returning();

    const { token, expiresIn } = signUserToken(created);
    return sendSuccess(res, 201, 'Customer registered successfully', {
      user: serializeUser(created),
      token,
      token_type: 'Bearer',
      expires_in: expiresIn,
    });
  } catch (err) {
    console.error('Register error:', err);
    return sendError(res, 500, 'Registration failed');
  }
});

// POST /api/v1/auth/login
router.post('/login', authRateLimiter(), async (req, res) => {
  try {
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const errors: Record<string, string[]> = {};
    if (!EMAIL_RE.test(email)) errors.email = ['Valid email is required'];
    if (!password) errors.password = ['Password is required'];
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    // Support optional ADMIN_EMAIL + ADMIN_PASSCODE from server env
    const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envAdminPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (
      envAdminPasscode &&
      (!envAdminEmail || email === envAdminEmail)
    ) {
      const a = Buffer.from(password);
      const b = Buffer.from(envAdminPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        const targetEmail = envAdminEmail || email;
        const existingAdmin = await db
          .select()
          .from(users)
          .where(eq(users.email, targetEmail));
        let adminUser = existingAdmin[0];
        if (!adminUser) {
          const [inserted] = await db
            .insert(users)
            .values({
              name: 'System Administrator',
              email: targetEmail,
              role: 'admin',
              status: 'active',
            })
            .returning();
          adminUser = inserted;
        } else if (adminUser.role !== 'admin') {
          const [promoted] = await db
            .update(users)
            .set({ role: 'admin', updatedAt: new Date() })
            .where(eq(users.id, adminUser.id))
            .returning();
          adminUser = promoted;
        }

        if (adminUser.status !== 'active') {
          return sendError(res, 403, 'Account is inactive');
        }
        const { token, expiresIn } = signUserToken(adminUser);
        return sendSuccess(res, 200, 'Login successful', {
          user: serializeUser(adminUser),
          token,
          token_type: 'Bearer',
          expires_in: expiresIn,
        });
      }
    }

    const [found] = await db.select().from(users).where(eq(users.email, email));
    if (!found || !found.passwordHash) {
      return sendError(res, 401, 'Invalid email or password');
    }

    if (found.status !== 'active') {
      return sendError(res, 403, 'Account is inactive and cannot sign in');
    }

    const matches = await bcrypt.compare(password, found.passwordHash);
    if (!matches) {
      return sendError(res, 401, 'Invalid email or password');
    }

    const { token, expiresIn } = signUserToken(found);
    return sendSuccess(res, 200, 'Login successful', {
      user: serializeUser(found),
      token,
      token_type: 'Bearer',
      expires_in: expiresIn,
    });
  } catch (err) {
    console.error('Login error:', err);
    return sendError(res, 500, 'Login failed');
  }
});

// POST /api/v1/auth/logout
router.post('/logout', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.authTokenJti) {
      const expiresAt = req.authTokenExp
        ? new Date(req.authTokenExp * 1000)
        : new Date(Date.now() + 24 * 60 * 60 * 1000);
      await db
        .insert(revokedTokens)
        .values({ jti: req.authTokenJti, expiresAt })
        .onConflictDoNothing();
    } else if (req.user) {
      await db
        .update(users)
        .set({
          tokenVersion: req.user.tokenVersion + 1,
          updatedAt: new Date(),
        })
        .where(eq(users.id, req.user.id));
    }
    return sendSuccess(res, 200, 'Logged out successfully', null);
  } catch (err) {
    console.error('Logout error:', err);
    return sendError(res, 500, 'Logout failed');
  }
});

// GET /api/v1/auth/me
router.get('/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [current] = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user!.id));
    if (!current) {
      return sendError(res, 404, 'User not found');
    }
    return sendSuccess(res, 200, 'Current user retrieved', serializeUser(current));
  } catch (err) {
    console.error('Get me error:', err);
    return sendError(res, 500, 'Failed to fetch current user');
  }
});

// POST /api/v1/auth/change-password
router.post('/change-password', requireAuth, async (req: AuthRequest, res) => {
  try {
    const currentPassword =
      typeof req.body?.current_password === 'string'
        ? req.body.current_password
        : typeof req.body?.currentPassword === 'string'
          ? req.body.currentPassword
          : '';
    const newPassword =
      typeof req.body?.new_password === 'string'
        ? req.body.new_password
        : typeof req.body?.newPassword === 'string'
          ? req.body.newPassword
          : '';

    const errors: Record<string, string[]> = {};
    if (newPassword.length < 8) {
      errors.new_password = ['New password must be at least 8 characters'];
    }

    const [dbUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user!.id));
    if (!dbUser) {
      return sendError(res, 404, 'User not found');
    }

    if (dbUser.passwordHash) {
      if (!currentPassword) {
        errors.current_password = ['Current password is required'];
      } else {
        const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
        if (!valid) {
          errors.current_password = ['Current password is incorrect'];
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    const [updated] = await db
      .update(users)
      .set({
        passwordHash: newHash,
        tokenVersion: dbUser.tokenVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(users.id, dbUser.id))
      .returning();

    const { token, expiresIn } = signUserToken(updated);
    return sendSuccess(res, 200, 'Password updated successfully', {
      user: serializeUser(updated),
      token,
      token_type: 'Bearer',
      expires_in: expiresIn,
    });
  } catch (err) {
    console.error('Change password error:', err);
    return sendError(res, 500, 'Failed to change password');
  }
});

export default router;
