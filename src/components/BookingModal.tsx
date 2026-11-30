import React, { useMemo, useState } from 'react';
import { CheckCircle2, CreditCard, X, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type {
  ApiResponse,
  Booking,
  PaymentMethod,
  PaymentSummary,
  Room,
} from '../types';
import {
  calculateBookingTotal,
  formatCurrency,
  validateBookingDates,
} from '../utils/bookingRules';
import { ResilientImage } from './ResilientImage';

interface BookingModalProps {
  room: Room | null;
  initialDates?: { checkIn: string; checkOut: string; guests: number };
  existingBookingForPayment?: Booking | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  room,
  initialDates,
  existingBookingForPayment,
  onClose,
  onSuccess,
}) => {
  const { user, loginWithEmail, registerCustomer } = useAuth();

  const [step, setStep] = useState<'book' | 'payment' | 'done'>(
    existingBookingForPayment ? 'payment' : 'book'
  );

  // Booking form fields
  const [checkIn, setCheckIn] = useState(initialDates?.checkIn || '');
  const [checkOut, setCheckOut] = useState(initialDates?.checkOut || '');
  const [guests, setGuests] = useState(initialDates?.guests || 1);
  const [specialRequests, setSpecialRequests] = useState('');

  // Inline auth fields when user is not yet signed in
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  // Active created or existing booking
  const [booking, setBooking] = useState<Booking | null>(
    existingBookingForPayment || null
  );

  // Payment fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [paymentResult, setPaymentResult] = useState<PaymentSummary | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const previewSummary = useMemo(() => {
    if (!room || !checkIn || !checkOut) return null;
    const check = validateBookingDates(checkIn, checkOut);
    if (!check.valid) return null;
    return {
      nights: check.nights,
      total: calculateBookingTotal(room.price_per_night, check.nights),
    };
  }, [room, checkIn, checkOut]);

  if (!room && !existingBookingForPayment) return null;

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    try {
      // If user is not authenticated, sign in or register inline first
      if (!user) {
        if (authMode === 'register') {
          await registerCustomer(authName, authEmail, authPassword);
        } else {
          await loginWithEmail(authEmail, authPassword);
        }
      }

      const res = await api.post<ApiResponse<Booking>>('/bookings', {
        room_id: room.id,
        check_in: checkIn,
        check_out: checkOut,
        guests,
        special_requests: specialRequests,
      });

      setBooking(res.data.data);
      setStep('payment');
      onSuccess();
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulatePayment = async (outcome: 'success' | 'failed') => {
    if (!booking) return;
    setSubmitting(true);
    setError(null);
    try {
      const createRes = await api.post<ApiResponse<PaymentSummary>>('/payments', {
        booking_id: booking.id,
        payment_method: paymentMethod,
        amount: booking.total_price,
      });

      const processRes = await api.post<ApiResponse<PaymentSummary>>(
        `/payments/${createRes.data.data.id}/process`,
        { outcome }
      );

      setPaymentResult(processRes.data.data);
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              status:
                processRes.data.data.booking_status ||
                (outcome === 'success' ? 'confirmed' : prev.status),
            }
          : prev
      );
      setStep('done');
      onSuccess();
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="neser-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {step === 'book'
                ? 'Step 1 of 2 · Reservation Details'
                : step === 'payment'
                  ? 'Step 2 of 2 · Payment Checkout'
                  : 'Transaction Summary'}
            </p>
            <h2
              id="booking-modal-title"
              className="neser-display mt-1 text-xl font-bold text-slate-900"
            >
              {step === 'book' && room
                ? `${room.hotel_name} — Room ${room.room_number}`
                : booking
                  ? `Reservation ${booking.booking_reference}`
                  : 'Checkout'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close reservation dialog"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'book' && room && (
          <form onSubmit={handleCreateBooking} className="mt-5 space-y-5">
            <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row">
              <div className="h-24 w-full shrink-0 overflow-hidden rounded-md border border-slate-200 sm:w-36">
                <ResilientImage
                  src={room.image_url}
                  alt={`Room ${room.room_number}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500">
                    {room.room_type_name} · Max {room.capacity} Guests · {room.hotel_city}
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{room.description}</p>
                </div>
                <div className="neser-mono mt-2 text-sm font-semibold text-slate-900">
                  {formatCurrency(room.price_per_night)} / night
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="modal-check-in"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Check-In
                </label>
                <input
                  id="modal-check-in"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="neser-input neser-mono"
                  required
                />
                {fieldErrors.check_in && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.check_in[0]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-check-out"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Check-Out
                </label>
                <input
                  id="modal-check-out"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="neser-input neser-mono"
                  required
                />
                {fieldErrors.check_out && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.check_out[0]}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-guests"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Guests (Max {room.capacity})
                </label>
                <input
                  id="modal-guests"
                  type="number"
                  min={1}
                  max={room.capacity}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="neser-input neser-mono"
                  required
                />
                {fieldErrors.guests && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.guests[0]}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-requests"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Special Requests (Optional)
              </label>
              <textarea
                id="modal-requests"
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Late arrival time, floor preference, or bedding request"
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
              />
            </div>

            {!user && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    Guest Account Required to Reserve
                  </span>
                  <div className="flex items-center gap-1 rounded-md bg-slate-200/70 p-0.5">
                    <button
                      type="button"
                      onClick={() => setAuthMode('register')}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        authMode === 'register'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      New Guest
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`rounded px-2.5 py-1 text-xs font-medium ${
                        authMode === 'login'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Existing Account
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {authMode === 'register' && (
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="inline-auth-name"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Full Name
                      </label>
                      <input
                        id="inline-auth-name"
                        type="text"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        placeholder="Jane Doe"
                        className="neser-input"
                        required
                      />
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="inline-auth-email"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Email Address
                    </label>
                    <input
                      id="inline-auth-email"
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="guest@example.com"
                      className="neser-input"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inline-auth-password"
                      className="mb-1 block text-xs font-medium text-slate-700"
                    >
                      Password (min 8 chars)
                    </label>
                    <input
                      id="inline-auth-password"
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="neser-input"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {previewSummary && (
              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-4 py-3">
                <span className="text-sm text-slate-600">
                  {previewSummary.nights}{' '}
                  {previewSummary.nights === 1 ? 'night' : 'nights'} ×{' '}
                  <span className="neser-mono">
                    {formatCurrency(room.price_per_night)}
                  </span>
                </span>
                <span className="neser-mono text-base font-bold text-slate-900">
                  Total: {formatCurrency(previewSummary.total)}
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="neser-btn neser-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="neser-btn neser-btn-primary"
              >
                {submitting ? 'Creating Reservation...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        )}

        {step === 'payment' && booking && (
          <div className="mt-5 space-y-5">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Booking Reference</span>
                <span className="neser-mono font-semibold text-slate-900">
                  {booking.booking_reference}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Stay Period</span>
                <span className="neser-mono text-slate-900">
                  {booking.check_in} → {booking.check_out} ({booking.nights} nights)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Booking Status</span>
                <span className="font-semibold capitalize text-amber-700">
                  {booking.status}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-semibold text-slate-900">Amount Due</span>
                <span className="neser-mono text-lg font-bold text-slate-900">
                  {formatCurrency(booking.total_price)}
                </span>
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700">
                Select Payment Method
              </span>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  { id: 'credit_card' as const, label: 'Credit Card' },
                  { id: 'bank_transfer' as const, label: 'Bank Transfer' },
                  { id: 'e_wallet' as const, label: 'E-Wallet' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex h-11 items-center justify-center gap-2 rounded-md border text-sm font-medium transition-colors ${
                      paymentMethod === m.id
                        ? 'border-[#1E3A5F] bg-[#EFF4FA] text-[#1E3A5F]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="h-4 w-4" />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="neser-btn neser-btn-secondary"
              >
                Pay Later
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSimulatePayment('failed')}
                  className="neser-btn neser-btn-secondary text-red-700 hover:bg-red-50"
                >
                  Simulate Failed Payment
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSimulatePayment('success')}
                  className="neser-btn neser-btn-primary"
                >
                  {submitting ? 'Processing...' : 'Simulate Successful Payment'}
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'done' && paymentResult && booking && (
          <div className="mt-5 space-y-5">
            <div
              className={`flex items-start gap-3 rounded-lg border p-4 ${
                paymentResult.status === 'paid'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {paymentResult.status === 'paid' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              )}
              <div>
                <h3 className="text-sm font-semibold">
                  {paymentResult.status === 'paid'
                    ? 'Payment Confirmed — Booking Status Updated to Confirmed'
                    : 'Simulated Payment Failed — Booking Remains Pending'}
                </h3>
                <p className="mt-1 text-xs">
                  Transaction{' '}
                  <span className="neser-mono font-semibold">
                    {paymentResult.payment_reference}
                  </span>{' '}
                  for{' '}
                  <span className="neser-mono font-semibold">
                    {formatCurrency(paymentResult.amount)}
                  </span>{' '}
                  via {paymentResult.payment_method.replace('_', ' ')}.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              {paymentResult.status === 'failed' && (
                <button
                  type="button"
                  onClick={() => setStep('payment')}
                  className="neser-btn neser-btn-secondary"
                >
                  Retry Payment
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="neser-btn neser-btn-primary"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
