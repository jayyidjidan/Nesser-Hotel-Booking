import { and, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { bookings, hotels, roomTypes, rooms } from '../../db/schema.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import {
  parsePagination,
  parsePositiveInt,
  sendError,
  sendSuccess,
} from '../utils/response.ts';

const router = Router();

function serializeHotel(h: typeof hotels.$inferSelect, roomCount?: number) {
  return {
    id: h.id,
    name: h.name,
    description: h.description,
    address: h.address,
    city: h.city,
    country: h.country,
    contact_number: h.contactNumber,
    image_url: h.imageUrl,
    status: h.status,
    room_count: roomCount,
    created_at: h.createdAt,
    updated_at: h.updatedAt,
  };
}

// GET /api/v1/hotels
router.get('/', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query as Record<string, unknown>
    );
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';

    const conditions = [];
    if (search) {
      conditions.push(
        or(
          ilike(hotels.name, `%${search}%`),
          ilike(hotels.city, `%${search}%`),
          ilike(hotels.country, `%${search}%`),
          ilike(hotels.address, `%${search}%`)
        )
      );
    }
    if (city) {
      conditions.push(ilike(hotels.city, `%${city}%`));
    }
    if (country) {
      conditions.push(ilike(hotels.country, `%${country}%`));
    }
    if (status === 'active' || status === 'inactive') {
      conditions.push(eq(hotels.status, status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(hotels)
      .where(whereClause);

    const rows = await db
      .select()
      .from(hotels)
      .where(whereClause)
      .orderBy(desc(hotels.createdAt))
      .limit(limit)
      .offset(offset);

    const allRooms = await db
      .select({ hotelId: rooms.hotelId })
      .from(rooms);
    const countMap = new Map<number, number>();
    for (const r of allRooms) {
      countMap.set(r.hotelId, (countMap.get(r.hotelId) || 0) + 1);
    }

    return sendSuccess(
      res,
      200,
      'Hotels retrieved successfully',
      rows.map((h) => serializeHotel(h, countMap.get(h.id) || 0)),
      {
        page,
        limit,
        total: Number(total),
        total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
      }
    );
  } catch (err) {
    console.error('List hotels error:', err);
    return sendError(res, 500, 'Failed to retrieve hotels');
  }
});

// GET /api/v1/hotels/:id
router.get('/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid hotel ID');
    }

    const [hotel] = await db.select().from(hotels).where(eq(hotels.id, id));
    if (!hotel) {
      return sendError(res, 404, 'Hotel not found');
    }

    const hotelRooms = await db
      .select({
        room: rooms,
        roomType: roomTypes,
      })
      .from(rooms)
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .where(eq(rooms.hotelId, id));

    return sendSuccess(res, 200, 'Hotel retrieved successfully', {
      ...serializeHotel(hotel, hotelRooms.length),
      rooms: hotelRooms.map(({ room, roomType }) => ({
        id: room.id,
        hotel_id: room.hotelId,
        room_type_id: room.roomTypeId,
        room_type_name: roomType.name,
        room_number: room.roomNumber,
        capacity: room.capacity,
        price_per_night: Number(room.pricePerNight),
        description: room.description,
        image_url: room.imageUrl,
        status: room.status,
      })),
    });
  } catch (err) {
    console.error('Get hotel error:', err);
    return sendError(res, 500, 'Failed to retrieve hotel');
  }
});

