import { and, count, desc, eq, gte, lte } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { bookings, hotels, roomTypes, rooms } from '../../db/schema.ts';
import {
  calculateBookingTotal,
  doesBookingBlockDates,
  validateBookingDates,
} from '../../utils/bookingRules.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import {
  parsePagination,
  parsePositiveInt,
  sendError,
  sendSuccess,
} from '../utils/response.ts';

const router = Router();

function serializeRoom(row: {
  room: typeof rooms.$inferSelect;
  hotel: typeof hotels.$inferSelect;
  roomType: typeof roomTypes.$inferSelect;
}) {
  return {
    id: row.room.id,
    hotel_id: row.room.hotelId,
    hotel_name: row.hotel.name,
    hotel_city: row.hotel.city,
    hotel_country: row.hotel.country,
    hotel_status: row.hotel.status,
    room_type_id: row.room.roomTypeId,
    room_type_name: row.roomType.name,
    room_number: row.room.roomNumber,
    capacity: row.room.capacity,
    price_per_night: Number(row.room.pricePerNight),
    description: row.room.description,
    image_url: row.room.imageUrl || row.hotel.imageUrl,
    status: row.room.status,
    created_at: row.room.createdAt,
    updated_at: row.room.updatedAt,
  };
}

// IMPORTANT: Specific route /availability registered BEFORE dynamic /:id (PRD 6.10)
// GET /api/v1/rooms/availability
router.get('/availability', async (req, res) => {
  try {
    const checkIn =
      typeof req.query.check_in === 'string' ? req.query.check_in.trim() : '';
    const checkOut =
      typeof req.query.check_out === 'string' ? req.query.check_out.trim() : '';
    const guests = req.query.guests ? Number(req.query.guests) : 1;

    const dateCheck = validateBookingDates(checkIn, checkOut);
    const errors: Record<string, string[]> = { ...dateCheck.errors };
    if (!Number.isInteger(guests) || guests <= 0) {
      errors.guests = ['Guests must be a positive integer'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const conditions = [
      eq(rooms.status, 'active'),
      eq(hotels.status, 'active'),
      gte(rooms.capacity, guests),
    ];

    if (req.query.hotel_id) {
      const hotelId = parsePositiveInt(req.query.hotel_id);
      if (!hotelId) return sendError(res, 400, 'Invalid hotel_id filter');
      conditions.push(eq(rooms.hotelId, hotelId));
    }
    if (req.query.room_type_id) {
      const rtId = parsePositiveInt(req.query.room_type_id);
      if (!rtId) return sendError(res, 400, 'Invalid room_type_id filter');
      conditions.push(eq(rooms.roomTypeId, rtId));
    }
    if (req.query.min_price !== undefined && req.query.min_price !== '') {
      const minP = Number(req.query.min_price);
      if (!Number.isFinite(minP) || minP < 0) {
        return sendError(res, 400, 'Invalid min_price filter');
      }
      conditions.push(gte(rooms.pricePerNight, minP.toFixed(2)));
    }
    if (req.query.max_price !== undefined && req.query.max_price !== '') {
      const maxP = Number(req.query.max_price);
      if (!Number.isFinite(maxP) || maxP <= 0) {
        return sendError(res, 400, 'Invalid max_price filter');
      }
      conditions.push(lte(rooms.pricePerNight, maxP.toFixed(2)));
    }

    const candidateRows = await db
      .select({
        room: rooms,
        hotel: hotels,
        roomType: roomTypes,
      })
      .from(rooms)
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .where(and(...conditions))
      .orderBy(rooms.pricePerNight);

    const allBookings = await db
      .select({
        roomId: bookings.roomId,
        status: bookings.status,
        checkIn: bookings.checkIn,
        checkOut: bookings.checkOut,
      })
      .from(bookings);

    const bookingsByRoom = new Map<
      number,
      Array<{ status: string; checkIn: string; checkOut: string }>
    >();
    for (const b of allBookings) {
      const list = bookingsByRoom.get(b.roomId) || [];
      list.push(b);
      bookingsByRoom.set(b.roomId, list);
    }

    const availableRooms = candidateRows
      .filter(({ room }) => {
        const roomBookings = bookingsByRoom.get(room.id) || [];
        return !roomBookings.some((b) =>
          doesBookingBlockDates(b, checkIn, checkOut)
        );
      })
      .map((row) => {
        const base = serializeRoom(row);
        return {
          ...base,
          nights: dateCheck.nights,
          estimated_total: calculateBookingTotal(base.price_per_night, dateCheck.nights),
        };
      });

    return sendSuccess(
      res,
      200,
      'Available rooms retrieved successfully',
      availableRooms
    );
  } catch (err) {
    console.error('Room availability error:', err);
    return sendError(res, 500, 'Failed to check room availability');
  }
});

// GET /api/v1/rooms
router.get('/', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query as Record<string, unknown>
    );

    const conditions = [];
    if (req.query.hotel_id) {
      const hotelId = parsePositiveInt(req.query.hotel_id);
      if (!hotelId) return sendError(res, 400, 'Invalid hotel_id');
      conditions.push(eq(rooms.hotelId, hotelId));
    }
    if (req.query.room_type_id) {
      const rtId = parsePositiveInt(req.query.room_type_id);
      if (!rtId) return sendError(res, 400, 'Invalid room_type_id');
      conditions.push(eq(rooms.roomTypeId, rtId));
    }
    if (typeof req.query.status === 'string' && req.query.status.trim()) {
      const s = req.query.status.trim().toLowerCase();
      if (s === 'active' || s === 'inactive') {
        conditions.push(eq(rooms.status, s));
      }
    }
    if (req.query.capacity) {
      const cap = parsePositiveInt(req.query.capacity);
      if (!cap) return sendError(res, 400, 'Invalid capacity filter');
      conditions.push(gte(rooms.capacity, cap));
    }
    if (req.query.min_price !== undefined && req.query.min_price !== '') {
      const minP = Number(req.query.min_price);
      if (Number.isFinite(minP) && minP >= 0) {
        conditions.push(gte(rooms.pricePerNight, minP.toFixed(2)));
      }
    }
    if (req.query.max_price !== undefined && req.query.max_price !== '') {
      const maxP = Number(req.query.max_price);
      if (Number.isFinite(maxP) && maxP > 0) {
        conditions.push(lte(rooms.pricePerNight, maxP.toFixed(2)));
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(rooms)
      .where(whereClause);

    const rows = await db
      .select({
        room: rooms,
        hotel: hotels,
        roomType: roomTypes,
      })
      .from(rooms)
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .where(whereClause)
      .orderBy(desc(rooms.createdAt))
      .limit(limit)
      .offset(offset);

    return sendSuccess(
      res,
      200,
      'Rooms retrieved successfully',
      rows.map(serializeRoom),
      {
        page,
        limit,
        total: Number(total),
        total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
      }
    );
  } catch (err) {
    console.error('List rooms error:', err);
    return sendError(res, 500, 'Failed to retrieve rooms');
  }
});

// GET /api/v1/rooms/:id
router.get('/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room ID');

    const rows = await db
      .select({
        room: rooms,
        hotel: hotels,
        roomType: roomTypes,
      })
      .from(rooms)
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .where(eq(rooms.id, id));

    if (rows.length === 0) return sendError(res, 404, 'Room not found');

    return sendSuccess(
      res,
      200,
      'Room retrieved successfully',
      serializeRoom(rows[0])
    );
  } catch (err) {
    console.error('Get room error:', err);
    return sendError(res, 500, 'Failed to retrieve room');
  }
});

