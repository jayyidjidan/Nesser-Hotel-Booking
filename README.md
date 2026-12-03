
# Neser Hospitality — Hotel Booking Management System

A full-stack hotel booking management application with a customer-facing property discovery and reservation experience, an administrator operations console, and a RESTful API for managing hotels, room inventory, bookings, and payment records.

**Repository:** [jayyidjidan/Nesser-Hotel-Booking](https://github.com/jayyidjidan/Nesser-Hotel-Booking)  
**API version:** v1  
**API endpoint currently used by the Postman example environment:** https://nesser-755511281614.asia-southeast1.run.app

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [Roles and Access Control](#roles-and-access-control)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Database Design](#database-design)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [REST API Overview](#rest-api-overview)
- [Booking and Payment Logic](#booking-and-payment-logic)
- [Testing](#testing)
- [Postman API Testing](#postman-api-testing)
- [Deployment Notes](#deployment-notes)
- [Current Limitations and Test Status](#current-limitations-and-test-status)
- [Documentation](#documentation)

## Project Overview

Neser Hospitality is a hotel booking management system built around two connected workflows:

1. **Customer booking experience:** visitors can browse hotel properties, explore room types, check room availability for selected dates and guest counts, register or sign in, create reservations, manage their bookings, and review payment records.
2. **Hotel administration:** administrators can monitor operational metrics and manage hotel properties, room categories, rooms, customer accounts, reservations, and payment records through a dedicated operations console.

The frontend and REST API are served by an Express application. During development, Express uses Vite's development middleware. In production mode, the server serves the built frontend from the dist directory and exposes the REST API under /api/v1.

## Core Features

### Customer Experience

- **Property discovery:** browse active hotel properties and view property details.
- **Room exploration:** view room categories, capacity, nightly pricing, descriptions, and images.
- **Availability search:** search by check-in/check-out dates and guest count, with optional hotel, room type, and price filters.
- **Registration and sign-in:** create a customer account or authenticate with email/password. Google sign-in is integrated through Firebase Authentication.
- **Booking management:** create reservations, view personal booking history, update booking details, and cancel eligible bookings.
- **Payment history:** view payment references, booking references, payment methods, amounts, statuses, and timestamps.
- **Profile management:** update account profile information and change the account password.

### Administrator Operations

The administrator console provides operational views for:

- **Dashboard:** customer and hotel counts, room counts, booking counts by status, successful payment count, and total revenue.
- **Hotel management:** create, view, update, and delete hotel properties.
- **Room type management:** manage room categories and descriptions.
- **Room management:** manage room inventory, room numbers, capacity, nightly prices, and status.
- **Booking management:** view reservations and manage booking status.
- **Payment management:** inspect payment records and their relationship to bookings.
- **Customer management:** view customer records and manage account status.
- **API documentation:** inspect the API reference and run a health check from the application.

## Roles and Access Control

| Role | Main access |
|---|---|
| Guest | Browse properties, rooms, and public availability information; register or sign in. |
| Customer | Guest capabilities plus access to their own profile, bookings, and payment history. Protected resources are subject to ownership rules. |
| Admin | Access the operations console, dashboard, customer directory, and administrative hotel, room type, room, booking, and payment operations. |

Authorization is enforced by the API, not only by frontend navigation. Protected routes apply authentication, role, and/or resource ownership checks.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Styling and UI | Tailwind CSS 4, custom Neser design styles, Lucide React |
| Backend | Node.js, Express 4, TypeScript |
| Database | PostgreSQL |
| ORM and schema | Drizzle ORM, Drizzle Kit |
| Authentication | JWT, bcryptjs, Firebase Authentication, Firebase Admin |
| HTTP client | Axios |
| Testing | Node.js built-in test runner for booking rules; Postman for REST API testing |
| Package lockfile | Bun lockfile (bun.lock) |

## Architecture

~~~text
┌───────────────────────────────────────────────────────┐
│                    Browser Client                     │
│                                                       │
│  React + TypeScript + Vite + Tailwind CSS             │
│  Explore · Auth · Bookings · Payments · Admin Console │
└──────────────────────────┬────────────────────────────┘
                           │ HTTP / JSON
                           ▼
┌───────────────────────────────────────────────────────┐
│                 Express Application                   │
│                                                       │
│  Vite middleware (development) / static dist (prod)   │
│  REST API: /api/v1                                    │
│  CORS · Auth middleware · Role/ownership checks       │
└──────────────────────────┬────────────────────────────┘
                           │ Drizzle ORM
                           ▼
┌───────────────────────────────────────────────────────┐
│                    PostgreSQL                         │
│                                                       │
│  users · revoked_tokens · hotels · room_types         │
│  rooms · bookings · payments                          │
└───────────────────────────────────────────────────────┘

External identity integration:
Firebase Authentication / Firebase Admin
~~~

### Request Flow

1. The React application sends JSON requests to the same Express host under /api/v1.
2. Express routes public requests directly and validates protected requests through authentication middleware.
3. JWT or Firebase ID tokens identify authenticated users. Role and ownership rules are checked by protected routes.
4. Route handlers read and update PostgreSQL through Drizzle ORM.
5. API responses use a consistent JSON success/error envelope.

## Database Design

The database schema is defined in [src/db/schema.ts](src/db/schema.ts).

| Entity | Purpose | Main relationship |
|---|---|---|
| users | Customer and administrator accounts, identity, role, status, and token version. | A user can have many bookings. |
| revoked_tokens | Stores revoked JWT identifiers and their expiration timestamps. | Supports logout and token revocation. |
| hotels | Hotel property information and active/inactive status. | A hotel has many rooms. |
| room_types | Categories such as Standard, Deluxe, Suite, and Family. | A room type can be assigned to many rooms. |
| rooms | Room number, property, type, capacity, nightly rate, and status. | A room can have many bookings. |
| bookings | Reservation owner, room, stay dates, guest count, calculated price, and booking status. | A booking belongs to a customer and a room; it can have payment records. |
| payments | Payment reference, booking, amount, payment method, status, and paid timestamp. | A payment belongs to a booking. |

### Seed Data

The server calls ensureSeedData() before handling the first non-health API data request. The seed initializes the sample catalog when the hotels table is empty. The health endpoint does not require this seed step.

### Database Schema and Migrations

The Drizzle schema is maintained in src/db/schema.ts, and Drizzle Kit configuration is in src/db/drizzle.config.ts. The repository currently does not include a committed drizzle/ migration history or database migration scripts in package.json. For a fresh database, the schema must be applied before the application can use the database. See the database variable notes below.

## Project Structure

~~~text
.
├── docs/
│   └── API_DOCUMENTATION.md
├── postman/
│   ├── Nesser.postman_collection.json
│   ├── Nesser.postman_environment.example.json
│   ├── README.md
│   ├── .gitignore
│   └── reports/
│       └── RUN-2-2026-12-03.md
├── public/
│   └── assets/aistudio/
│       └── PRD_Hotel_Booking_Management_System_1974018a.md
├── src/
│   ├── assets/images/
│   ├── components/
│   │   ├── AdminConsole.tsx
│   │   ├── ApiDocsView.tsx
│   │   ├── AuthView.tsx
│   │   ├── BookingModal.tsx
│   │   ├── BookingsView.tsx
│   │   ├── ExploreView.tsx
│   │   ├── PaymentsView.tsx
│   │   └── TopBar.tsx
│   ├── context/AuthContext.tsx
│   ├── db/
│   │   ├── drizzle.config.ts
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   └── seed.ts
│   ├── lib/
│   │   ├── firebase-admin.ts
│   │   └── firebase.ts
│   ├── server/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── utils/
│   ├── services/api.ts
│   ├── styles/
│   ├── types/
│   └── utils/
│       ├── bookingRules.ts
│       └── bookingRules.test.ts
├── .env.example
├── firebase-applet-config.json
├── package.json
├── server.ts
├── vite.config.ts
└── README.md
~~~

## Getting Started

### Prerequisites

- Node.js runtime compatible with the project toolchain.
- PostgreSQL database.
- npm or Bun.
- Firebase project configuration if Google sign-in / Firebase authentication is enabled.

### 1. Clone the repository

~~~bash
git clone https://github.com/jayyidjidan/Nesser-Hotel-Booking.git
cd Nesser-Hotel-Booking
~~~

### 2. Install dependencies

Using Bun (the repository includes bun.lock):

~~~bash
bun install --frozen-lockfile
~~~

Alternatively, using npm:

~~~bash
npm install
~~~

### 3. Configure environment variables

Copy the example file:

~~~bash
cp .env.example .env
~~~

Open .env and configure the PostgreSQL connection and application settings. The runtime database client reads SQL_HOST, SQL_PORT, SQL_USER, SQL_PASSWORD, and SQL_DB_NAME.

**Important:** the current .env.example does not yet list all PostgreSQL runtime variables. Add them to your local .env file; do not commit the populated file.

### 4. Prepare the database

Create a PostgreSQL database and user, then make sure the schema from src/db/schema.ts has been applied. The Drizzle Kit configuration expects SQL_HOST, SQL_DB_NAME, SQL_ADMIN_USER, and SQL_ADMIN_PASSWORD when invoking Drizzle Kit.

The runtime connection uses SQL_USER and SQL_PASSWORD; the Drizzle Kit configuration uses the separate SQL_ADMIN_USER and SQL_ADMIN_PASSWORD variables. Configure both pairs when you need both runtime access and schema/migration commands.

The configured seed step adds sample catalog data when the hotel table is empty.

### 5. Run the application

Development mode (Express + Vite middleware):

~~~bash
npm run dev
~~~

Or, with Bun:

~~~bash
bun run dev
~~~

The server defaults to port 3000. Open:

- Frontend: [http://localhost:3000](http://localhost:3000)
- API health check: [http://localhost:3000/api/v1/health](http://localhost:3000/api/v1/health)

## Environment Variables

The following variables are read by the application or its database tooling.

| Variable | Purpose |
|---|---|
| PORT | Express listening port. Defaults to 3000. |
| APP_URL | Configured application origin used by CORS. |
| FRONTEND_URL | Optional additional frontend origin allowed by CORS. |
| SQL_HOST | PostgreSQL host used by the runtime connection and Drizzle Kit. |
| SQL_PORT | PostgreSQL port used by the runtime connection. |
| SQL_USER | PostgreSQL runtime username. |
| SQL_PASSWORD | PostgreSQL runtime password. |
| SQL_DB_NAME | PostgreSQL database name. |
| SQL_ADMIN_USER | Database username used by Drizzle Kit configuration. |
| SQL_ADMIN_PASSWORD | Database password used by Drizzle Kit configuration. |
| JWT_SECRET | Stable secret used to sign local JWTs. Configure this explicitly for persistent deployments. |
| JWT_EXPIRES_IN | JWT lifetime; source default is 1d. |
| ADMIN_EMAIL | Email used by Firebase user synchronization to identify the configured administrator. |
| ADMIN_PASSCODE | When configured, disables first-run claim-admin registration and indicates admin management through environment configuration. |
| FIREBASE_PROJECT_ID | Optional Firebase project ID for Firebase Admin. The code can also resolve the project ID from the Firebase app config or Google Cloud environment. |
| GEMINI_API_KEY | Present in .env.example for Gemini API integrations where enabled. |

The frontend Firebase SDK reads firebase-applet-config.json. Use the Firebase project configuration that belongs to your deployment and enable the required sign-in provider in Firebase Authentication.

**Security:** never commit .env, database passwords, JWT secrets, Firebase service-account private keys, Postman local environments, or live access tokens.

## Available Scripts

These scripts are defined in package.json.

| Command | Purpose |
|---|---|
| npm run dev | Start the Express server with Vite middleware for development. |
| npm run build | Build the frontend with Vite into dist/. |
| npm run preview | Run Vite's frontend preview server. |
| npm start | Run the configured node server.ts start command. |
| npm run lint | Run tsc --noEmit (TypeScript type-checking; no separate ESLint script is configured). |
| npm run clean | Remove build output and generated server.js using the configured shell command. |

## REST API Overview

All REST endpoints are prefixed with /api/v1. The detailed request schemas, response fields, and status codes are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

| Module | Main endpoints | Access |
|---|---|---|
| Health | GET /health | Public |
| Authentication | GET /auth/admin-status, POST /auth/claim-admin, POST /auth/register, POST /auth/login, POST /auth/logout, GET /auth/me, POST /auth/change-password | Mostly public entry points; session endpoints require authentication |
| Users | GET /users, GET /users/:id, PATCH /users/:id, PATCH /users/:id/status | Admin or resource owner depending on endpoint |
| Hotels | GET /hotels, GET /hotels/:id, POST /hotels, PUT /hotels/:id, DELETE /hotels/:id | Reads public; writes Admin |
| Room Types | GET /room-types, GET /room-types/:id, POST /room-types, PUT /room-types/:id, DELETE /room-types/:id | Reads public; writes Admin |
| Rooms | GET /rooms, GET /rooms/:id, GET /rooms/availability, POST /rooms, PUT /rooms/:id, DELETE /rooms/:id | Reads public; writes Admin |
| Bookings | POST /bookings, GET /bookings, GET /bookings/:id, PATCH /bookings/:id, PATCH /bookings/:id/cancel, PATCH /bookings/:id/status, GET /bookings/:id/payment | Authenticated; owner/Admin rules apply |
| Payments | POST /payments, POST /payments/:id/process, GET /payments, GET /payments/:id | Authenticated; owner/Admin rules apply |
| Dashboard | GET /dashboard/summary | Admin only |

### Authentication

Protected API requests use:

~~~http
Authorization: Bearer <JWT-or-Firebase-ID-Token>
~~~

The API supports application-issued JWTs and Firebase ID tokens. Local email/password accounts are stored with bcrypt password hashes. JWT logout/revocation and token-version checks are implemented in the authentication middleware.

### Standard Response Format

Success:

~~~json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "data": {}
}
~~~

Error:

~~~json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "field": ["Explanation of the validation error"]
  }
}
~~~

Paginated list endpoints can also include a meta object with page, limit, total, and total page values.

## Booking and Payment Logic

- Check-in dates must be valid future dates in YYYY-MM-DD format.
- Check-out must be later than check-in; the system calculates the number of nights.
- Booking totals are calculated by the backend using nightly price multiplied by the number of nights.
- Booking creation uses a PostgreSQL transaction and a row lock on the selected room to protect against concurrent double booking.
- Pending and confirmed bookings block overlapping availability. Cancelled and completed bookings do not block the availability calculation.
- A booking can be cancelled only while it is pending or confirmed.
- Payment methods accepted by the API are bank_transfer, credit_card, and e_wallet.
- The payment process endpoint simulates outcomes (success, failed, or refund). A successful payment marks the payment as paid and confirms the booking.
- This repository implements payment simulation; it does not document a live payment-gateway integration.

## Testing

### Booking Business-Rule Tests

Unit tests for date validation, night and price calculation, date-range overlap, availability blocking, and booking/payment state rules are located in:

src/utils/bookingRules.test.ts

The tests use Node.js's built-in test framework. The project does not currently define a dedicated test script in package.json. With dependencies installed, run:

~~~bash
node --import tsx --test src/utils/bookingRules.test.ts
~~~

### Type Checking

~~~bash
npm run lint
~~~

This command is configured as tsc --noEmit.

## Postman API Testing

The Postman suite is maintained in the [postman/](postman/) directory.

- [Postman collection](postman/Nesser.postman_collection.json)
- [Sanitized environment template](postman/Nesser.postman_environment.example.json)
- [Postman usage guide](postman/README.md)
- [Run 2 report](postman/reports/RUN-2-2026-12-03.md)

To import the suite, import the collection and Nesser.postman_environment.example.json into Postman. Duplicate the example environment locally and provide private credentials only in the local copy.

The recorded Run 2 execution on **03 December 2026** produced:

<img width="1920" height="1080" alt="Screenshot (843)" src="https://github.com/user-attachments/assets/904fcb73-b1f1-4886-91b8-088c05df2047" />


| Metric | Result |
|---|---:|
| Requests executed | 146 |
| Assertions passed | 275 |
| Assertions failed | 82 |
| Total assertions | 357 |
| Assertion pass rate | 77.03% |

This is an interim test snapshot, not a final quality sign-off. Availability tests passed in that run, while authentication state, resource fixture dependencies, hotel creation validation, booking requests, and payment errors still require follow-up. See the detailed report for findings.

**Important:** the Postman collection contains write and delete requests. Run it only against a controlled test database/environment. The sample environment points to the API deployment configured for the test suite; do not run destructive tests against production data.

## Deployment Notes

The server is structured to run behind a reverse proxy or Cloud Run-style environment:

- It trusts one proxy hop for forwarded protocol/IP headers.
- The Express server binds to 0.0.0.0 and uses PORT (default 3000).
- In production mode (NODE_ENV=production), the server serves static files from dist/ and falls back to dist/index.html for frontend routes.
- Build the frontend with npm run build before starting the production server.
- Configure CORS using APP_URL and, when needed, FRONTEND_URL.
- Use a persistent JWT_SECRET so tokens remain verifiable across server restarts and instances.
- Configure PostgreSQL connectivity and Firebase project settings through secure deployment environment variables.

The deployed API URL shown above is the one currently configured in the Postman example environment; deployment ownership, hosting configuration, and production readiness should be verified in the target cloud project.

## Current Limitations and Test Status

- The latest documented Postman run in this repository is Run 2 (03 December 2026), with a 77.03% assertion pass rate. It contains failing assertions and should be treated as work in progress.
- Some Postman requests depend on fixture IDs that must be populated from a prepared test dataset or generated by setup requests.
- Database schema is present in Drizzle source, but a committed migration history and migration scripts are not currently present in the repository.
- The runtime database connection and Drizzle Kit configuration use different environment variable names for database credentials (SQL_USER/SQL_PASSWORD versus SQL_ADMIN_USER/SQL_ADMIN_PASSWORD).
- The current .env.example does not list every variable required for a local PostgreSQL runtime connection.

These items are documented so contributors can distinguish implemented functionality from setup and test-automation work that remains.

## Documentation

- [API Documentation](docs/API_DOCUMENTATION.md)
- [Product Requirements Document (PRD)](public/assets/aistudio/PRD_Hotel_Booking_Management_System_1974018a.md)
- [Postman Testing Guide](postman/README.md)
- [Run 2 API Test Report](postman/reports/RUN-2-2026-12-03.md)

---

Made for the Neser Hospitality Hotel Booking Management System.
