import React, { useState } from 'react';
import { CheckCircle2, Activity } from 'lucide-react';
import { api, extractApiError } from '../services/api';
import type { ApiResponse } from '../types';

interface EndpointDoc {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  auth: string;
  role: string;
  summary: string;
  codes: string;
}

const ENDPOINTS: EndpointDoc[] = [
  { method: 'GET', path: '/api/v1/health', auth: 'Public', role: 'Any', summary: 'Application health check', codes: '200' },
  { method: 'POST', path: '/api/v1/auth/register', auth: 'Public', role: 'Customer', summary: 'Register new customer account', codes: '201, 409, 422' },
  { method: 'POST', path: '/api/v1/auth/login', auth: 'Public', role: 'Any', summary: 'Authenticate and receive Bearer JWT', codes: '200, 401, 403, 422' },
  { method: 'POST', path: '/api/v1/auth/logout', auth: 'Bearer', role: 'Any', summary: 'Revoke active session token', codes: '200, 401' },
  { method: 'GET', path: '/api/v1/auth/me', auth: 'Bearer', role: 'Any', summary: 'Retrieve authenticated user profile', codes: '200, 401' },
  { method: 'POST', path: '/api/v1/auth/change-password', auth: 'Bearer', role: 'Any', summary: 'Update password and rotate token version', codes: '200, 401, 422' },
  { method: 'GET', path: '/api/v1/users', auth: 'Bearer', role: 'Admin', summary: 'Paginated user & customer directory', codes: '200, 401, 403' },
  { method: 'GET', path: '/api/v1/users/:id', auth: 'Bearer', role: 'Owner/Admin', summary: 'Retrieve customer profile detail', codes: '200, 403, 404' },
  { method: 'PATCH', path: '/api/v1/users/:id', auth: 'Bearer', role: 'Owner/Admin', summary: 'Update profile fields', codes: '200, 403, 409, 422' },
  { method: 'PATCH', path: '/api/v1/users/:id/status', auth: 'Bearer', role: 'Admin', summary: 'Activate or deactivate account', codes: '200, 403, 404' },
  { method: 'GET', path: '/api/v1/hotels', auth: 'Public', role: 'Any', summary: 'Search and filter hotel properties', codes: '200' },
  { method: 'POST', path: '/api/v1/hotels', auth: 'Bearer', role: 'Admin', summary: 'Create hotel property', codes: '201, 403, 422' },
  { method: 'GET', path: '/api/v1/hotels/:id', auth: 'Public', role: 'Any', summary: 'Hotel detail with assigned rooms', codes: '200, 404' },
  { method: 'PUT', path: '/api/v1/hotels/:id', auth: 'Bearer', role: 'Admin', summary: 'Update hotel details or status', codes: '200, 403, 404, 422' },
  { method: 'DELETE', path: '/api/v1/hotels/:id', auth: 'Bearer', role: 'Admin', summary: 'Delete hotel (blocked if bookings exist)', codes: '200, 403, 409' },
  { method: 'GET', path: '/api/v1/room-types', auth: 'Public', role: 'Any', summary: 'List room categories', codes: '200' },
  { method: 'POST', path: '/api/v1/room-types', auth: 'Bearer', role: 'Admin', summary: 'Create room category', codes: '201, 409, 422' },
  { method: 'GET', path: '/api/v1/rooms/availability', auth: 'Public', role: 'Any', summary: 'Search unbooked active rooms for check-in/out & guests', codes: '200, 422' },
  { method: 'GET', path: '/api/v1/rooms', auth: 'Public', role: 'Any', summary: 'Filter and paginate rooms', codes: '200' },
  { method: 'POST', path: '/api/v1/rooms', auth: 'Bearer', role: 'Admin', summary: 'Create room (unique per hotel)', codes: '201, 409, 422' },
  { method: 'POST', path: '/api/v1/bookings', auth: 'Bearer', role: 'Customer/Admin', summary: 'Transactional booking creation with double-booking lock', codes: '201, 409, 422' },
  { method: 'GET', path: '/api/v1/bookings', auth: 'Bearer', role: 'Owner/Admin', summary: 'List own bookings (or all for Admin)', codes: '200, 401' },
  { method: 'PATCH', path: '/api/v1/bookings/:id', auth: 'Bearer', role: 'Owner/Admin', summary: 'Modify booking dates/guests with re-pricing', codes: '200, 403, 409, 422' },
  { method: 'PATCH', path: '/api/v1/bookings/:id/cancel', auth: 'Bearer', role: 'Owner/Admin', summary: 'Cancel pending or confirmed booking', codes: '200, 400, 403' },
  { method: 'PATCH', path: '/api/v1/bookings/:id/status', auth: 'Bearer', role: 'Admin', summary: 'Transition booking lifecycle status', codes: '200, 403, 422' },
  { method: 'POST', path: '/api/v1/payments', auth: 'Bearer', role: 'Owner/Admin', summary: 'Create pending payment matching booking total', codes: '201, 409, 422' },
  { method: 'POST', path: '/api/v1/payments/:id/process', auth: 'Bearer', role: 'Owner/Admin', summary: 'Simulate success/failed payment (or admin refund)', codes: '200, 409, 422' },
  { method: 'GET', path: '/api/v1/payments', auth: 'Bearer', role: 'Owner/Admin', summary: 'Retrieve payment transaction history', codes: '200, 401' },
  { method: 'GET', path: '/api/v1/bookings/:id/payment', auth: 'Bearer', role: 'Owner/Admin', summary: 'Retrieve payment attempts for a booking', codes: '200, 403, 404' },
  { method: 'GET', path: '/api/v1/dashboard/summary', auth: 'Bearer', role: 'Admin', summary: 'Live operational counts and revenue totals', codes: '200, 403' },
];

export const ApiDocsView: React.FC = () => {
  const [healthResult, setHealthResult] = useState<{
    status: string;
    timestamp: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    setChecking(true);
    setError(null);
    try {
      const res = await api.get<
        ApiResponse<{ status: string; timestamp: string }>
      >('/health');
      setHealthResult(res.data.data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="neser-display text-2xl font-bold text-slate-900">
            RESTful API Reference
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Base path <span className="neser-mono font-medium">/api/v1</span> · JSON
            request/response envelopes designed for Postman, Newman, and JMeter
            functional and load testing.
          </p>
        </div>

        <button
          type="button"
          disabled={checking}
          onClick={checkHealth}
          className="neser-btn neser-btn-primary"
        >
          <Activity className="h-4 w-4" />
          <span>{checking ? 'Checking...' : 'Test /api/v1/health'}</span>
        </button>
      </div>

      {healthResult && (
        <div className="flex items-center gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>
            API Health: <strong className="uppercase">{healthResult.status}</strong> ·{' '}
            <span className="neser-mono text-xs">{healthResult.timestamp}</span>
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="neser-card overflow-x-auto">
        <table className="neser-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Endpoint</th>
              <th>Auth</th>
              <th>Role</th>
              <th>Behavior & Business Rules</th>
              <th>Status Codes</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((ep) => (
              <tr key={`${ep.method}-${ep.path}`}>
                <td className="neser-mono font-semibold text-[#1E3A5F]">
                  {ep.method}
                </td>
                <td className="neser-mono text-xs font-medium text-slate-900">
                  {ep.path}
                </td>
                <td className="text-xs text-slate-600">{ep.auth}</td>
                <td className="text-xs text-slate-600">{ep.role}</td>
                <td className="text-slate-700">{ep.summary}</td>
                <td className="neser-mono text-xs text-slate-500">{ep.codes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
