export interface DateValidationResult {
  valid: boolean;
  nights: number;
  errors: Record<string, string[]>;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDate(dateStr: string): Date | null {
  if (!ISO_DATE_RE.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function getTodayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * Validates check-in and check-out dates against PRD Section 5.6 & 5.7 rules:
 * - Both must be valid YYYY-MM-DD dates.
 * - Check-in date must be strictly greater than today's date (future date).
 * - Check-out date must be strictly greater than check-in date.
 */
export function validateBookingDates(
  checkIn: string,
  checkOut: string,
  now: Date = new Date()
): DateValidationResult {
  const errors: Record<string, string[]> = {};
  const checkInDate = parseIsoDate(checkIn);
  const checkOutDate = parseIsoDate(checkOut);
  const todayIso = getTodayIsoDate(now);

  if (!checkInDate) {
    errors.check_in = ['Check-in date must be a valid YYYY-MM-DD date'];
  } else if (checkIn <= todayIso) {
    errors.check_in = ['Check-in date must be in the future'];
  }

  if (!checkOutDate) {
    errors.check_out = ['Check-out date must be a valid YYYY-MM-DD date'];
  } else if (checkInDate && checkOut <= checkIn) {
    errors.check_out = ['Check-out date must be after check-in date'];
  }

  if (Object.keys(errors).length > 0 || !checkInDate || !checkOutDate) {
    return { valid: false, nights: 0, errors };
  }

  const diffMs = checkOutDate.getTime() - checkInDate.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (nights <= 0) {
    return {
      valid: false,
      nights: 0,
      errors: { check_out: ['Stay must be at least 1 night'] },
    };
  }

  return { valid: true, nights, errors: {} };
}

/**
 * Computes Total Price = Price Per Night * Number of Nights, rounded to 2 decimals.
 */
export function calculateBookingTotal(pricePerNight: number, nights: number): number {
  if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
    throw new Error('Price per night must be greater than zero');
  }
  if (!Number.isInteger(nights) || nights <= 0) {
    throw new Error('Number of nights must be a positive integer');
  }
  return Math.round(pricePerNight * nights * 100) / 100;
}

/**
 * Checks if two date intervals [aStart, aEnd) and [bStart, bEnd) overlap.
 * Same-day turnover (aEnd === bStart or bEnd === aStart) does NOT conflict.
 */
export function doDateRangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Determines whether an existing booking blocks availability for a requested period.
 * Per PRD Section 5.6:
 * - 'cancelled' bookings do NOT block availability.
 * - 'completed' bookings do NOT block future non-overlapping periods (and naturally won't block future dates, plus status check ensures historical completed records don't block).
 * - 'confirmed' and 'pending' active reservations block overlapping periods.
 */
export function doesBookingBlockDates(
  booking: { status: string; checkIn: string; checkOut: string },
  requestedCheckIn: string,
  requestedCheckOut: string
): boolean {
  const status = booking.status.toLowerCase();
  if (status === 'cancelled' || status === 'completed') {
    return false;
  }
  return doDateRangesOverlap(
    booking.checkIn,
    booking.checkOut,
    requestedCheckIn,
    requestedCheckOut
  );
}

export function canCancelBooking(status: string): { allowed: boolean; reason?: string } {
  const normalized = status.toLowerCase();
  if (normalized === 'cancelled') {
    return { allowed: false, reason: 'Booking is already cancelled' };
  }
  if (normalized === 'completed') {
    return { allowed: false, reason: 'Completed bookings cannot be cancelled' };
  }
  return { allowed: true };
}

export function canPayBooking(
  bookingStatus: string,
  existingPaidPaymentExists: boolean
): { allowed: boolean; reason?: string } {
  const normalized = bookingStatus.toLowerCase();
  if (normalized === 'cancelled') {
    return { allowed: false, reason: 'Cancelled bookings cannot be paid' };
  }
  if (normalized === 'completed') {
    return { allowed: false, reason: 'Completed bookings cannot be paid' };
  }
  if (existingPaidPaymentExists) {
    return { allowed: false, reason: 'Booking has already been paid' };
  }
  return { allowed: true };
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function generateReference(prefix: 'BK' | 'PAY', sequenceHint?: number): string {
  const year = new Date().getUTCFullYear();
  const suffix =
    sequenceHint !== undefined
      ? String(sequenceHint).padStart(6, '0')
      : `${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
  return `${prefix}-${year}-${suffix}`;
}
