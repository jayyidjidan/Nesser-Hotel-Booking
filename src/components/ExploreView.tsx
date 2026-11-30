import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Search, Users } from 'lucide-react';
import { api, extractApiError } from '../services/api';
import type { ApiResponse, Hotel, Room, RoomType } from '../types';
import { formatCurrency } from '../utils/bookingRules';
import { ResilientImage } from './ResilientImage';

interface ExploreViewProps {
  onSelectRoom: (
    room: Room,
    searchDates?: { checkIn: string; checkOut: string; guests: number }
  ) => void;
}

function addDaysIso(days: number): string {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onSelectRoom }) => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [hasSearchedAvailability, setHasSearchedAvailability] = useState(false);

  // Availability search criteria
  const [checkIn, setCheckIn] = useState<string>(() => addDaysIso(2));
  const [checkOut, setCheckOut] = useState<string>(() => addDaysIso(5));
  const [guests, setGuests] = useState<number>(2);
  const [selectedHotelId, setSelectedHotelId] = useState<string>('');
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [hotelQuery, setHotelQuery] = useState<string>('');

  const loadCatalog = useCallback(async (cityOrQuery = '') => {
    setLoadingCatalog(true);
    setError(null);
    try {
      const [hRes, rtRes, rRes] = await Promise.all([
        api.get<ApiResponse<Hotel[]>>('/hotels', {
          params: { status: 'active', search: cityOrQuery || undefined, limit: 50 },
        }),
        api.get<ApiResponse<RoomType[]>>('/room-types'),
        api.get<ApiResponse<Room[]>>('/rooms', {
          params: { status: 'active', limit: 50 },
        }),
      ]);
      setHotels(hRes.data.data);
      setRoomTypes(rtRes.data.data);
      setRooms(rRes.data.data);
      setHasSearchedAvailability(false);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleAvailabilitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await api.get<ApiResponse<Room[]>>('/rooms/availability', {
        params: {
          check_in: checkIn,
          check_out: checkOut,
          guests,
          hotel_id: selectedHotelId || undefined,
          room_type_id: selectedRoomTypeId || undefined,
          max_price: maxPrice || undefined,
        },
      });
      setRooms(res.data.data);
      setHasSearchedAvailability(true);
    } catch (err) {
      const parsed = extractApiError(err);
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSearching(false);
    }
  };

  const handleResetFilters = () => {
    setSelectedHotelId('');
    setSelectedRoomTypeId('');
    setMaxPrice('');
    setHotelQuery('');
    setFieldErrors({});
    setError(null);
    loadCatalog();
  };

  const filteredHotels = hotelQuery.trim()
    ? hotels.filter(
        (h) =>
          h.name.toLowerCase().includes(hotelQuery.trim().toLowerCase()) ||
          h.city.toLowerCase().includes(hotelQuery.trim().toLowerCase()) ||
          h.country.toLowerCase().includes(hotelQuery.trim().toLowerCase())
      )
    : hotels;

  return (
    <div className="space-y-12">
      {/* Hero Split Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-6 py-10 lg:grid-cols-12 lg:py-14">
          <div className="flex flex-col justify-between gap-6 lg:col-span-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-slate-500">
                Curated Properties · Direct Availability
              </p>
              <h1
                className="neser-display text-slate-900 font-bold"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)', lineHeight: 1.08 }}
              >
                Architectural stays with verified real-time room availability
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                Search open dates across boutique urban houses, waterfront pavilions,
                and mountain sanctuaries. Every reservation calculates nightly rates
                transparently and locks availability immediately.
              </p>
            </div>

            {/* Availability Search Form */}
            <form
              onSubmit={handleAvailabilitySearch}
              className="neser-card p-5 space-y-4 bg-slate-50/70"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="search-check-in"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Check-In Date
                  </label>
                  <div className="relative">
                    <input
                      id="search-check-in"
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="neser-input neser-mono"
                      required
                    />
                  </div>
                  {fieldErrors.check_in && (
                    <p className="mt-1 text-xs text-red-700">{fieldErrors.check_in[0]}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="search-check-out"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Check-Out Date
                  </label>
                  <input
                    id="search-check-out"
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
                    htmlFor="search-guests"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Guests
                  </label>
                  <select
                    id="search-guests"
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="neser-select"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="search-hotel"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Property
                  </label>
                  <select
                    id="search-hotel"
                    value={selectedHotelId}
                    onChange={(e) => setSelectedHotelId(e.target.value)}
                    className="neser-select"
                  >
                    <option value="">All Active Hotels</option>
                    {hotels.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="search-room-type"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Room Category
                  </label>
                  <select
                    id="search-room-type"
                    value={selectedRoomTypeId}
                    onChange={(e) => setSelectedRoomTypeId(e.target.value)}
                    className="neser-select"
                  >
                    <option value="">All Categories</option>
                    {roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="search-max-price"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Max Nightly Rate ($)
                  </label>
                  <input
                    id="search-max-price"
                    type="number"
                    min="1"
                    step="10"
                    placeholder="Any rate"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="neser-input neser-mono"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={searching}
                  className="neser-btn neser-btn-primary"
                >
                  <Search className="h-4 w-4" />
                  <span>{searching ? 'Checking Availability...' : 'Search Available Rooms'}</span>
                </button>

                {hasSearchedAvailability && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="neser-btn neser-btn-secondary"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  {error}
                </div>
              )}
            </form>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <ResilientImage
                src="/src/assets/images/hero_boutique_hotel_1795951083393.jpg"
                alt="Neser Courtyard House sunlit travertine lobby and olive courtyard"
                fallbackLabel="Neser Courtyard House"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Available Rooms / Room Catalog Section */}
      <section id="rooms-section" className="mx-auto max-w-7xl scroll-mt-20 px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="neser-display text-2xl font-semibold text-slate-900">
              {hasSearchedAvailability
                ? `Available Rooms (${rooms.length})`
                : 'Available Rooms & Suites'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {hasSearchedAvailability ? (
                <span>
                  Showing open inventory for{' '}
                  <span className="neser-mono font-medium text-slate-800">
                    {checkIn}
                  </span>{' '}
                  to{' '}
                  <span className="neser-mono font-medium text-slate-800">
                    {checkOut}
                  </span>{' '}
                  · {guests} {guests === 1 ? 'guest' : 'guests'}
                </span>
              ) : (
                'Select dates above for live conflict-checked pricing, or choose a room directly.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>Instant confirmation · Flexible stay dates</span>
          </div>
        </div>

        {loadingCatalog || searching ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="neser-card overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-1/2 rounded bg-slate-200" />
                  <div className="h-5 w-3/4 rounded bg-slate-200" />
                  <div className="h-4 w-full rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="neser-card flex flex-col items-center justify-center px-6 py-14 text-center">
            <Users className="h-9 w-9 text-slate-400" strokeWidth={1.5} />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              No rooms match your current criteria
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-600">
              Try adjusting your dates, lowering the guest count, or clearing the
              property and maximum nightly rate filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="neser-btn neser-btn-secondary mt-5"
            >
              Show All Active Rooms
            </button>
          </div>
        ) : (
          <div
            data-testid="rooms-grid"
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {rooms.map((room) => (
              <article
                key={room.id}
                className="neser-card flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-200 bg-slate-100">
                  <ResilientImage
                    src={room.image_url}
                    alt={`${room.hotel_name} Room ${room.room_number}`}
                    fallbackLabel={`${room.hotel_name} · Room ${room.room_number}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    {/* Zero-pill clean unboxed metadata */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>{room.hotel_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{room.hotel_city}</span>
                      <span aria-hidden="true">·</span>
                      <span className="neser-mono">Room {room.room_number}</span>
                    </div>

                    <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                      {room.room_type_name} · Up to {room.capacity} Guests
                    </h3>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {room.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
                    <div>
                      <div className="neser-mono text-lg font-semibold text-slate-900">
                        {formatCurrency(room.price_per_night)}
                        <span className="text-xs font-normal text-slate-500">
                          {' '}
                          / night
                        </span>
                      </div>
                      {room.estimated_total !== undefined && room.nights ? (
                        <div className="neser-mono mt-0.5 text-xs font-medium text-[#1E3A5F]">
                          {formatCurrency(room.estimated_total)} total ({room.nights}{' '}
                          {room.nights === 1 ? 'night' : 'nights'})
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectRoom(
                          room,
                          hasSearchedAvailability
                            ? { checkIn, checkOut, guests }
                            : { checkIn, checkOut, guests }
                        )
                      }
                      className="neser-btn neser-btn-primary"
                    >
                      Book Room {room.room_number}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Featured Hotels Directory */}
      <section id="properties-section" className="mx-auto max-w-7xl scroll-mt-20 px-6 pb-16">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="neser-display text-2xl font-semibold text-slate-900">
              Our Properties
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Filter by city or property name to inspect rooms at a specific location.
            </p>
          </div>

          <div className="w-full sm:w-64">
            <label htmlFor="hotel-filter-input" className="sr-only">
              Filter properties by name or city
            </label>
            <input
              id="hotel-filter-input"
              type="search"
              placeholder="Filter by hotel or city..."
              value={hotelQuery}
              onChange={(e) => setHotelQuery(e.target.value)}
              className="neser-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {filteredHotels.map((hotel) => (
            <article key={hotel.id} className="neser-card overflow-hidden">
              <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-200 bg-slate-100">
                <ResilientImage
                  src={hotel.image_url}
                  alt={hotel.name}
                  fallbackLabel={hotel.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{hotel.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{hotel.country}</span>
                  <span aria-hidden="true">·</span>
                  <span className="neser-mono">{hotel.room_count ?? 0} Rooms</span>
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                  {hotel.name}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {hotel.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="truncate">{hotel.address}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      const hotelIdStr = String(hotel.id);
                      setSelectedHotelId(hotelIdStr);
                      setSearching(true);
                      setError(null);
                      setFieldErrors({});
                      try {
                        const res = await api.get<ApiResponse<Room[]>>(
                          '/rooms/availability',
                          {
                            params: {
                              check_in: checkIn,
                              check_out: checkOut,
                              guests,
                              hotel_id: hotelIdStr,
                              room_type_id: selectedRoomTypeId || undefined,
                              max_price: maxPrice || undefined,
                            },
                          }
                        );
                        setRooms(res.data.data);
                        setHasSearchedAvailability(true);
                      } catch (err) {
                        setError(extractApiError(err).message);
                      } finally {
                        setSearching(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="ml-3 shrink-0 font-medium text-[#1E3A5F] hover:underline"
                  >
                    Filter Rooms
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