// POST /api/v1/hotels (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
    const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
    const country = typeof req.body?.country === 'string' ? req.body.country.trim() : '';
    const contactNumber =
      typeof req.body?.contact_number === 'string'
        ? req.body.contact_number.trim()
        : typeof req.body?.contactNumber === 'string'
          ? req.body.contactNumber.trim()
          : '';
    const imageUrl =
      typeof req.body?.image_url === 'string'
        ? req.body.image_url.trim()
        : '/src/assets/images/hero_boutique_hotel_1795951083393.jpg';
    const status =
      typeof req.body?.status === 'string'
        ? req.body.status.trim().toLowerCase()
        : 'active';

    const errors: Record<string, string[]> = {};
    if (!name) errors.name = ['Hotel name is required'];
    if (!address) errors.address = ['Address is required'];
    if (!city) errors.city = ['City is required'];
    if (!country) errors.country = ['Country is required'];
    if (status !== 'active' && status !== 'inactive') {
      errors.status = ['Status must be active or inactive'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const [created] = await db
      .insert(hotels)
      .values({
        name,
        description,
        address,
        city,
        country,
        contactNumber,
        imageUrl,
        status,
      })
      .returning();

    return sendSuccess(
      res,
      201,
      'Hotel created successfully',
      serializeHotel(created, 0)
    );
  } catch (err) {
    console.error('Create hotel error:', err);
    return sendError(res, 500, 'Failed to create hotel');
  }
});

// PUT /api/v1/hotels/:id (Admin only)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid hotel ID');
    }

    const [existing] = await db.select().from(hotels).where(eq(hotels.id, id));
    if (!existing) {
      return sendError(res, 404, 'Hotel not found');
    }

    const name =
      req.body?.name !== undefined
        ? String(req.body.name).trim()
        : existing.name;
    const address =
      req.body?.address !== undefined
        ? String(req.body.address).trim()
        : existing.address;
    const city =
      req.body?.city !== undefined
        ? String(req.body.city).trim()
        : existing.city;
    const country =
      req.body?.country !== undefined
        ? String(req.body.country).trim()
        : existing.country;
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const contactNumber =
      req.body?.contact_number !== undefined
        ? String(req.body.contact_number).trim()
        : existing.contactNumber;
    const imageUrl =
      req.body?.image_url !== undefined
        ? String(req.body.image_url).trim()
        : existing.imageUrl;
    const status =
      req.body?.status !== undefined
        ? String(req.body.status).trim().toLowerCase()
        : existing.status;

    const errors: Record<string, string[]> = {};
    if (!name) errors.name = ['Hotel name is required'];
    if (!address) errors.address = ['Address is required'];
    if (!city) errors.city = ['City is required'];
    if (!country) errors.country = ['Country is required'];
    if (status !== 'active' && status !== 'inactive') {
      errors.status = ['Status must be active or inactive'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const [updated] = await db
      .update(hotels)
      .set({
        name,
        description,
        address,
        city,
        country,
        contactNumber,
        imageUrl,
        status,
        updatedAt: new Date(),
      })
      .where(eq(hotels.id, id))
      .returning();

    return sendSuccess(res, 200, 'Hotel updated successfully', serializeHotel(updated));
  } catch (err) {
    console.error('Update hotel error:', err);
    return sendError(res, 500, 'Failed to update hotel');
  }
});

// DELETE /api/v1/hotels/:id (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Invalid hotel ID');
    }

    const [existing] = await db.select().from(hotels).where(eq(hotels.id, id));
    if (!existing) {
      return sendError(res, 404, 'Hotel not found');
    }

    const hotelRooms = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.hotelId, id));

    if (hotelRooms.length > 0) {
      const roomIds = hotelRooms.map((r) => r.id);
      const [{ value: bookingCount }] = await db
        .select({ value: count() })
        .from(bookings)
        .where(inArray(bookings.roomId, roomIds));
      if (Number(bookingCount) > 0) {
        return sendError(
          res,
          409,
          'Cannot delete hotel because its rooms have existing reservation records'
        );
      }
      await db.delete(rooms).where(eq(rooms.hotelId, id));
    }

    await db.delete(hotels).where(eq(hotels.id, id));
    return sendSuccess(res, 200, 'Hotel deleted successfully', { id });
  } catch (err) {
    console.error('Delete hotel error:', err);
    return sendError(res, 500, 'Failed to delete hotel');
  }
});

export default router;
