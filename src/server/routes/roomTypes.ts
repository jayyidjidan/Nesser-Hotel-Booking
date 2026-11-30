import { count, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { roomTypes, rooms } from '../../db/schema.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import { parsePositiveInt, sendError, sendSuccess } from '../utils/response.ts';

const router = Router();

function serializeRoomType(rt: typeof roomTypes.$inferSelect) {
  return {
    id: rt.id,
    name: rt.name,
    description: rt.description,
    created_at: rt.createdAt,
    updated_at: rt.updatedAt,
  };
}

// GET /api/v1/room-types
router.get('/', async (_req, res) => {
  try {
    const rows = await db.select().from(roomTypes).orderBy(desc(roomTypes.id));
    return sendSuccess(
      res,
      200,
      'Room types retrieved successfully',
      rows.map(serializeRoomType)
    );
  } catch (err) {
    console.error('List room types error:', err);
    return sendError(res, 500, 'Failed to retrieve room types');
  }
});

// GET /api/v1/room-types/:id
router.get('/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room type ID');

    const [found] = await db.select().from(roomTypes).where(eq(roomTypes.id, id));
    if (!found) return sendError(res, 404, 'Room type not found');

    return sendSuccess(
      res,
      200,
      'Room type retrieved successfully',
      serializeRoomType(found)
    );
  } catch (err) {
    console.error('Get room type error:', err);
    return sendError(res, 500, 'Failed to retrieve room type');
  }
});

// POST /api/v1/room-types (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';

    if (!name) {
      return sendError(res, 422, 'Validation failed', {
        name: ['Room type name is required'],
      });
    }

    const existing = await db.select().from(roomTypes).where(eq(roomTypes.name, name));
    if (existing.length > 0) {
      return sendError(res, 409, 'Room type name already exists', {
        name: ['Room type name must be unique'],
      });
    }

    const [created] = await db
      .insert(roomTypes)
      .values({ name, description })
      .returning();

    return sendSuccess(
      res,
      201,
      'Room type created successfully',
      serializeRoomType(created)
    );
  } catch (err) {
    console.error('Create room type error:', err);
    return sendError(res, 500, 'Failed to create room type');
  }
});

// PUT /api/v1/room-types/:id (Admin only)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room type ID');

    const [existing] = await db.select().from(roomTypes).where(eq(roomTypes.id, id));
    if (!existing) return sendError(res, 404, 'Room type not found');

    const name =
      req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;

    if (!name) {
      return sendError(res, 422, 'Validation failed', {
        name: ['Room type name is required'],
      });
    }

    if (name !== existing.name) {
      const dup = await db.select().from(roomTypes).where(eq(roomTypes.name, name));
      if (dup.length > 0) {
        return sendError(res, 409, 'Room type name already exists', {
          name: ['Room type name must be unique'],
        });
      }
    }

    const [updated] = await db
      .update(roomTypes)
      .set({ name, description, updatedAt: new Date() })
      .where(eq(roomTypes.id, id))
      .returning();

    return sendSuccess(
      res,
      200,
      'Room type updated successfully',
      serializeRoomType(updated)
    );
  } catch (err) {
    console.error('Update room type error:', err);
    return sendError(res, 500, 'Failed to update room type');
  }
});

// DELETE /api/v1/room-types/:id (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room type ID');

    const [existing] = await db.select().from(roomTypes).where(eq(roomTypes.id, id));
    if (!existing) return sendError(res, 404, 'Room type not found');

    const [{ value: refCount }] = await db
      .select({ value: count() })
      .from(rooms)
      .where(eq(rooms.roomTypeId, id));

    if (Number(refCount) > 0) {
      return sendError(
        res,
        409,
        'Cannot delete room type because rooms are assigned to it'
      );
    }

    await db.delete(roomTypes).where(eq(roomTypes.id, id));
    return sendSuccess(res, 200, 'Room type deleted successfully', { id });
  } catch (err) {
    console.error('Delete room type error:', err);
    return sendError(res, 500, 'Failed to delete room type');
  }
});

export default router;
