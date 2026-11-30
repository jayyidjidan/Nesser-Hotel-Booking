import React, { useCallback, useEffect, useState } from 'react';
import { Receipt } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { ApiResponse, PaymentStatus, PaymentSummary } from '../types';
import { formatCurrency } from '../utils/bookingRules';

interface PaymentsViewProps {
  onOpenSignIn: () => void;
  refreshTrigger: number;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  onOpenSignIn,
  refreshTrigger,
}) => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentSummary[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ApiResponse<PaymentSummary[]>>('/payments', {
        params: {
          status: statusFilter === 'all' ? undefined : statusFilter,
          limit: 50,
        },
      });
      setPayments(res.data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments, refreshTrigger]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="neser-card p-8 text-center">
          <Receipt className="mx-auto h-10 w-10 text-slate-400" strokeWidth={1.5} />
          <h1 className="neser-display mt-4 text-2xl font-bold text-slate-900">
            Sign in to view payment history
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            View payment receipts, settlement timestamps, and billing history for your stays.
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
            Payment Receipts
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Billing records and settlement details linked to your room reservations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['all', 'paid', 'pending', 'failed', 'refunded'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s === 'all' ? 'All Transactions' : s}
            </button>
          ))}
        </div>
      </div>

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
          {[1, 2].map((i) => (
            <div key={i} className="neser-card h-20 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="neser-card p-12 text-center">
          <p className="text-base font-semibold text-slate-900">
            No payment transactions recorded yet
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Create a booking and run a payment simulation to see records here.
          </p>
        </div>
      ) : (
        <div className="neser-card overflow-x-auto">
          <table className="neser-table">
            <thead>
              <tr>
                <th>Payment Reference</th>
                <th>Booking Reference</th>
                <th>Property & Room</th>
                <th>Method</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="neser-mono font-semibold text-slate-900">
                    {p.payment_reference}
                  </td>
                  <td>
                    <div className="neser-mono text-xs font-medium text-slate-800">
                      {p.booking_reference}
                    </div>
                    <div className="text-xs text-slate-500">{p.customer_name}</div>
                  </td>
                  <td>
                    <div className="text-slate-900">{p.hotel_name}</div>
                    <div className="neser-mono text-xs text-slate-500">
                      Room {p.room_number}
                    </div>
                  </td>
                  <td className="capitalize text-slate-700">
                    {p.payment_method.replace('_', ' ')}
                  </td>
                  <td className="neser-mono text-right font-semibold text-slate-900">
                    {formatCurrency(p.amount)}
                  </td>
                  <td>
                    <span
                      className={`text-xs font-semibold capitalize ${
                        p.status === 'paid'
                          ? 'text-emerald-700'
                          : p.status === 'failed'
                            ? 'text-red-700'
                            : p.status === 'refunded'
                              ? 'text-slate-600'
                              : 'text-amber-700'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="neser-mono text-xs text-slate-500">
                    {new Date(p.paid_at || p.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
