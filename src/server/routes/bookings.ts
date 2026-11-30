import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import {
  bookings,
  hotels,
  payments,
  roomTypes,
  rooms,
  users,
} from '../../db/schema.ts';
import {
  calculateBookingTotal,
  canCancelBooking,
  doesBookingBlockDates,
  generateReference,
  validateBookingDates,
} from '../../utils/bookingRules.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from '../middleware/auth.ts';
import {
  parsePagination,
  parsePositiveInt,
  sendError,
  sendSuccess,
} from '../utils/response.ts';

const router = Router();

function serializeBooking(row: {
  booking: typeof bookings.$inferSelect;
  room: typeof rooms.$inferSelect;
  hotel: typeof hotels.$inferSelect;
  roomType: typeof roomTypes.$inferSelect;
  customer: typeof users.$inferSelect;
  payment?: typeof payments.$inferSelect | null;
}) {
  return {
    id: row.booking.id,
    booking_reference: row.booking.bookingReference,
    user_id: row.booking.userId,
    customer_name: row.customer.name,
    customer_email: row.customer.email,
    room_id: row.booking.roomId,
    room_number: row.room.roomNumber,
    room_type_name: row.roomType.name,
    hotel_id: row.hotel.id,
    hotel_name: row.hotel.name,
    hotel_city: row.hotel.city,
    check_in: row.booking.checkIn,
    check_out: row.booking.checkOut,
    guests: row.booking.guests,
    nights: row.booking.nights,
    price_per_night: Number(row.booking.pricePerNight),
    total_price: Number(row.booking.totalPrice),
    status: row.booking.status,
    special_requests: row.booking.specialRequests,
    latest_payment: row.payment
      ? {
          id: row.payment.id,
          payment_reference: row.payment.paymentReference,
          amount: Number(row.payment.amount),
          payment_method: row.payment.paymentMethod,
          status: row.payment.status,
          paid_at: row.payment.paidAt,
        }
      : null,
    created_at: row.booking.createdAt,
    updated_at: row.booking.updatedAt,
  };
}

// POST /api/v1/bookings
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const roomId = parsePositiveInt(req.body?.room_id);
    const checkIn =
      typeof req.body?.check_in === 'string' ? req.body.check_in.trim() : '';
    const checkOut =
      typeof req.body?.check_out === 'string' ? req.body.check_out.trim() : '';
    const guests = Number(req.body?.guests);
    const specialRequests =
      typeof req.body?.special_requests === 'string'
        ? req.body.special_requests.trim()
        : '';

    const dateCheck = validateBookingDates(checkIn, checkOut);
    const errors: Record<string, string[]> = { ...dateCheck.errors };
    if (!roomId) errors.room_id = ['Valid room_id is required'];
    if (!Number.isInteger(guests) || guests <= 0) {
      errors.guests = ['Guests must be a positive integer'];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const result = await db.transaction(async (tx) => {
      // Lock the room row to prevent concurrent double-booking race conditions
      const lockedRoomRows = await tx
        .select()
        .from(rooms)
        .where(eq(rooms.id, roomId!))
        .for('update');

      if (lockedRoomRows.length === 0) {
        return { kind: 'not_found' as const, message: 'Room not found' };
      }
      const room = lockedRoomRows[0];

      const [hotel] = await tx
        .select()
        .from(hotels)
        .where(eq(hotels.id, room.hotelId));
      const [roomType] = await tx
        .select()
        .from(roomTypes)
        .where(eq(roomTypes.id, room.roomTypeId));

      if (!hotel || hotel.status !== 'active') {
        return {
          kind: 'unprocessable' as const,
          message: 'Inactive hotel cannot accept new bookings',
        };
      }
      if (room.status !== 'active') {
        return {
          kind: 'unprocessable' as const,
          message: 'Inactive room cannot be booked',
        };
      }
      if (guests > room.capacity) {
        return {
          kind: 'validation' as const,
          message: 'Validation failed',
          errors: {
            guests: [`Guest count (${guests}) exceeds room capacity (${room.capacity})`],
          },
        };
      }

      const existingBookings = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.roomId, room.id));

      const hasConflict = existingBookings.some((b) =>
        doesBookingBlockDates(b, checkIn, checkOut)
      );
      if (hasConflict) {
        return {
          kind: 'conflict' as const,
          message: 'Room is already booked for the selected dates',
        };
      }

      const pricePerNight = Number(room.pricePerNight);
      const totalPrice = calculateBookingTotal(pricePerNight, dateCheck.nights);
      const bookingReference = generateReference('BK');

      const [created] = await tx
        .insert(bookings)
        .values({
          bookingReference,
          userId: req.user!.id,
          roomId: room.id,
          checkIn,
          checkOut,
          guests,
          nights: dateCheck.nights,
          pricePerNight: pricePerNight.toFixed(2),
          totalPrice: totalPrice.toFixed(2),
          status: 'pending',
          specialRequests,
        })
        .returning();

      const [customer] = await tx
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id));

      return {
        kind: 'created' as const,
        data: serializeBooking({
          booking: created,
          room,
          hotel,
          roomType,
          customer,
          payment: null,
        }),
      };
    });

    if (result.kind === 'not_found') return sendError(res, 404, result.message);
    if (result.kind === 'unprocessable') return sendError(res, 400, result.message);
    if (result.kind === 'validation') {
      return sendError(res, 422, result.message, result.errors);
    }
    if (result.kind === 'conflict') return sendError(res, 409, result.message);

    return sendSuccess(res, 201, 'Booking created successfully', result.data);
  } catch (err) {
    console.error('Create booking error:', err);
    return sendError(res, 500, 'Failed to create booking');
  }
});

