import { and, count, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { bookings, hotels, payments, rooms, users } from '../../db/schema.ts';
import { canPayBooking, generateReference } from '../../utils/bookingRules.ts';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import {
  parsePagination,
  parsePositiveInt,
  sendError,
  sendSuccess,
} from '../utils/response.ts';

const router = Router();
const VALID_METHODS = new Set(['bank_transfer', 'credit_card', 'e_wallet']);

function serializePayment(row: {
  payment: typeof payments.$inferSelect;
  booking: typeof bookings.$inferSelect;
  customer: typeof users.$inferSelect;
  hotel: typeof hotels.$inferSelect;
  room: typeof rooms.$inferSelect;
}) {
  return {
    id: row.payment.id,
    booking_id: row.payment.bookingId,
    booking_reference: row.booking.bookingReference,
    booking_status: row.booking.status,
    customer_id: row.customer.id,
    customer_name: row.customer.name,
    customer_email: row.customer.email,
    hotel_name: row.hotel.name,
    room_number: row.room.roomNumber,
    payment_reference: row.payment.paymentReference,
    amount: Number(row.payment.amount),
    payment_method: row.payment.paymentMethod,
    status: row.payment.status,
    paid_at: row.payment.paidAt,
    created_at: row.payment.createdAt,
    updated_at: row.payment.updatedAt,
  };
}

// POST /api/v1/payments
router.post('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = parsePositiveInt(req.body?.booking_id);
    const paymentMethod =
      typeof req.body?.payment_method === 'string'
        ? req.body.payment_method.trim().toLowerCase()
        : '';
    const requestedAmount =
      req.body?.amount !== undefined ? Number(req.body.amount) : undefined;

    const errors: Record<string, string[]> = {};
    if (!bookingId) errors.booking_id = ['Valid booking_id is required'];
    if (!VALID_METHODS.has(paymentMethod)) {
      errors.payment_method = [
        'payment_method must be bank_transfer, credit_card, or e_wallet',
      ];
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 422, 'Validation failed', errors);
    }

    const result = await db.transaction(async (tx) => {
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, bookingId!))
        .for('update');
      if (!booking) return { kind: 'not_found' as const, message: 'Booking not found' };

      if (req.user!.role !== 'admin' && booking.userId !== req.user!.id) {
        return {
          kind: 'forbidden' as const,
          message: 'Forbidden: Cannot pay for another customer booking',
        };
      }

      const existingPayments = await tx
        .select()
        .from(payments)
        .where(eq(payments.bookingId, booking.id));

      const hasPaid = existingPayments.some((p) => p.status === 'paid');
      const check = canPayBooking(booking.status, hasPaid);
      if (!check.allowed) {
        return {
          kind: 'conflict' as const,
          message: check.reason || 'Booking cannot be paid',
        };
      }

      const bookingTotal = Number(booking.totalPrice);
      if (
        requestedAmount !== undefined &&
        Math.abs(requestedAmount - bookingTotal) > 0.01
      ) {
        return {
          kind: 'validation' as const,
          message: 'Validation failed',
          errors: {
            amount: [`Payment amount must match booking total (${bookingTotal.toFixed(2)})`],
          },
        };
      }

      const [created] = await tx
        .insert(payments)
        .values({
          bookingId: booking.id,
          paymentReference: generateReference('PAY'),
          amount: bookingTotal.toFixed(2),
          paymentMethod,
          status: 'pending',
        })
        .returning();

      return { kind: 'created' as const, payment: created, booking };
    });

    if (result.kind === 'not_found') return sendError(res, 404, result.message);
    if (result.kind === 'forbidden') return sendError(res, 403, result.message);
    if (result.kind === 'conflict') return sendError(res, 409, result.message);
    if (result.kind === 'validation') {
      return sendError(res, 422, result.message, result.errors);
    }

    return sendSuccess(res, 201, 'Payment record created successfully', {
      id: result.payment.id,
      booking_id: result.payment.bookingId,
      booking_reference: result.booking.bookingReference,
      payment_reference: result.payment.paymentReference,
      amount: Number(result.payment.amount),
      payment_method: result.payment.paymentMethod,
      status: result.payment.status,
      paid_at: result.payment.paidAt,
      created_at: result.payment.createdAt,
    });
  } catch (err) {
    console.error('Create payment error:', err);
    return sendError(res, 500, 'Failed to create payment');
  }
});