// POST /api/v1/rooms (Admin only)
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const hotelId = parsePositiveInt(req.body?.hotel_id);
    const roomTypeId = parsePositiveInt(req.body?.room_type_id);
    const roomNumber =
      typeof req.body?.room_number === 'string' ? req.body.room_number.trim() : '';
    const capacity = Number(req.body?.capacity);
    const pricePerNight = Number(req.body?.price_per_night);
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const imageUrl =
      typeof req.body?.image_url === 'string'
        ? req.body.image_url.trim()
        : '/src/assets/images/room_deluxe_king_1795951082883.jpg';
    const status =
      typeof req.body?.status === 'string'
        ? req.body.status.trim().toLowerCase()
        : 'active';

    const errors: Record<string, string[]> = {};
    if (!hotelId) errors.hotel_id = ['Valid hotel_id is required'];
    if (!roomTypeId) errors.room_type_id = ['Valid room_type_id is required'];
    if (!roomNumber) errors.room_number = ['Room number is required'];
    if (!Number.isInteger(capacity) || capacity <= 0) {
      errors.capacity = ['Capacity must be an integer greater than zero'];
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
      errors.price_per_night = ['Price per night must be greater than zero'];
    }
    if (status !== 'active' && status !== 'inactive') {
      errors.status = ['Status must be active or inactive'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const [hotel] = await db.select().from(hotels).where(eq(hotels.id, hotelId!));
    if (!hotel) return sendError(res, 404, 'Hotel not found');

    const [rt] = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, roomTypeId!));
    if (!rt) return sendError(res, 404, 'Room type not found');

    const dup = await db
      .select()
      .from(rooms)
      .where(and(eq(rooms.hotelId, hotelId!), eq(rooms.roomNumber, roomNumber)));
    if (dup.length > 0) {
      return sendError(res, 409, 'Room number already exists in this hotel', {
        room_number: ['Room number must be unique within the same hotel'],
      });
    }

    const [created] = await db
      .insert(rooms)
      .values({
        hotelId: hotelId!,
        roomTypeId: roomTypeId!,
        roomNumber,
        capacity,
        pricePerNight: pricePerNight.toFixed(2),
        description,
        imageUrl,
        status,
      })
      .returning();

    return sendSuccess(
      res,
      201,
      'Room created successfully',
      serializeRoom({ room: created, hotel, roomType: rt })
    );
  } catch (err) {
    console.error('Create room error:', err);
    return sendError(res, 500, 'Failed to create room');
  }
});

