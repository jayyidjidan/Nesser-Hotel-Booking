import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { users } from '../../db/schema.ts';
import { requireAdmin, requireAuth, type AuthRequest } from '../middleware/auth.ts';
import {
  parsePagination,
  parsePositiveInt,
  sendError,
  sendSuccess,
} from '../utils/response.ts';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeUserRow(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    uid: u.uid,
    name: u.name,
    email: u.email,
    role: u.role,
    status: u.status,
    created_at: u.createdAt,
    updated_at: u.updatedAt,
  };
}

// GET /api/v1/users (Admin only)
router.get('/', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query as Record<string, unknown>
    );
    const q = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
    const role =
      typeof req.query.role === 'string' ? req.query.role.trim().toLowerCase() : '';

    const conditions = [];
    if (q) {
      conditions.push(or(ilike(users.name, `%${q}%`), ilike(users.email, `%${q}%`)));
    }
    if (status === 'active' || status === 'inactive') {
      conditions.push(eq(users.status, status));
    }
    if (role === 'customer' || role === 'admin') {
      conditions.push(eq(users.role, role));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(users)
      .where(whereClause);

    const rows = await db
      .select()
      .from(users)
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);

    return sendSuccess(
      res,
      200,
      'Users retrieved successfully',
      rows.map(serializeUserRow),
      {
        page,
        limit,
        total: Number(total),
        total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
      }
    );
  } catch (err) {
    console.error('List users error:', err);
    return sendError(res, 500, 'Failed to retrieve users');
  }
});

// GET /api/v1/users/:id (Admin or self)
router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid user ID');
    }
    if (req.user!.role !== 'admin' && req.user!.id !== id) {
      return sendError(res, 403, 'Forbidden: Cannot access another user profile');
    }

    const [found] = await db.select().from(users).where(eq(users.id, id));
    if (!found) {
      return sendError(res, 404, 'User not found');
    }

    return sendSuccess(res, 200, 'User retrieved successfully', serializeUserRow(found));
  } catch (err) {
    console.error('Get user error:', err);
    return sendError(res, 500, 'Failed to retrieve user');
  }
});

// PATCH /api/v1/users/:id (Admin or self)
router.patch('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid user ID');
    }
    if (req.user!.role !== 'admin' && req.user!.id !== id) {
      return sendError(res, 403, 'Forbidden: Cannot modify another user profile');
    }

    const [existing] = await db.select().from(users).where(eq(users.id, id));
    if (!existing) {
      return sendError(res, 404, 'User not found');
    }

    const errors: Record<string, string[]> = {};
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (req.body?.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2) {
        errors.name = ['Name must be at least 2 characters'];
      } else {
        updates.name = name;
      }
    }

    if (req.body?.email !== undefined) {
      const email =
        typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      if (!EMAIL_RE.test(email)) {
        errors.email = ['Valid email address is required'];
      } else if (email !== existing.email) {
        const dup = await db.select().from(users).where(eq(users.email, email));
        if (dup.length > 0) {
          return sendError(res, 409, 'Email is already in use', {
            email: ['Email is already in use'],
          });
        }
        updates.email = email;
      }
    }

    if (req.body?.role !== undefined && req.user!.role === 'admin') {
      const role = req.body.role;
      if (role !== 'customer' && role !== 'admin') {
        errors.role = ['Role must be customer or admin'];
      } else {
        updates.role = role;
      }
    }

    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const [updated] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();

    return sendSuccess(res, 200, 'User updated successfully', serializeUserRow(updated));
  } catch (err) {
    console.error('Update user error:', err);
    return sendError(res, 500, 'Failed to update user');
  }
});

// PATCH /api/v1/users/:id/status (Admin only)
router.patch('/:id/status', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid user ID');
    }

    const status =
      typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
    if (status !== 'active' && status !== 'inactive') {
      return sendError(res, 422, 'Validation failed', {
        status: ['Status must be active or inactive'],
      });
    }

    if (id === req.user!.id && status === 'inactive') {
      return sendError(res, 400, 'Cannot deactivate your own administrator account');
    }

    const [existing] = await db.select().from(users).where(eq(users.id, id));
    if (!existing) {
      return sendError(res, 404, 'User not found');
    }

    const [updated] = await db
      .update(users)
      .set({
        status,
        tokenVersion: status === 'inactive' ? existing.tokenVersion + 1 : existing.tokenVersion,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    return sendSuccess(
      res,
      200,
      'User status updated successfully',
      serializeUserRow(updated)
    );
  } catch (err) {
    console.error('Update user status error:', err);
    return sendError(res, 500, 'Failed to update user status');
  }
});

export default router;