// GET /api/v1/bookings
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query as Record<string, unknown>
    );
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions = [];
    if (req.user!.role !== 'admin') {
      conditions.push(eq(bookings.userId, req.user!.id));
    }
    if (
      status === 'pending' ||
      status === 'confirmed' ||
      status === 'cancelled' ||
      status === 'completed'
    ) {
      conditions.push(eq(bookings.status, status));
    }
    if (search) {
      conditions.push(
        or(
          ilike(bookings.bookingReference, `%${search}%`),
          ilike(hotels.name, `%${search}%`),
          ilike(users.name, `%${search}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(bookings)
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(whereClause);

    const rows = await db
      .select({
        booking: bookings,
        room: rooms,
        hotel: hotels,
        roomType: roomTypes,
        customer: users,
      })
      .from(bookings)
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(whereClause)
      .orderBy(desc(bookings.createdAt))
      .limit(limit)
      .offset(offset);

    const allPayments = await db
      .select()
      .from(payments)
      .orderBy(desc(payments.createdAt));
    const latestPaymentMap = new Map<number, typeof payments.$inferSelect>();
    for (const p of allPayments) {
      if (!latestPaymentMap.has(p.bookingId)) {
        latestPaymentMap.set(p.bookingId, p);
      }
    }

    return sendSuccess(
      res,
      200,
      'Bookings retrieved successfully',
      rows.map((r) =>
        serializeBooking({
          ...r,
          payment: latestPaymentMap.get(r.booking.id) || null,
        })
      ),
      {
        page,
        limit,
        total: Number(total),
        total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
      }
    );
  } catch (err) {
    console.error('List bookings error:', err);
    return sendError(res, 500, 'Failed to retrieve bookings');
  }
});

// GET /api/v1/bookings/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid booking ID');

    const rows = await db
      .select({
        booking: bookings,
        room: rooms,
        hotel: hotels,
        roomType: roomTypes,
        customer: users,
      })
      .from(bookings)
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .innerJoin(roomTypes, eq(rooms.roomTypeId, roomTypes.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(eq(bookings.id, id));

    if (rows.length === 0) return sendError(res, 404, 'Booking not found');
    const row = rows[0];

    if (req.user!.role !== 'admin' && row.booking.userId !== req.user!.id) {
      return sendError(res, 403, 'Forbidden: Cannot view another customer booking');
    }

    const bookingPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.bookingId, id))
      .orderBy(desc(payments.createdAt));

    return sendSuccess(res, 200, 'Booking retrieved successfully', {
      ...serializeBooking({
        ...row,
        payment: bookingPayments[0] || null,
      }),
      payments: bookingPayments.map((p) => ({
        id: p.id,
        payment_reference: p.paymentReference,
        amount: Number(p.amount),
        payment_method: p.paymentMethod,
        status: p.status,
        paid_at: p.paidAt,
        created_at: p.createdAt,
      })),
    });
  } catch (err) {
    console.error('Get booking error:', err);
    return sendError(res, 500, 'Failed to retrieve booking');
  }
});

// PATCH /api/v1/bookings/:id
router.patch('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid booking ID');

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, id))
        .for('update');
      if (!existing) return { kind: 'not_found' as const, message: 'Booking not found' };

      if (req.user!.role !== 'admin' && existing.userId !== req.user!.id) {
        return {
          kind: 'forbidden' as const,
          message: 'Forbidden: Cannot modify another customer booking',
        };
      }
      if (existing.status === 'cancelled' || existing.status === 'completed') {
        return {
          kind: 'bad_request' as const,
          message: `Cannot update a ${existing.status} booking`,
        };
      }

      const [room] = await tx
        .select()
        .from(rooms)
        .where(eq(rooms.id, existing.roomId))
        .for('update');
      const [hotel] = await tx
        .select()
        .from(hotels)
        .where(eq(hotels.id, room.hotelId));
      const [roomType] = await tx
        .select()
        .from(roomTypes)
        .where(eq(roomTypes.id, room.roomTypeId));
      const [customer] = await tx
        .select()
        .from(users)
        .where(eq(users.id, existing.userId));

      const checkIn =
        req.body?.check_in !== undefined
          ? String(req.body.check_in).trim()
          : existing.checkIn;
      const checkOut =
        req.body?.check_out !== undefined
          ? String(req.body.check_out).trim()
          : existing.checkOut;
      const guests =
        req.body?.guests !== undefined ? Number(req.body.guests) : existing.guests;
      const specialRequests =
        req.body?.special_requests !== undefined
          ? String(req.body.special_requests).trim()
          : existing.specialRequests;

      const dateCheck = validateBookingDates(checkIn, checkOut);
      const errors: Record<string, string[]> = { ...dateCheck.errors };
      if (!Number.isInteger(guests) || guests <= 0) {
        errors.guests = ['Guests must be a positive integer'];
      } else if (guests > room.capacity) {
        errors.guests = [
          `Guest count (${guests}) exceeds room capacity (${room.capacity})`,
        ];
      }
      if (Object.keys(errors).length > 0) {
        return { kind: 'validation' as const, message: 'Validation failed', errors };
      }

      const otherBookings = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.roomId, room.id));
      const hasConflict = otherBookings
        .filter((b) => b.id !== existing.id)
        .some((b) => doesBookingBlockDates(b, checkIn, checkOut));

      if (hasConflict) {
        return {
          kind: 'conflict' as const,
          message: 'Room is unavailable for the updated dates',
        };
      }

      const pricePerNight = Number(existing.pricePerNight);
      const totalPrice = calculateBookingTotal(pricePerNight, dateCheck.nights);

      const [updated] = await tx
        .update(bookings)
        .set({
          checkIn,
          checkOut,
          guests,
          nights: dateCheck.nights,
          totalPrice: totalPrice.toFixed(2),
          specialRequests,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, id))
        .returning();

      return {
        kind: 'ok' as const,
        data: serializeBooking({
          booking: updated,
          room,
          hotel,
          roomType,
          customer,
        }),
      };
    });

    if (result.kind === 'not_found') return sendError(res, 404, result.message);
    if (result.kind === 'forbidden') return sendError(res, 403, result.message);
    if (result.kind === 'bad_request') return sendError(res, 400, result.message);
    if (result.kind === 'validation') {
      return sendError(res, 422, result.message, result.errors);
    }
    if (result.kind === 'conflict') return sendError(res, 409, result.message);

    return sendSuccess(res, 200, 'Booking updated successfully', result.data);
  } catch (err) {
    console.error('Update booking error:', err);
    return sendError(res, 500, 'Failed to update booking');
  }
});

// PATCH /api/v1/bookings/:id/cancel
router.patch('/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid booking ID');

    const [existing] = await db.select().from(bookings).where(eq(bookings.id, id));
    if (!existing) return sendError(res, 404, 'Booking not found');

    if (req.user!.role !== 'admin' && existing.userId !== req.user!.id) {
      return sendError(res, 403, 'Forbidden: Cannot cancel another customer booking');
    }

    const check = canCancelBooking(existing.status);
    if (!check.allowed) {
      return sendError(res, 400, check.reason || 'Booking cannot be cancelled');
    }

    const [updated] = await db
      .update(bookings)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();

    return sendSuccess(res, 200, 'Booking cancelled successfully', {
      id: updated.id,
      booking_reference: updated.bookingReference,
      status: updated.status,
      updated_at: updated.updatedAt,
    });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return sendError(res, 500, 'Failed to cancel booking');
  }
});

// PATCH /api/v1/bookings/:id/status (Admin only)
router.patch(
  '/:id/status',
  requireAuth,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return sendError(res, 400, 'Invalid booking ID');

      const status =
        typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
      if (
        status !== 'pending' &&
        status !== 'confirmed' &&
        status !== 'cancelled' &&
        status !== 'completed'
      ) {
        return sendError(res, 422, 'Validation failed', {
          status: ['Status must be pending, confirmed, cancelled, or completed'],
        });
      }

      const [existing] = await db.select().from(bookings).where(eq(bookings.id, id));
      if (!existing) return sendError(res, 404, 'Booking not found');

      const [updated] = await db
        .update(bookings)
        .set({ status, updatedAt: new Date() })
        .where(eq(bookings.id, id))
        .returning();

      return sendSuccess(res, 200, 'Booking status updated successfully', {
        id: updated.id,
        booking_reference: updated.bookingReference,
        status: updated.status,
        updated_at: updated.updatedAt,
      });
    } catch (err) {
      console.error('Update booking status error:', err);
      return sendError(res, 500, 'Failed to update booking status');
    }
  }
);

// GET /api/v1/bookings/:id/payment
router.get('/:id/payment', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid booking ID');

    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    if (!booking) return sendError(res, 404, 'Booking not found');

    if (req.user!.role !== 'admin' && booking.userId !== req.user!.id) {
      return sendError(res, 403, 'Forbidden: Cannot view another customer payment');
    }

    const bookingPayments = await db
      .select()
      .from(payments)
      .where(eq(payments.bookingId, id))
      .orderBy(desc(payments.createdAt));

    return sendSuccess(
      res,
      200,
      'Booking payments retrieved successfully',
      bookingPayments.map((p) => ({
        id: p.id,
        booking_id: p.bookingId,
        payment_reference: p.paymentReference,
        amount: Number(p.amount),
        payment_method: p.paymentMethod,
        status: p.status,
        paid_at: p.paidAt,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      }))
    );
  } catch (err) {
    console.error('Get booking payment error:', err);
    return sendError(res, 500, 'Failed to retrieve booking payments');
  }
});

export default router;
