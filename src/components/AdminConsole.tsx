import React, { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  Building2,
  CalendarClock,
  CreditCard,
  LayoutDashboard,
  Layers,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth, extractApiError } from '../context/AuthContext';
import { api } from '../services/api';
import type {
  ApiResponse,
  Booking,
  DashboardSummary,
  Hotel,
  PaymentSummary,
  Room,
  RoomType,
  User,
} from '../types';
import { formatCurrency } from '../utils/bookingRules';

interface AdminConsoleProps {
  onReturnToStorefront: () => void;
}

type AdminTab =
  | 'overview'
  | 'hotels'
  | 'room-types'
  | 'rooms'
  | 'bookings'
  | 'payments'
  | 'customers';

export const AdminConsole: React.FC<AdminConsoleProps> = ({
  onReturnToStorefront,
}) => {
  const { user, needsAdminSetup, claimAdmin, loginWithEmail, loginWithGoogle } =
    useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Inline first-run admin claim form state
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  // Staff portal login state
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffSubmitting, setStaffSubmitting] = useState(false);

  // Admin datasets
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<PaymentSummary[]>([]);
  const [customers, setCustomers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Hotel creation form
  const [hotelName, setHotelName] = useState('');
  const [hotelCity, setHotelCity] = useState('');
  const [hotelCountry, setHotelCountry] = useState('');
  const [hotelAddress, setHotelAddress] = useState('');
  const [hotelContact, setHotelContact] = useState('');
  const [hotelDesc, setHotelDesc] = useState('');

  // Room type creation form
  const [rtName, setRtName] = useState('');
  const [rtDesc, setRtDesc] = useState('');

  // Room creation form
  const [roomHotelId, setRoomHotelId] = useState('');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(2);
  const [roomPrice, setRoomPrice] = useState('220');
  const [roomDesc, setRoomDesc] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError(null);
    try {
      const [sumRes, hRes, rtRes, rRes, bRes, pRes, uRes] = await Promise.all([
        api.get<ApiResponse<DashboardSummary>>('/dashboard/summary'),
        api.get<ApiResponse<Hotel[]>>('/hotels', { params: { limit: 100 } }),
        api.get<ApiResponse<RoomType[]>>('/room-types'),
        api.get<ApiResponse<Room[]>>('/rooms', { params: { limit: 100 } }),
        api.get<ApiResponse<Booking[]>>('/bookings', { params: { limit: 100 } }),
        api.get<ApiResponse<PaymentSummary[]>>('/payments', { params: { limit: 100 } }),
        api.get<ApiResponse<User[]>>('/users', { params: { limit: 100 } }),
      ]);
      setSummary(sumRes.data.data);
      setHotels(hRes.data.data);
      setRoomTypes(rtRes.data.data);
      setRooms(rRes.data.data);
      setBookings(bRes.data.data);
      setPayments(pRes.data.data);
      setCustomers(uRes.data.data);

      if (!roomHotelId && hRes.data.data.length > 0) {
        setRoomHotelId(String(hRes.data.data[0].id));
      }
      if (!roomTypeId && rtRes.data.data.length > 0) {
        setRoomTypeId(String(rtRes.data.data[0].id));
      }
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [user, roomHotelId, roomTypeId]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    setClaimError(null);
    try {
      await claimAdmin(claimName, claimEmail, claimPassword);
      setClaimName('');
      setClaimEmail('');
      setClaimPassword('');
    } catch (err) {
      setClaimError(extractApiError(err).message);
    } finally {
      setClaiming(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffSubmitting(true);
    setStaffError(null);
    try {
      await loginWithEmail(staffEmail, staffPassword);
      setStaffEmail('');
      setStaffPassword('');
    } catch (err) {
      setStaffError(extractApiError(err).message);
    } finally {
      setStaffSubmitting(false);
    }
  };

  const handleStaffGoogleLogin = async () => {
    setStaffSubmitting(true);
    setStaffError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setStaffError(extractApiError(err).message);
    } finally {
      setStaffSubmitting(false);
    }
  };

  if (!user) {
    if (needsAdminSetup) {
      return (
        <div className="mx-auto max-w-md px-6 py-12">
          <form onSubmit={handleClaimAdmin} className="neser-card p-6 space-y-4">
            <h1 className="neser-display text-xl font-bold text-slate-900">
              First-Run Administrator Setup
            </h1>
            <p className="text-sm text-slate-600">
              No administrator account is registered yet. Create the initial
              administrator credentials to unlock property, room, booking, and revenue
              management.
            </p>

            <div>
              <label
                htmlFor="admin-claim-name"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Administrator Name
              </label>
              <input
                id="admin-claim-name"
                type="text"
                value={claimName}
                onChange={(e) => setClaimName(e.target.value)}
                placeholder="Operations Director"
                className="neser-input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-claim-email"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Administrator Email
              </label>
              <input
                id="admin-claim-email"
                type="email"
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
                placeholder="admin@neserhospitality.com"
                className="neser-input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-claim-password"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Password (min 8 characters)
              </label>
              <input
                id="admin-claim-password"
                type="password"
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                placeholder="••••••••"
                className="neser-input"
                required
              />
            </div>

            {claimError && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                {claimError}
              </div>
            )}

            <button
              type="submit"
              disabled={claiming}
              className="neser-btn neser-btn-primary w-full"
            >
              {claiming ? 'Provisioning Admin...' : 'Claim Administrator Access'}
            </button>

            <button
              type="button"
              onClick={onReturnToStorefront}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Return to Guest Website
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-md px-6 py-12">
        <div className="neser-card p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A5F]">
              <ShieldCheck className="h-4 w-4" />
              <span>Neser Hospitality · Staff Portal</span>
            </div>
            <h1 className="neser-display mt-1.5 text-2xl font-bold text-slate-900">
              Operations Sign In
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Sign in with your administrator credentials to manage hotels, room
              inventory, guest reservations, and billing.
            </p>
          </div>

          <form onSubmit={handleStaffLogin} className="space-y-4">
            <div>
              <label
                htmlFor="staff-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Administrator Email
              </label>
              <input
                id="staff-email"
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="admin@neserhospitality.com"
                className="neser-input"
                required
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="••••••••"
                className="neser-input"
                required
              />
            </div>

            {staffError && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
              >
                {staffError}
              </div>
            )}

            <button
              type="submit"
              disabled={staffSubmitting}
              className="neser-btn neser-btn-primary w-full"
            >
              {staffSubmitting ? 'Signing In...' : 'Sign In to Operations'}
            </button>
          </form>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={staffSubmitting}
              onClick={handleStaffGoogleLogin}
              className="neser-btn neser-btn-secondary w-full"
            >
              <ShieldCheck className="h-4 w-4 text-[#1E3A5F]" />
              <span>Continue with Google</span>
            </button>
            <button
              type="button"
              onClick={onReturnToStorefront}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800"
            >
              Return to Guest Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="neser-card p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-700" strokeWidth={1.5} />
          <h1 className="neser-display mt-4 text-2xl font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as {user.email}. Only administrator accounts can access property
            and reservation operations.
          </p>
          <button
            type="button"
            onClick={onReturnToStorefront}
            className="neser-btn neser-btn-primary mt-6"
          >
            Return to Guest Website
          </button>
        </div>
      </div>
    );
  }

  const handleCreateHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await api.post('/hotels', {
        name: hotelName,
        city: hotelCity,
        country: hotelCountry,
        address: hotelAddress,
        contact_number: hotelContact,
        description: hotelDesc,
      });
      setHotelName('');
      setHotelCity('');
      setHotelCountry('');
      setHotelAddress('');
      setHotelContact('');
      setHotelDesc('');
      setFeedback('Hotel created and synced to database.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleToggleHotelStatus = async (h: Hotel) => {
    setError(null);
    try {
      await api.put(`/hotels/${h.id}`, {
        status: h.status === 'active' ? 'inactive' : 'active',
      });
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleDeleteHotel = async (id: number) => {
    setError(null);
    try {
      await api.delete(`/hotels/${id}`);
      setFeedback('Hotel deleted.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleCreateRoomType = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await api.post('/room-types', { name: rtName, description: rtDesc });
      setRtName('');
      setRtDesc('');
      setFeedback('Room type created.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleDeleteRoomType = async (id: number) => {
    setError(null);
    try {
      await api.delete(`/room-types/${id}`);
      setFeedback('Room type removed.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await api.post('/rooms', {
        hotel_id: Number(roomHotelId),
        room_type_id: Number(roomTypeId),
        room_number: roomNumber,
        capacity: Number(roomCapacity),
        price_per_night: Number(roomPrice),
        description: roomDesc,
      });
      setRoomNumber('');
      setRoomDesc('');
      setFeedback('Room created.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleToggleRoomStatus = async (r: Room) => {
    setError(null);
    try {
      await api.put(`/rooms/${r.id}`, {
        status: r.status === 'active' ? 'inactive' : 'active',
      });
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleDeleteRoom = async (id: number) => {
    setError(null);
    try {
      await api.delete(`/rooms/${id}`);
      setFeedback('Room deleted.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleUpdateBookingStatus = async (id: number, status: string) => {
    setError(null);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      setFeedback(`Booking status updated to ${status}.`);
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleRefundPayment = async (id: number) => {
    setError(null);
    try {
      await api.post(`/payments/${id}/process`, { outcome: 'refund' });
      setFeedback('Payment refunded and booking cancelled.');
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const handleToggleUserStatus = async (u: User) => {
    setError(null);
    try {
      await api.patch(`/users/${u.id}/status`, {
        status: u.status === 'active' ? 'inactive' : 'active',
      });
      await loadAllAdminData();
    } catch (err) {
      setError(extractApiError(err).message);
    }
  };

  const sidebarItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: 'Dashboard Summary', icon: LayoutDashboard },
    { id: 'hotels', label: 'Hotels', icon: Building2 },
    { id: 'room-types', label: 'Room Types', icon: Layers },
    { id: 'rooms', label: 'Rooms Inventory', icon: BedDouble },
    { id: 'bookings', label: 'Bookings', icon: CalendarClock },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'customers', label: 'Users & Customers', icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full shrink-0 lg:w-60">
          <div className="neser-card p-3">
            <div className="px-3 py-2 text-xs font-semibold text-slate-500">
              Operations Console
            </div>
            <nav aria-label="Administrator navigation" className="mt-1 space-y-1">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setFeedback(null);
                      setError(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 space-y-6">
          {feedback && (
            <div
              role="status"
              className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {feedback}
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

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="neser-display text-2xl font-bold text-slate-900">
                  Operational Summary
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Live totals aggregated directly from PostgreSQL records.
                </p>
              </div>

              {loading && !summary ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="neser-stat-card h-28 animate-pulse bg-slate-100" />
                  ))}
                </div>
              ) : summary ? (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="neser-stat-card">
                      <div className="text-xs font-medium text-slate-500">
                        Total Revenue
                      </div>
                      <div className="neser-mono mt-2 text-2xl font-bold text-slate-900">
                        {formatCurrency(summary.total_revenue)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        <span className="neser-mono">
                          {summary.total_successful_payments}
                        </span>{' '}
                        settled payments
                      </div>
                    </div>

                    <div className="neser-stat-card">
                      <div className="text-xs font-medium text-slate-500">
                        Total Bookings
                      </div>
                      <div className="neser-mono mt-2 text-2xl font-bold text-slate-900">
                        {summary.total_bookings}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        <span className="neser-mono text-emerald-700 font-semibold">
                          {summary.confirmed_bookings}
                        </span>{' '}
                        confirmed ·{' '}
                        <span className="neser-mono text-amber-700 font-semibold">
                          {summary.pending_bookings}
                        </span>{' '}
                        pending
                      </div>
                    </div>

                    <div className="neser-stat-card">
                      <div className="text-xs font-medium text-slate-500">
                        Properties & Rooms
                      </div>
                      <div className="neser-mono mt-2 text-2xl font-bold text-slate-900">
                        {summary.total_rooms}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        <span className="neser-mono">{summary.active_rooms}</span> active
                        rooms across{' '}
                        <span className="neser-mono">{summary.total_hotels}</span> hotels
                      </div>
                    </div>

                    <div className="neser-stat-card">
                      <div className="text-xs font-medium text-slate-500">
                        Registered Customers
                      </div>
                      <div className="neser-mono mt-2 text-2xl font-bold text-slate-900">
                        {summary.total_customers}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        <span className="neser-mono">{summary.active_customers}</span>{' '}
                        active accounts
                      </div>
                    </div>
                  </div>

                  <div className="neser-card p-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Reservation Lifecycle Breakdown
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div>
                        <div className="text-xs text-slate-500">Pending</div>
                        <div className="neser-mono mt-1 text-xl font-semibold text-amber-700">
                          {summary.pending_bookings}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Confirmed</div>
                        <div className="neser-mono mt-1 text-xl font-semibold text-emerald-700">
                          {summary.confirmed_bookings}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Completed</div>
                        <div className="neser-mono mt-1 text-xl font-semibold text-slate-900">
                          {summary.completed_bookings}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Cancelled</div>
                        <div className="neser-mono mt-1 text-xl font-semibold text-red-700">
                          {summary.cancelled_bookings}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {activeTab === 'hotels' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Hotel Properties
              </h1>

              <form onSubmit={handleCreateHotel} className="neser-card p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Add New Hotel Property
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Hotel Name *"
                    aria-label="Hotel Name"
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    className="neser-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="City *"
                    aria-label="City"
                    value={hotelCity}
                    onChange={(e) => setHotelCity(e.target.value)}
                    className="neser-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Country *"
                    aria-label="Country"
                    value={hotelCountry}
                    onChange={(e) => setHotelCountry(e.target.value)}
                    className="neser-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Street Address *"
                    aria-label="Street Address"
                    value={hotelAddress}
                    onChange={(e) => setHotelAddress(e.target.value)}
                    className="neser-input sm:col-span-2"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Contact Number"
                    aria-label="Contact Number"
                    value={hotelContact}
                    onChange={(e) => setHotelContact(e.target.value)}
                    className="neser-input"
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    aria-label="Hotel Description"
                    value={hotelDesc}
                    onChange={(e) => setHotelDesc(e.target.value)}
                    className="neser-input sm:col-span-3"
                  />
                </div>
                <button type="submit" className="neser-btn neser-btn-primary">
                  <Plus className="h-4 w-4" />
                  <span>Create Hotel</span>
                </button>
              </form>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Location</th>
                      <th>Rooms</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hotels.map((h) => (
                      <tr key={h.id}>
                        <td>
                          <div className="font-medium text-slate-900">{h.name}</div>
                          <div className="text-xs text-slate-500">{h.address}</div>
                        </td>
                        <td className="text-slate-700">
                          {h.city}, {h.country}
                        </td>
                        <td className="neser-mono text-slate-700">
                          {h.room_count ?? 0}
                        </td>
                        <td>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              h.status === 'active'
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {h.status}
                          </span>
                        </td>
                        <td className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleHotelStatus(h)}
                              className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {h.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete hotel ${h.name}`}
                              onClick={() => handleDeleteHotel(h.id)}
                              className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'room-types' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Room Types
              </h1>

              <form onSubmit={handleCreateRoomType} className="neser-card p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">
                  Add Room Category
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Category Name (e.g. Penthouse) *"
                    aria-label="Room Type Name"
                    value={rtName}
                    onChange={(e) => setRtName(e.target.value)}
                    className="neser-input"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Category Description"
                    aria-label="Room Type Description"
                    value={rtDesc}
                    onChange={(e) => setRtDesc(e.target.value)}
                    className="neser-input sm:col-span-2"
                  />
                </div>
                <button type="submit" className="neser-btn neser-btn-primary">
                  <Plus className="h-4 w-4" />
                  <span>Create Room Type</span>
                </button>
              </form>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Description</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roomTypes.map((rt) => (
                      <tr key={rt.id}>
                        <td className="neser-mono text-slate-500">#{rt.id}</td>
                        <td className="font-semibold text-slate-900">{rt.name}</td>
                        <td className="text-slate-600">{rt.description}</td>
                        <td className="text-right">
                          <button
                            type="button"
                            aria-label={`Delete room type ${rt.name}`}
                            onClick={() => handleDeleteRoomType(rt.id)}
                            className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'rooms' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Rooms Inventory
              </h1>

              <form onSubmit={handleCreateRoom} className="neser-card p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900">Add New Room</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    aria-label="Select Hotel"
                    value={roomHotelId}
                    onChange={(e) => setRoomHotelId(e.target.value)}
                    className="neser-select"
                    required
                  >
                    {hotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select Room Type"
                    value={roomTypeId}
                    onChange={(e) => setRoomTypeId(e.target.value)}
                    className="neser-select"
                    required
                  >
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Room Number (e.g. 405) *"
                    aria-label="Room Number"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="neser-input neser-mono"
                    required
                  />

                  <input
                    type="number"
                    min={1}
                    placeholder="Capacity *"
                    aria-label="Guest Capacity"
                    value={roomCapacity}
                    onChange={(e) => setRoomCapacity(Number(e.target.value))}
                    className="neser-input neser-mono"
                    required
                  />

                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    placeholder="Price Per Night ($) *"
                    aria-label="Price Per Night"
                    value={roomPrice}
                    onChange={(e) => setRoomPrice(e.target.value)}
                    className="neser-input neser-mono"
                    required
                  />

                  <input
                    type="text"
                    placeholder="Room Description"
                    aria-label="Room Description"
                    value={roomDesc}
                    onChange={(e) => setRoomDesc(e.target.value)}
                    className="neser-input"
                  />
                </div>
                <button type="submit" className="neser-btn neser-btn-primary">
                  <Plus className="h-4 w-4" />
                  <span>Create Room</span>
                </button>
              </form>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>Room</th>
                      <th>Hotel</th>
                      <th>Category</th>
                      <th>Capacity</th>
                      <th className="text-right">Nightly Rate</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map((r) => (
                      <tr key={r.id}>
                        <td className="neser-mono font-semibold text-slate-900">
                          {r.room_number}
                        </td>
                        <td className="text-slate-900">{r.hotel_name}</td>
                        <td className="text-slate-600">{r.room_type_name}</td>
                        <td className="neser-mono text-slate-700">{r.capacity}</td>
                        <td className="neser-mono text-right font-semibold text-slate-900">
                          {formatCurrency(r.price_per_night)}
                        </td>
                        <td>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              r.status === 'active'
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleRoomStatus(r)}
                              className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {r.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete room ${r.room_number}`}
                              onClick={() => handleDeleteRoom(r.id)}
                              className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Booking Management
              </h1>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Guest</th>
                      <th>Property & Room</th>
                      <th>Stay Dates</th>
                      <th className="text-right">Total</th>
                      <th>Status</th>
                      <th className="text-right">Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="neser-mono font-semibold text-slate-900">
                          {b.booking_reference}
                        </td>
                        <td>
                          <div className="text-slate-900">{b.customer_name}</div>
                          <div className="text-xs text-slate-500">{b.customer_email}</div>
                        </td>
                        <td>
                          <div>{b.hotel_name}</div>
                          <div className="neser-mono text-xs text-slate-500">
                            Room {b.room_number}
                          </div>
                        </td>
                        <td className="neser-mono text-xs text-slate-700">
                          {b.check_in} → {b.check_out}
                        </td>
                        <td className="neser-mono text-right font-semibold text-slate-900">
                          {formatCurrency(b.total_price)}
                        </td>
                        <td className="text-xs font-semibold capitalize text-slate-800">
                          {b.status}
                        </td>
                        <td className="text-right">
                          <select
                            aria-label={`Status for booking ${b.booking_reference}`}
                            value={b.status}
                            onChange={(e) =>
                              handleUpdateBookingStatus(b.id, e.target.value)
                            }
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Payment Operations
              </h1>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>Payment Ref</th>
                      <th>Booking Ref</th>
                      <th>Guest</th>
                      <th>Method</th>
                      <th className="text-right">Amount</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="neser-mono font-semibold text-slate-900">
                          {p.payment_reference}
                        </td>
                        <td className="neser-mono text-xs text-slate-700">
                          {p.booking_reference}
                        </td>
                        <td>
                          <div>{p.customer_name}</div>
                          <div className="text-xs text-slate-500">{p.customer_email}</div>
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
                                  : 'text-slate-600'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                        <td className="text-right">
                          {p.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleRefundPayment(p.id)}
                              className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              Issue Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="space-y-6">
              <h1 className="neser-display text-2xl font-bold text-slate-900">
                Users & Customer Directory
              </h1>

              <div className="neser-card overflow-x-auto">
                <table className="neser-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((u) => (
                      <tr key={u.id}>
                        <td className="neser-mono text-slate-500">#{u.id}</td>
                        <td className="font-medium text-slate-900">{u.name}</td>
                        <td className="text-slate-600">{u.email}</td>
                        <td className="capitalize text-slate-700">{u.role}</td>
                        <td>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              u.status === 'active'
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="text-right">
                          {u.id !== user.id && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u)}
                              className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              {u.status === 'active' ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