// PUT /api/v1/rooms/:id (Admin only)
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room ID');

    const [existing] = await db.select().from(rooms).where(eq(rooms.id, id));
    if (!existing) return sendError(res, 404, 'Room not found');

    const hotelId =
      req.body?.hotel_id !== undefined
        ? parsePositiveInt(req.body.hotel_id)
        : existing.hotelId;
    const roomTypeId =
      req.body?.room_type_id !== undefined
        ? parsePositiveInt(req.body.room_type_id)
        : existing.roomTypeId;
    const roomNumber =
      req.body?.room_number !== undefined
        ? String(req.body.room_number).trim()
        : existing.roomNumber;
    const capacity =
      req.body?.capacity !== undefined
        ? Number(req.body.capacity)
        : existing.capacity;
    const pricePerNight =
      req.body?.price_per_night !== undefined
        ? Number(req.body.price_per_night)
        : Number(existing.pricePerNight);
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const imageUrl =
      req.body?.image_url !== undefined
        ? String(req.body.image_url).trim()
        : existing.imageUrl;
    const status =
      req.body?.status !== undefined
        ? String(req.body.status).trim().toLowerCase()
        : existing.status;

    const errors: Record<string, string[]> = {};
    if (!hotelId) errors.hotel_id = ['Valid hotel_id is required'];
    if (!roomTypeId) errors.room_type_id = ['Valid room_type_id is required'];
    if (!roomNumber) errors.room_number = ['Room number is required'];
    if (!Number.isInteger(capacity) || capacity <= 0) {
      errors.capacity = ['Capacity must be an integer greater than zero'];
    }
    if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
      errors.price_per_night = ['Price per night must be greater than zero'];
    }
    if (status !== 'active' && status !== 'inactive') {
      errors.status = ['Status must be active or inactive'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const [hotel] = await db.select().from(hotels).where(eq(hotels.id, hotelId!));
    if (!hotel) return sendError(res, 404, 'Hotel not found');

    const [rt] = await db
      .select()
      .from(roomTypes)
      .where(eq(roomTypes.id, roomTypeId!));
    if (!rt) return sendError(res, 404, 'Room type not found');

    if (hotelId !== existing.hotelId || roomNumber !== existing.roomNumber) {
      const dup = await db
        .select()
        .from(rooms)
        .where(and(eq(rooms.hotelId, hotelId!), eq(rooms.roomNumber, roomNumber)));
      if (dup.length > 0 && dup[0].id !== id) {
        return sendError(res, 409, 'Room number already exists in this hotel');
      }
    }

    const [updated] = await db
      .update(rooms)
      .set({
        hotelId: hotelId!,
        roomTypeId: roomTypeId!,
        roomNumber,
        capacity,
        pricePerNight: pricePerNight.toFixed(2),
        description,
        imageUrl,
        status,
        updatedAt: new Date(),
      })
      .where(eq(rooms.id, id))
      .returning();

    return sendSuccess(
      res,
      200,
      'Room updated successfully',
      serializeRoom({ room: updated, hotel, roomType: rt })
    );
  } catch (err) {
    console.error('Update room error:', err);
    return sendError(res, 500, 'Failed to update room');
  }
});

// DELETE /api/v1/rooms/:id (Admin only)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid room ID');

    const [existing] = await db.select().from(rooms).where(eq(rooms.id, id));
    if (!existing) return sendError(res, 404, 'Room not found');

    const [{ value: bookingCount }] = await db
      .select({ value: count() })
      .from(bookings)
      .where(eq(bookings.roomId, id));

    if (Number(bookingCount) > 0) {
      return sendError(
        res,
        409,
        'Cannot delete room because it has existing reservation history'
      );
    }

    await db.delete(rooms).where(eq(rooms.id, id));
    return sendSuccess(res, 200, 'Room deleted successfully', { id });
  } catch (err) {
    console.error('Delete room error:', err);
    return sendError(res, 500, 'Failed to delete room');
  }
});

export default router;
