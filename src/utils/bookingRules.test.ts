import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateBookingDates,
  calculateBookingTotal,
  doDateRangesOverlap,
  doesBookingBlockDates,
  canCancelBooking,
  canPayBooking,
} from './bookingRules';

const FIXED_NOW = new Date('2026-11-29T10:00:00Z');

test('validateBookingDates rejects past or today check-in dates', () => {
  const past = validateBookingDates('2026-11-28', '2026-11-30', FIXED_NOW);
  assert.equal(past.valid, false);
  assert.ok(past.errors.check_in);

  const today = validateBookingDates('2026-11-29', '2026-12-01', FIXED_NOW);
  assert.equal(today.valid, false);
  assert.ok(today.errors.check_in);
});

test('validateBookingDates rejects check-out on or before check-in', () => {
  const sameDay = validateBookingDates('2026-12-05', '2026-12-05', FIXED_NOW);
  assert.equal(sameDay.valid, false);
  assert.ok(sameDay.errors.check_out);

  const inverted = validateBookingDates('2026-12-06', '2026-12-04', FIXED_NOW);
  assert.equal(inverted.valid, false);
  assert.ok(inverted.errors.check_out);
});

test('validateBookingDates calculates exact nights for valid future stay', () => {
  const valid = validateBookingDates('2026-12-10', '2026-12-14', FIXED_NOW);
  assert.equal(valid.valid, true);
  assert.equal(valid.nights, 4);
  assert.deepEqual(valid.errors, {});
});

test('calculateBookingTotal computes price_per_night * nights accurately', () => {
  assert.equal(calculateBookingTotal(245.5, 3), 736.5);
  assert.equal(calculateBookingTotal(199.99, 2), 399.98);
  assert.throws(() => calculateBookingTotal(0, 2));
  assert.throws(() => calculateBookingTotal(100, 0));
});

test('doDateRangesOverlap allows back-to-back turnover and catches conflicts', () => {
  // Back-to-back check-out on Dec 10 and check-in on Dec 10 should not overlap
  assert.equal(doDateRangesOverlap('2026-12-05', '2026-12-10', '2026-12-10', '2026-12-12'), false);
  assert.equal(doDateRangesOverlap('2026-12-10', '2026-12-12', '2026-12-05', '2026-12-10'), false);

  // Overlapping ranges
  assert.equal(doDateRangesOverlap('2026-12-05', '2026-12-10', '2026-12-09', '2026-12-12'), true);
  assert.equal(doDateRangesOverlap('2026-12-05', '2026-12-10', '2026-12-06', '2026-12-08'), true);
});

test('doesBookingBlockDates ignores cancelled and completed bookings', () => {
  assert.equal(
    doesBookingBlockDates(
      { status: 'cancelled', checkIn: '2026-12-05', checkOut: '2026-12-10' },
      '2026-12-06',
      '2026-12-08'
    ),
    false
  );
  assert.equal(
    doesBookingBlockDates(
      { status: 'completed', checkIn: '2026-12-05', checkOut: '2026-12-10' },
      '2026-12-06',
      '2026-12-08'
    ),
    false
  );
  assert.equal(
    doesBookingBlockDates(
      { status: 'confirmed', checkIn: '2026-12-05', checkOut: '2026-12-10' },
      '2026-12-06',
      '2026-12-08'
    ),
    true
  );
  assert.equal(
    doesBookingBlockDates(
      { status: 'pending', checkIn: '2026-12-05', checkOut: '2026-12-10' },
      '2026-12-09',
      '2026-12-12'
    ),
    true
  );
});

test('canCancelBooking and canPayBooking enforce state machine rules', () => {
  assert.equal(canCancelBooking('pending').allowed, true);
  assert.equal(canCancelBooking('confirmed').allowed, true);
  assert.equal(canCancelBooking('cancelled').allowed, false);
  assert.equal(canCancelBooking('completed').allowed, false);

  assert.equal(canPayBooking('pending', false).allowed, true);
  assert.equal(canPayBooking('confirmed', false).allowed, true);
  assert.equal(canPayBooking('confirmed', true).allowed, false);
  assert.equal(canPayBooking('cancelled', false).allowed, false);
  assert.equal(canPayBooking('completed', false).allowed, false);
});
