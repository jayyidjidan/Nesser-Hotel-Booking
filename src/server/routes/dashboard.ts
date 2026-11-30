import { and, count, eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/index.ts';
import { bookings, hotels, payments, rooms, users } from '../../db/schema.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';
import { sendError, sendSuccess } from '../utils/response.ts';

const router = Router();

// GET /api/v1/dashboard/summary (Admin only)
router.get('/summary', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [{ value: totalCustomers }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'customer'));

    const [{ value: activeCustomers }] = await db
      .select({ value: count() })
      .from(users)
      .where(and(eq(users.role, 'customer'), eq(users.status, 'active')));

    const [{ value: totalHotels }] = await db.select({ value: count() }).from(hotels);
    const [{ value: activeHotels }] = await db
      .select({ value: count() })
      .from(hotels)
      .where(eq(hotels.status, 'active'));

    const [{ value: totalRooms }] = await db.select({ value: count() }).from(rooms);
    const [{ value: activeRooms }] = await db
      .select({ value: count() })
      .from(rooms)
      .where(eq(rooms.status, 'active'));

    const [{ value: totalBookings }] = await db
      .select({ value: count() })
      .from(bookings);
    const [{ value: pendingBookings }] = await db
      .select({ value: count() })
      .from(bookings)
      .where(eq(bookings.status, 'pending'));
    const [{ value: confirmedBookings }] = await db
      .select({ value: count() })
      .from(bookings)
      .where(eq(bookings.status, 'confirmed'));
    const [{ value: cancelledBookings }] = await db
      .select({ value: count() })
      .from(bookings)
      .where(eq(bookings.status, 'cancelled'));
    const [{ value: completedBookings }] = await db
      .select({ value: count() })
      .from(bookings)
      .where(eq(bookings.status, 'completed'));

    const [paidStats] = await db
      .select({
        totalSuccessfulPayments: count(),
        totalRevenue: sql<string>`COALESCE(SUM(${payments.amount}), 0)`,
      })
      .from(payments)
      .where(eq(payments.status, 'paid'));

    return sendSuccess(res, 200, 'Dashboard summary retrieved successfully', {
      total_customers: Number(totalCustomers),
      active_customers: Number(activeCustomers),
      total_hotels: Number(totalHotels),
      active_hotels: Number(activeHotels),
      total_rooms: Number(totalRooms),
      active_rooms: Number(activeRooms),
      total_bookings: Number(totalBookings),
      pending_bookings: Number(pendingBookings),
      confirmed_bookings: Number(confirmedBookings),
      cancelled_bookings: Number(cancelledBookings),
      completed_bookings: Number(completedBookings),
      total_successful_payments: Number(paidStats?.totalSuccessfulPayments || 0),
      total_revenue: Number(paidStats?.totalRevenue || 0),
    });
  } catch (err) {
    console.error('Dashboard summary error:', err);
    return sendError(res, 500, 'Failed to retrieve dashboard summary');
  }
});

export default router;