// POST /api/v1/payments/:id/process
router.post('/:id/process', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid payment ID');

    const outcome =
      typeof req.body?.outcome === 'string'
        ? req.body.outcome.trim().toLowerCase()
        : 'success';

    if (outcome !== 'success' && outcome !== 'failed' && outcome !== 'refund') {
      return sendError(res, 422, 'Validation failed', {
        outcome: ['outcome must be success, failed, or refund'],
      });
    }

    const result = await db.transaction(async (tx) => {
      const [payment] = await tx
        .select()
        .from(payments)
        .where(eq(payments.id, id))
        .for('update');
      if (!payment) return { kind: 'not_found' as const, message: 'Payment not found' };

      const [booking] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.id, payment.bookingId))
        .for('update');
      if (!booking) return { kind: 'not_found' as const, message: 'Booking not found' };

      if (req.user!.role !== 'admin' && booking.userId !== req.user!.id) {
        return {
          kind: 'forbidden' as const,
          message: 'Forbidden: Cannot process another customer payment',
        };
      }

      if (outcome === 'refund') {
        if (req.user!.role !== 'admin') {
          return {
            kind: 'forbidden' as const,
            message: 'Only administrators can issue refunds',
          };
        }
        if (payment.status !== 'paid') {
          return {
            kind: 'conflict' as const,
            message: 'Only paid transactions can be refunded',
          };
        }
        const [refunded] = await tx
          .update(payments)
          .set({ status: 'refunded', updatedAt: new Date() })
          .where(eq(payments.id, id))
          .returning();
        const [cancelledBooking] = await tx
          .update(bookings)
          .set({ status: 'cancelled', updatedAt: new Date() })
          .where(eq(bookings.id, booking.id))
          .returning();
        return { kind: 'ok' as const, payment: refunded, booking: cancelledBooking };
      }

      if (payment.status === 'paid') {
        return {
          kind: 'conflict' as const,
          message: 'Payment has already been completed and cannot be reprocessed',
        };
      }
      if (booking.status === 'cancelled' || booking.status === 'completed') {
        return {
          kind: 'conflict' as const,
          message: `Cannot process payment for a ${booking.status} booking`,
        };
      }

      const otherPayments = await tx
        .select()
        .from(payments)
        .where(eq(payments.bookingId, booking.id));
      if (otherPayments.some((p) => p.status === 'paid')) {
        return {
          kind: 'conflict' as const,
          message: 'Booking already has a successful payment',
        };
      }

      if (outcome === 'success') {
        const now = new Date();
        const [paidPayment] = await tx
          .update(payments)
          .set({
            status: 'paid',
            paidAt: now,
            updatedAt: now,
          })
          .where(eq(payments.id, id))
          .returning();

        const [confirmedBooking] = await tx
          .update(bookings)
          .set({
            status: 'confirmed',
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id))
          .returning();

        return {
          kind: 'ok' as const,
          payment: paidPayment,
          booking: confirmedBooking,
        };
      }

      // Simulated failed payment: does NOT confirm booking
      const [failedPayment] = await tx
        .update(payments)
        .set({
          status: 'failed',
          updatedAt: new Date(),
        })
        .where(eq(payments.id, id))
        .returning();

      return { kind: 'ok' as const, payment: failedPayment, booking };
    });

    if (result.kind === 'not_found') return sendError(res, 404, result.message);
    if (result.kind === 'forbidden') return sendError(res, 403, result.message);
    if (result.kind === 'conflict') return sendError(res, 409, result.message);

    const msg =
      result.payment.status === 'paid'
        ? 'Payment processed successfully and booking confirmed'
        : result.payment.status === 'refunded'
          ? 'Payment refunded successfully'
          : 'Simulated payment failed; booking remains unchanged';

    return sendSuccess(res, 200, msg, {
      id: result.payment.id,
      booking_id: result.payment.bookingId,
      booking_reference: result.booking.bookingReference,
      booking_status: result.booking.status,
      payment_reference: result.payment.paymentReference,
      amount: Number(result.payment.amount),
      payment_method: result.payment.paymentMethod,
      status: result.payment.status,
      paid_at: result.payment.paidAt,
      updated_at: result.payment.updatedAt,
    });
  } catch (err) {
    console.error('Process payment error:', err);
    return sendError(res, 500, 'Failed to process payment');
  }
});

// GET /api/v1/payments
router.get('/', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { page, limit, offset } = parsePagination(
      req.query as Record<string, unknown>
    );
    const status =
      typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
    const method =
      typeof req.query.payment_method === 'string'
        ? req.query.payment_method.trim().toLowerCase()
        : '';

    const conditions = [];
    if (req.user!.role !== 'admin') {
      conditions.push(eq(bookings.userId, req.user!.id));
    }
    if (
      status === 'pending' ||
      status === 'paid' ||
      status === 'failed' ||
      status === 'refunded'
    ) {
      conditions.push(eq(payments.status, status));
    }
    if (VALID_METHODS.has(method)) {
      conditions.push(eq(payments.paymentMethod, method));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(payments)
      .innerJoin(bookings, eq(payments.bookingId, bookings.id))
      .where(whereClause);

    const rows = await db
      .select({
        payment: payments,
        booking: bookings,
        customer: users,
        room: rooms,
        hotel: hotels,
      })
      .from(payments)
      .innerJoin(bookings, eq(payments.bookingId, bookings.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .where(whereClause)
      .orderBy(desc(payments.createdAt))
      .limit(limit)
      .offset(offset);

    return sendSuccess(
      res,
      200,
      'Payments retrieved successfully',
      rows.map(serializePayment),
      {
        page,
        limit,
        total: Number(total),
        total_pages: Math.max(1, Math.ceil(Number(total) / limit)),
      }
    );
  } catch (err) {
    console.error('List payments error:', err);
    return sendError(res, 500, 'Failed to retrieve payments');
  }
});

// GET /api/v1/payments/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return sendError(res, 400, 'Invalid payment ID');

    const rows = await db
      .select({
        payment: payments,
        booking: bookings,
        customer: users,
        room: rooms,
        hotel: hotels,
      })
      .from(payments)
      .innerJoin(bookings, eq(payments.bookingId, bookings.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .innerJoin(rooms, eq(bookings.roomId, rooms.id))
      .innerJoin(hotels, eq(rooms.hotelId, hotels.id))
      .where(eq(payments.id, id));

    if (rows.length === 0) return sendError(res, 404, 'Payment not found');
    const row = rows[0];

    if (req.user!.role !== 'admin' && row.booking.userId !== req.user!.id) {
      return sendError(res, 403, 'Forbidden: Cannot view another customer payment');
    }

    return sendSuccess(
      res,
      200,
      'Payment retrieved successfully',
      serializePayment(row)
    );
  } catch (err) {
    console.error('Get payment error:', err);
    return sendError(res, 500, 'Failed to retrieve payment');
  }
});

export default router;
