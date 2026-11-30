# Neser Hospitality — Hotel Booking Management System API Documentation

**Base URL:** `/api/v1`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <token>` (JWT from `/auth/login` or `/auth/register`, or Firebase ID Token)

---

## Standard Response Envelope

### Success Response
```json
{
  "success": true,
  "message": "Booking created successfully",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "total_pages": 3
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "check_in": ["Check-in date must be in the future"]
  }
}
```

---

## 1. System
- `GET /api/v1/health` — Public health check (`200`).

## 2. Authentication
- `GET /api/v1/auth/admin-status` — Check whether initial admin setup is needed (`200`).
- `POST /api/v1/auth/claim-admin` — One-time first-run admin creation (`201`, `409` once claimed, `422`).
- `POST /api/v1/auth/register` — Register customer (`name`, `email`, `password` min 8 chars) (`201`, `409`, `422`).
- `POST /api/v1/auth/login` — Authenticate with `email` + `password` (`200`, `401`, `403`, `422`).
- `POST /api/v1/auth/logout` — Revoke current JWT `jti` or increment `token_version` (`200`, `401`).
- `GET /api/v1/auth/me` — Retrieve authenticated user profile (`200`, `401`).
- `POST /api/v1/auth/change-password` — Update password and rotate token (`200`, `401`, `422`).

## 3. Users (Bearer)
- `GET /api/v1/users` — Admin only. Paginated list with `search`, `status`, `role` filters (`200`, `403`).
- `GET /api/v1/users/:id` — Owner or Admin (`200`, `403`, `404`).
- `PATCH /api/v1/users/:id` — Update `name` / `email` (`200`, `403`, `409`, `422`).
- `PATCH /api/v1/users/:id/status` — Admin only. Set `status`: `active` or `inactive` (`200`, `403`, `404`).

## 4. Hotels
- `GET /api/v1/hotels` — Public. Filter by `search`, `city`, `country`, `status`.
- `GET /api/v1/hotels/:id` — Public. Returns hotel details and rooms.
- `POST /api/v1/hotels` — Admin only.
- `PUT /api/v1/hotels/:id` — Admin only.
- `DELETE /api/v1/hotels/:id` — Admin only (`409` if bookings exist).

## 5. Room Types
- `GET /api/v1/room-types` — Public.
- `GET /api/v1/room-types/:id` — Public.
- `POST /api/v1/room-types` — Admin only (`409` on duplicate name).
- `PUT /api/v1/room-types/:id` — Admin only.
- `DELETE /api/v1/room-types/:id` — Admin only (`409` if assigned to rooms).

## 6. Rooms & Availability
- `GET /api/v1/rooms/availability` — Public. Query params: `check_in` (`YYYY-MM-DD`, future), `check_out` (`> check_in`), `guests`, optional `hotel_id`, `room_type_id`, `min_price`, `max_price`. Excludes inactive hotels/rooms and overlapping `pending`/`confirmed` bookings.
- `GET /api/v1/rooms` — Public. Filter by `hotel_id`, `room_type_id`, `status`, `capacity`, `min_price`, `max_price`.
- `GET /api/v1/rooms/:id` — Public.
- `POST /api/v1/rooms` — Admin only (`409` on duplicate `(hotel_id, room_number)`).
- `PUT /api/v1/rooms/:id` — Admin only.
- `DELETE /api/v1/rooms/:id` — Admin only (`409` if bookings exist).

## 7. Bookings (Bearer)
- `POST /api/v1/bookings` — Transactional reservation creation with PostgreSQL `FOR UPDATE` row lock preventing double booking. Calculates `nights` and `total_price` on the backend.
- `GET /api/v1/bookings` — Customer sees own bookings; Admin sees all.
- `GET /api/v1/bookings/:id` — Owner or Admin.
- `PATCH /api/v1/bookings/:id` — Update dates/guests/special_requests (`409` on conflict).
- `PATCH /api/v1/bookings/:id/cancel` — Cancels `pending` or `confirmed` booking (`400` if `completed` or already `cancelled`).
- `PATCH /api/v1/bookings/:id/status` — Admin only.
- `GET /api/v1/bookings/:id/payment` — Payment history for booking.

## 8. Payments (Bearer)
- `POST /api/v1/payments` — Create payment record (`payment_method`: `bank_transfer` | `credit_card` | `e_wallet`). Prevents duplicate payment (`409`).
- `POST /api/v1/payments/:id/process` — Transactional simulation (`outcome`: `success` | `failed` | `refund`). On `success`, payment becomes `paid` and booking transitions to `confirmed`. On `failed`, booking remains unchanged.
- `GET /api/v1/payments` — Customer sees own; Admin sees all.
- `GET /api/v1/payments/:id` — Owner or Admin.

## 9. Dashboard (Admin Only)
- `GET /api/v1/dashboard/summary` — Live PostgreSQL counts for customers, hotels, rooms, bookings by status, successful payments, and total revenue.
