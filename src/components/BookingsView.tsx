import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Edit3, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { ApiResponse, Booking, BookingStatus } from '../types';
import { formatCurrency } from '../utils/bookingRules';

interface BookingsViewProps {
  onOpenSignIn: () => void;
  onPayBooking: (booking: Booking) => void;
  refreshTrigger: number;
}

const STATUS_FILTERS: Array<{ id: 'all' | BookingStatus; label: string }> = [
  { id: 'all', label: 'All Bookings' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'completed', label: 'Completed' },
];

export const BookingsView: React.FC<BookingsViewProps> = ({
  onOpenSignIn,
  onPayBooking,
  refreshTrigger,
}) => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);

  // Edit booking modal state
  const [editing, setEditing] = useState<Booking | null>(null);
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');
  const [editGuests, setEditGuests] = useState(1);
  const [editRequests, setEditRequests] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ApiResponse<Booking[]>>('/bookings', {
        params: {
          status: statusFilter === 'all' ? undefined : statusFilter,
          limit: 50,
        },
      });
      setBookings(res.data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings, refreshTrigger]);

  const handleCancelBooking = async (id: number) => {
    setError(null);
    setActionMessage(null);
    try {
      await api.patch(`/bookings/${id}/cancel`);
      setConfirmCancelId(null);
      setActionMessage('Booking cancelled. Availability for those dates has been released.');
      await loadBookings();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const openEditModal = (b: Booking) => {
    setEditing(b);
    setEditCheckIn(b.check_in);
    setEditCheckOut(b.check_out);
    setEditGuests(b.guests);
    setEditRequests(b.special_requests || '');
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      await api.patch(`/bookings/${editing.id}`, {
        check_in: editCheckIn,
        check_out: editCheckOut,
        guests: editGuests,
        special_requests: editRequests,
      });
      setEditing(null);
      setActionMessage('Booking dates and total updated.');
      await loadBookings();
    } catch (err) {
      setEditError(extractApiError(err).message);
    } finally {
      setSavingEdit(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="neser-card p-8 text-center">
          <CalendarCheck className="mx-auto h-10 w-10 text-slate-400" strokeWidth={1.5} />
          <h1 className="neser-display mt-4 text-2xl font-bold text-slate-900">
            Sign in to view your reservations
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Manage upcoming stays, simulate payment checkout, modify dates, or cancel
            active bookings.
          </p>
          <button
            type="button"
            onClick={onOpenSignIn}
            className="neser-btn neser-btn-primary mt-6"
          >
            Sign In or Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="neser-display text-2xl font-bold text-slate-900">
            My Reservations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track your booking references, payment settlement status, and stay dates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === f.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {actionMessage && (
        <div
          role="status"
          className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {actionMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="neser-card h-24 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="neser-card p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            No bookings found for this filter
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Explore our properties to check room availability and create a reservation.
          </p>
        </div>
      ) : (
        <div className="neser-card overflow-x-auto">
          <table className="neser-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Property & Room</th>
                <th>Dates</th>
                <th>Guests</th>
                <th className="text-right">Total</th>
                <th>Booking Status</th>
                <th>Payment</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const isPaid = b.latest_payment?.status === 'paid';
                const canPay =
                  !isPaid && b.status !== 'cancelled' && b.status !== 'completed';
                const canModify = b.status !== 'cancelled' && b.status !== 'completed';

                return (
                  <tr key={b.id}>
                    <td>
                      <div className="neser-mono font-semibold text-slate-900">
                        {b.booking_reference}
                      </div>
                      <div className="text-xs text-slate-500">{b.customer_name}</div>
                    </td>
                    <td>
                      <div className="font-medium text-slate-900">{b.hotel_name}</div>
                      <div className="text-xs text-slate-500">
                        {b.room_type_name} · Room {b.room_number}
                      </div>
                    </td>
                    <td>
                      <div className="neser-mono text-xs text-slate-900">
                        {b.check_in} → {b.check_out}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.nights} {b.nights === 1 ? 'night' : 'nights'}
                      </div>
                    </td>
                    <td className="neser-mono text-slate-700">{b.guests}</td>
                    <td className="neser-mono text-right font-semibold text-slate-900">
                      {formatCurrency(b.total_price)}
                    </td>
                    <td>
                      <span
                        className={`text-xs font-semibold capitalize ${
                          b.status === 'confirmed'
                            ? 'text-emerald-700'
                            : b.status === 'pending'
                              ? 'text-amber-700'
                              : b.status === 'cancelled'
                                ? 'text-red-700'
                                : 'text-slate-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td>
                      {b.latest_payment ? (
                        <div className="text-xs">
                          <span
                            className={`font-semibold capitalize ${
                              b.latest_payment.status === 'paid'
                                ? 'text-emerald-700'
                                : b.latest_payment.status === 'failed'
                                  ? 'text-red-700'
                                  : 'text-slate-700'
                            }`}
                          >
                            {b.latest_payment.status}
                          </span>
                          <div className="neser-mono text-slate-500">
                            {b.latest_payment.payment_reference}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Unpaid</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {canPay && (
                          <button
                            type="button"
                            onClick={() => onPayBooking(b)}
                            className="rounded border border-[#1E3A5F] bg-[#1E3A5F] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#162C49]"
                          >
                            Pay Now
                          </button>
                        )}
                        {canModify && (
                          <button
                            type="button"
                            aria-label={`Modify booking ${b.booking_reference}`}
                            onClick={() => openEditModal(b)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canModify && confirmCancelId !== b.id && (
                          <button
                            type="button"
                            aria-label={`Cancel booking ${b.booking_reference}`}
                            onClick={() => setConfirmCancelId(b.id)}
                            className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                        {confirmCancelId === b.id && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b.id)}
                              className="rounded bg-red-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-800"
                            >
                              Confirm Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600"
                            >
                              Keep
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Booking Dialog */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-booking-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="neser-card w-full max-w-md p-6">
            <h2
              id="edit-booking-title"
              className="neser-display text-lg font-bold text-slate-900"
            >
              Modify Stay — {editing.booking_reference}
            </h2>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-check-in"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Check-In
                </label>
                <input
                  id="edit-check-in"
                  type="date"
                  value={editCheckIn}
                  onChange={(e) => setEditCheckIn(e.target.value)}
                  className="neser-input neser-mono"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="edit-check-out"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Check-Out
                </label>
                <input
                  id="edit-check-out"
                  type="date"
                  value={editCheckOut}
                  onChange={(e) => setEditCheckOut(e.target.value)}
                  className="neser-input neser-mono"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="edit-guests"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Guests
                </label>
                <input
                  id="edit-guests"
                  type="number"
                  min={1}
                  value={editGuests}
                  onChange={(e) => setEditGuests(Number(e.target.value))}
                  className="neser-input neser-mono"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="edit-requests"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Special Requests
                </label>
                <textarea
                  id="edit-requests"
                  rows={2}
                  value={editRequests}
                  onChange={(e) => setEditRequests(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {editError && (
                <div
                  role="alert"
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                >
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="neser-btn neser-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="neser-btn neser-btn-primary"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
