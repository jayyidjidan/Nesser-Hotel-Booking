# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# HOTEL BOOKING MANAGEMENT SYSTEM

**Project Name:** Hotel Booking Management System\
**Document Version:** 2.0\
**Project Type:** Full-Stack Web Application\
**Development Approach:** API-First Architecture\
**Document Status:** Final Development Specification\
**Primary Objective:** Application Development for API Functional and
Performance Testing

------------------------------------------------------------------------

# 1. PROJECT OVERVIEW

## 1.1 Project Description

Hotel Booking Management System adalah aplikasi berbasis web yang
digunakan untuk mengelola operasional hotel dan proses pemesanan kamar
secara digital.

Aplikasi memungkinkan customer untuk mencari hotel, melihat informasi
kamar, memeriksa ketersediaan kamar, membuat reservasi, dan melakukan
simulasi pembayaran.

Selain itu, aplikasi menyediakan fitur administrator untuk mengelola
data hotel, kamar, customer, reservasi, transaksi, dan informasi
operasional lainnya.

Aplikasi dikembangkan menggunakan pendekatan API-first. Seluruh business
logic, validasi, autentikasi, dan pengelolaan data diproses melalui
RESTful API.

Aplikasi ini akan menjadi System Under Test (SUT) dalam project Quality
Assurance Automation yang menggunakan:

-   Postman untuk Functional API Testing.
-   Newman untuk menjalankan Postman Collection secara otomatis.
-   Apache JMeter untuk Performance Testing dan Load Testing.

## 1.2 Project Objectives

1.  Mengembangkan aplikasi hotel booking yang memiliki proses bisnis
    pemesanan kamar secara end-to-end.
2.  Mengimplementasikan RESTful API untuk seluruh fitur aplikasi.
3.  Mengimplementasikan authentication dan role-based authorization.
4.  Mengelola data hotel, kamar, customer, booking, dan payment
    menggunakan PostgreSQL.
5.  Mengimplementasikan validasi input dan business logic pada setiap
    proses.
6.  Memastikan konsistensi data antara booking dan payment.
7.  Menyediakan data untuk kebutuhan functional dan performance testing.
8.  Menghasilkan aplikasi yang dapat dijalankan secara lokal dan
    dipersiapkan untuk deployment.
9.  Menyediakan dokumentasi API sebagai acuan pengembangan dan
    pengujian.

## 1.3 Project Scope

Project mencakup tiga area utama:

**A. Backend Development** - RESTful API. - Authentication dan
authorization. - Business logic. - Database management. - Data
validation. - Error handling.

**B. Frontend Development** - Implementasi aplikasi web. - Integrasi
dengan backend API. - Integrasi CSS design system yang disediakan
project owner. - Implementasi fitur berdasarkan UI/UX design yang
disediakan project owner.

**C. Application Quality Requirements** - API harus dapat diuji melalui
Postman. - API harus mendukung automated testing melalui Newman. - API
harus dapat diuji performanya menggunakan Apache JMeter.

## 1.4 Target Users

Aplikasi memiliki dua role utama:

1.  Customer.
2.  Administrator.

------------------------------------------------------------------------

# 2. TECHNOLOGY STACK

## 2.1 Frontend

  Technology   Purpose
  ------------ -------------------------------------
  React.js     Frontend application
  Vite         Frontend development and build tool
  JavaScript   Programming language
  CSS          Application styling
  Axios        HTTP client for API integration

Frontend harus menggunakan CSS design system yang diberikan oleh project
owner.

## 2.2 Backend

  Technology   Purpose
  ------------ ----------------------
  Node.js      JavaScript runtime
  Express.js   Backend framework
  JavaScript   Programming language
  Prisma ORM   Database ORM
  JWT          Authentication
  bcrypt       Password hashing

## 2.3 Database

  Technology          Purpose
  ------------------- ----------------------------
  PostgreSQL          Relational database
  Prisma Migrations   Database schema management
  Prisma Seed         Initial and testing data

## 2.4 API Testing

  Technology      Purpose
  --------------- ----------------------------------------
  Postman         Functional API testing
  Newman          Automated Postman collection execution
  Apache JMeter   Performance and load testing

## 2.5 Development and Version Control

-   Visual Studio Code.
-   Git.
-   GitHub.
-   npm.
-   Environment variables.

------------------------------------------------------------------------

# 3. DESIGN SYSTEM AND FRONTEND REQUIREMENTS

## 3.1 Mandatory CSS Design System

Project owner menyediakan file CSS bernama:

`neser-design-system.css`

File tersebut merupakan design system wajib yang harus digunakan dalam
pengembangan frontend aplikasi.

Developer wajib mengambil dan mengintegrasikan file tersebut ke dalam
frontend project.

Developer tidak diperbolehkan membuat ulang atau mengganti design system
yang sudah disediakan tanpa persetujuan project owner.

## 3.2 CSS Design System Structure

File CSS yang diberikan terdiri dari empat bagian utama.

### A. Primitive Design Tokens

Mencakup:

-   Color palette.
-   Typography.
-   Font family.
-   Font size.
-   Font weight.
-   Line height.
-   Spacing.
-   Border radius.
-   Border width.
-   Shadow.
-   Control dimensions.
-   Icon dimensions.
-   Gradients.
-   Motion and transition.

### B. Semantic Design Tokens

Mencakup:

-   Brand colors.
-   Accent colors.
-   Text colors.
-   Surface colors.
-   Background colors.
-   Border colors.
-   Status indicator colors.
-   Toggle colors.
-   Calendar colors.

### C. Component Tokens

Mencakup konfigurasi komponen:

-   Button.
-   Search.
-   Select.
-   Input cell.
-   Navigation.
-   Card.
-   Statistic card.
-   Table.
-   Toggle.
-   Divider.

### D. Component Styles

Mencakup reusable CSS classes:

-   Typography utilities.
-   Application shell.
-   Buttons.
-   Search fields.
-   Avatar.
-   Select.
-   Statistic cards.
-   Content cards.
-   Tables.
-   Toggle.
-   Sidebar and navigation.
-   Mini calendar.
-   Promotional card.

## 3.3 CSS Integration Requirements

Ketentuan implementasi:

1.  File `neser-design-system.css` harus dimasukkan ke dalam frontend
    repository.
2.  File harus di-import ke dalam aplikasi frontend.
3.  CSS variables yang sudah tersedia harus digunakan kembali.
4.  Existing CSS classes harus digunakan apabila relevan dengan
    implementasi komponen.
5.  Developer tidak boleh membuat duplikasi styling yang sebenarnya
    sudah tersedia.
6.  Custom CSS harus dipisahkan dari file design system asli.
7.  File design system asli tidak boleh dimodifikasi tanpa persetujuan
    project owner.
8.  Implementasi frontend harus mengikuti desain yang diberikan project
    owner.
9.  Developer tidak bertanggung jawab untuk membuat desain UI/UX baru.

## 3.4 CSS File Structure

File CSS wajib ditempatkan pada direktori berikut:

``` text
frontend/
└── src/
    └── styles/
        ├── neser-design-system.css
        └── custom.css
```

File `neser-design-system.css` merupakan sumber design system utama.

File `custom.css` digunakan untuk kebutuhan styling tambahan yang tidak
tersedia pada design system.

## 3.5 Frontend Development Responsibilities

Developer bertanggung jawab untuk:

-   Mengimplementasikan desain yang diberikan project owner.
-   Menghubungkan frontend dengan REST API.
-   Mengimplementasikan autentikasi pada frontend.
-   Mengelola state dan data aplikasi.
-   Mengimplementasikan validasi input pada frontend.
-   Menangani loading state dan error response.
-   Menggunakan CSS design system yang sudah disediakan.

Project owner bertanggung jawab atas penyediaan UI/UX design dan
spesifikasi visual aplikasi.

------------------------------------------------------------------------

# 4. USER ROLES AND ACCESS CONTROL

## 4.1 Customer

Customer merupakan pengguna yang melakukan pemesanan kamar hotel.

Customer memiliki akses untuk:

**Authentication** - Register account. - Login. - Logout. - Melihat
informasi akun sendiri.

**Profile Management** - Melihat profil. - Mengubah informasi profil. -
Mengubah password.

**Hotel and Room** - Melihat daftar hotel. - Melihat detail hotel. -
Melihat daftar kamar. - Melihat detail kamar. - Mencari kamar
berdasarkan kriteria. - Memeriksa ketersediaan kamar.

**Booking** - Membuat booking. - Melihat riwayat booking sendiri. -
Melihat detail booking. - Memperbarui booking yang memenuhi ketentuan. -
Membatalkan booking yang memenuhi ketentuan.

**Payment** - Membuat pembayaran. - Memproses simulasi pembayaran. -
Melihat riwayat pembayaran. - Melihat detail pembayaran.

## 4.2 Administrator

Administrator memiliki akses penuh terhadap pengelolaan aplikasi.

**Dashboard** - Melihat ringkasan operasional. - Melihat total
customer. - Melihat total hotel. - Melihat total kamar. - Melihat total
booking. - Melihat statistik pembayaran dan pendapatan.

**User Management** - Melihat seluruh customer. - Melihat detail
customer. - Memperbarui data customer. - Mengubah status akun customer.

**Hotel Management** - Membuat hotel. - Melihat seluruh hotel. - Melihat
detail hotel. - Memperbarui hotel. - Menghapus hotel.

**Room Management** - Membuat kamar. - Melihat seluruh kamar. - Melihat
detail kamar. - Memperbarui kamar. - Menghapus kamar. - Mengubah status
kamar.

**Booking Management** - Melihat seluruh booking. - Melihat detail
booking. - Memperbarui status booking. - Membatalkan booking sesuai
ketentuan.

**Payment Management** - Melihat seluruh pembayaran. - Melihat detail
pembayaran. - Melihat riwayat transaksi.

------------------------------------------------------------------------

# 5. FUNCTIONAL REQUIREMENTS

## 5.1 Authentication and Authorization

### Features

-   Customer registration.
-   Customer login.
-   Administrator login.
-   JWT access token generation.
-   Authentication middleware.
-   Role-based authorization.
-   Protected API endpoints.
-   Logout.
-   Token invalidation.

### Business Rules

1.  Email harus unik.
2.  Password harus memenuhi persyaratan keamanan.
3.  Password harus disimpan menggunakan hashing.
4.  Login harus memvalidasi email dan password.
5.  Akun inactive tidak dapat melakukan login.
6.  Customer tidak dapat mengakses administrator endpoints.
7.  Request tanpa token valid harus ditolak.
8.  Token yang sudah tidak valid atau kedaluwarsa tidak boleh digunakan.
9.  Logout harus menginvalidasi sesi atau token sesuai strategi
    authentication yang digunakan.

## 5.2 User Management

### Features

-   Create customer.
-   Retrieve customer profile.
-   Update customer profile.
-   Change password.
-   Retrieve all customers.
-   Retrieve customer by ID.
-   Update customer status.

### Business Rules

1.  Customer hanya dapat melihat dan memperbarui profil sendiri.
2.  Administrator dapat mengakses pengelolaan seluruh customer.
3.  Email tidak boleh duplikat.
4.  Password harus di-hash sebelum disimpan.
5.  User inactive tidak dapat melakukan autentikasi.
6.  User ID harus valid dan terdaftar.

## 5.3 Hotel Management

### Features

-   Create hotel.
-   Retrieve all hotels.
-   Retrieve hotel detail.
-   Update hotel.
-   Delete hotel.
-   Search hotel.
-   Filter hotel berdasarkan lokasi.
-   Filter hotel berdasarkan status.

### Hotel Attributes

-   Hotel ID.
-   Hotel name.
-   Description.
-   Address.
-   City.
-   Country.
-   Contact number.
-   Hotel status.
-   Created at.
-   Updated at.

### Business Rules

1.  Hotel name wajib diisi.
2.  Address wajib diisi.
3.  Hotel harus memiliki data yang valid.
4.  Hotel inactive tidak dapat menerima booking baru.
5.  Hotel yang masih memiliki data reservasi tidak boleh dihapus secara
    sembarangan.
6.  Penghapusan data harus mempertimbangkan hubungan dengan tabel lain.

## 5.4 Room Type Management

### Features

-   Create room type.
-   Retrieve all room types.
-   Retrieve room type detail.
-   Update room type.
-   Delete room type.

### Room Type Attributes

-   Room type ID.
-   Room type name.
-   Description.
-   Created at.
-   Updated at.

### Available Room Types

-   Standard.
-   Deluxe.
-   Suite.
-   Family.

### Business Rules

1.  Nama room type harus unik.
2.  Room type harus tersedia sebelum kamar dibuat.
3.  Room type yang masih digunakan oleh kamar tidak boleh dihapus secara
    sembarangan.

## 5.5 Room Management

### Features

-   Create room.
-   Retrieve all rooms.
-   Retrieve room detail.
-   Update room.
-   Delete room.
-   Filter rooms by hotel.
-   Filter rooms by room type.
-   Filter rooms by status.
-   Search available rooms.

### Room Attributes

-   Room ID.
-   Hotel ID.
-   Room type ID.
-   Room number.
-   Capacity.
-   Price per night.
-   Description.
-   Room status.
-   Created at.
-   Updated at.

### Business Rules

1.  Room number harus unik dalam satu hotel.
2.  Room harus memiliki hotel yang valid.
3.  Room harus memiliki room type yang valid.
4.  Capacity harus lebih besar dari nol.
5.  Price per night harus lebih besar dari nol.
6.  Inactive room tidak dapat dipesan.
7.  Room yang memiliki reservasi tidak boleh dihapus tanpa
    mempertimbangkan data booking.

## 5.6 Room Availability

### Features

-   Search available rooms.
-   Filter berdasarkan hotel.
-   Filter berdasarkan check-in date.
-   Filter berdasarkan check-out date.
-   Filter berdasarkan jumlah tamu.
-   Filter berdasarkan room type.
-   Filter berdasarkan harga.

### Business Rules

1.  Check-in date harus lebih besar dari tanggal saat ini.
2.  Check-out date harus lebih besar dari check-in date.
3.  Room harus memiliki kapasitas yang mencukupi.
4.  Room tidak boleh memiliki booking confirmed yang bertabrakan dengan
    periode pemesanan.
5.  Booking cancelled tidak memblokir ketersediaan kamar.
6.  Booking completed tetap menjadi histori dan tidak memblokir tanggal
    baru yang tidak bertabrakan.
7.  Pemeriksaan availability harus mempertimbangkan periode tanggal
    reservasi.
8.  Perhitungan availability harus dilakukan oleh backend.

## 5.7 Booking Management

### Features

-   Create booking.
-   Retrieve all bookings.
-   Retrieve booking detail.
-   Retrieve booking history.
-   Update booking.
-   Cancel booking.
-   Update booking status.

### Booking Attributes

-   Booking ID.
-   Booking reference.
-   Customer ID.
-   Room ID.
-   Check-in date.
-   Check-out date.
-   Number of guests.
-   Number of nights.
-   Price per night.
-   Total price.
-   Booking status.
-   Special requests.
-   Created at.
-   Updated at.

### Booking Status

-   Pending.
-   Confirmed.
-   Cancelled.
-   Completed.

### Business Rules

1.  Customer harus terautentikasi.
2.  Room harus tersedia dan aktif.
3.  Booking date harus valid.
4.  Jumlah tamu tidak boleh melebihi kapasitas kamar.
5.  Total price harus dihitung oleh backend.
6.  Customer tidak dapat mengubah booking milik customer lain.
7.  Customer hanya dapat membatalkan booking sesuai ketentuan.
8.  Booking cancelled tidak dapat diproses pembayarannya.
9.  Booking completed tidak dapat dibatalkan.
10. Booking reference harus unik.
11. Sistem harus mencegah double booking.
12. Proses pembuatan booking harus menggunakan database transaction atau
    mekanisme concurrency control yang sesuai.

### Booking Price Calculation

Total booking dihitung berdasarkan:

`Total Price = Price Per Night × Number of Nights`

Biaya dihitung berdasarkan harga kamar yang berlaku ketika reservasi
dibuat.

## 5.8 Payment Management

Payment merupakan simulasi pembayaran dan tidak menggunakan payment
gateway eksternal.

### Features

-   Create payment.
-   Retrieve all payments.
-   Retrieve payment detail.
-   Retrieve payment by booking.
-   Process payment.
-   Simulate successful payment.
-   Simulate failed payment.
-   View payment history.

### Payment Attributes

-   Payment ID.
-   Booking ID.
-   Payment reference.
-   Amount.
-   Payment method.
-   Payment status.
-   Payment timestamp.
-   Created at.
-   Updated at.

### Payment Methods

-   Bank Transfer.
-   Credit Card.
-   E-Wallet.

### Payment Status

-   Pending.
-   Paid.
-   Failed.
-   Refunded.

### Business Rules

1.  Hanya booking yang memenuhi ketentuan yang dapat dibayar.
2.  Payment amount harus sesuai dengan total booking.
3.  Satu booking tidak boleh dibayar dua kali.
4.  Successful payment akan mengubah booking status menjadi Confirmed.
5.  Failed payment tidak boleh mengubah booking menjadi Confirmed.
6.  Payment record harus disimpan sebagai histori transaksi.
7.  Payment yang sudah berhasil tidak boleh diproses ulang.
8.  Refund hanya dapat dilakukan sesuai status dan ketentuan transaksi.
9.  Proses pembayaran dan perubahan status booking harus konsisten
    menggunakan database transaction.

## 5.9 Dashboard Summary

Dashboard menyediakan data ringkasan operasional untuk administrator.

### Features

-   Total customers.
-   Total hotels.
-   Total rooms.
-   Total bookings.
-   Pending bookings.
-   Confirmed bookings.
-   Cancelled bookings.
-   Completed bookings.
-   Total successful payments.
-   Total revenue.

### Business Rules

1.  Seluruh informasi harus diambil dari database.
2.  Total booking harus berdasarkan data aktual.
3.  Revenue hanya menghitung transaksi pembayaran yang berhasil.
4.  Data dashboard hanya dapat diakses administrator.

------------------------------------------------------------------------

# 6. REST API REQUIREMENTS

## 6.1 API Standards

Base URL:

`/api/v1`

API harus menggunakan:

-   HTTP methods sesuai fungsi operasi.
-   JSON sebagai format request dan response.
-   Consistent response structure.
-   Standard HTTP status codes.
-   Authentication menggunakan Bearer Token.
-   Input validation.
-   Pagination untuk endpoint list.
-   Error handling terpusat.

## 6.2 Authentication Endpoints

  Method   Endpoint                Description
  -------- ----------------------- -------------------
  POST     /auth/register          Register customer
  POST     /auth/login             Login
  POST     /auth/logout            Logout
  GET      /auth/me                Get current user
  POST     /auth/change-password   Change password

## 6.3 User Endpoints

  Method   Endpoint            Description
  -------- ------------------- --------------------------
  GET      /users              Retrieve customers
  GET      /users/:id          Retrieve customer detail
  PATCH    /users/:id          Update customer
  PATCH    /users/:id/status   Update customer status

## 6.4 Hotel Endpoints

  Method   Endpoint      Description
  -------- ------------- -----------------------
  POST     /hotels       Create hotel
  GET      /hotels       Retrieve hotels
  GET      /hotels/:id   Retrieve hotel detail
  PUT      /hotels/:id   Update hotel
  DELETE   /hotels/:id   Delete hotel

## 6.5 Room Type Endpoints

  Method   Endpoint          Description
  -------- ----------------- ---------------------------
  POST     /room-types       Create room type
  GET      /room-types       Retrieve room types
  GET      /room-types/:id   Retrieve room type detail
  PUT      /room-types/:id   Update room type
  DELETE   /room-types/:id   Delete room type

## 6.6 Room Endpoints

  Method   Endpoint              Description
  -------- --------------------- ------------------------
  POST     /rooms                Create room
  GET      /rooms                Retrieve rooms
  GET      /rooms/availability   Search available rooms
  GET      /rooms/:id            Retrieve room detail
  PUT      /rooms/:id            Update room
  DELETE   /rooms/:id            Delete room

## 6.7 Booking Endpoints

  Method   Endpoint               Description
  -------- ---------------------- -------------------------
  POST     /bookings              Create booking
  GET      /bookings              Retrieve bookings
  GET      /bookings/:id          Retrieve booking detail
  PATCH    /bookings/:id          Update booking
  PATCH    /bookings/:id/cancel   Cancel booking
  PATCH    /bookings/:id/status   Update booking status

## 6.8 Payment Endpoints

  Method   Endpoint                Description
  -------- ----------------------- ---------------------------
  POST     /payments               Create payment
  GET      /payments               Retrieve payments
  GET      /payments/:id           Retrieve payment detail
  GET      /bookings/:id/payment   Retrieve booking payment
  POST     /payments/:id/process   Process simulated payment

## 6.9 Dashboard Endpoints

  Method   Endpoint             Description
  -------- -------------------- ----------------------------
  GET      /dashboard/summary   Retrieve dashboard summary

## 6.10 System Endpoints

  Method   Endpoint   Description
  -------- ---------- --------------------------
  GET      /health    Application health check

Endpoint ordering must ensure specific routes such as
`/rooms/availability` are registered before dynamic `/:id` routes.

------------------------------------------------------------------------

# 7. API REQUEST AND RESPONSE STANDARDS

## 7.1 Successful Response

Example:

``` json
{
  "success": true,
  "message": "Booking created successfully",
  "data": {
    "id": 101,
    "booking_reference": "BK-2026-000101",
    "status": "pending",
    "total_price": 500000
  }
}
```

## 7.2 Error Response

Example:

``` json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "check_in": [
      "Check-in date must be in the future"
    ]
  }
}
```

## 7.3 HTTP Status Codes

  Status   Description
  -------- ------------------------------------------
  200      Successful request
  201      Resource created
  204      Successful request without response body
  400      Invalid request
  401      Unauthorized
  403      Forbidden
  404      Resource not found
  409      Conflict
  422      Validation error
  429      Too many requests
  500      Internal server error

Response format must be consistent throughout the API.

------------------------------------------------------------------------

# 8. DATABASE REQUIREMENTS

## 8.1 Database Management System

PostgreSQL.

## 8.2 Required Tables

### 1. users

Stores customer and administrator information.

Attributes:

-   id
-   name
-   email
-   password
-   role
-   status
-   created_at
-   updated_at

### 2. hotels

Stores hotel information.

Attributes:

-   id
-   name
-   description
-   address
-   city
-   country
-   contact_number
-   status
-   created_at
-   updated_at

### 3. room_types

Stores room categories.

Attributes:

-   id
-   name
-   description
-   created_at
-   updated_at

### 4. rooms

Stores room information.

Attributes:

-   id
-   hotel_id
-   room_type_id
-   room_number
-   capacity
-   price_per_night
-   description
-   status
-   created_at
-   updated_at

### 5. bookings

Stores customer reservation information.

Attributes:

-   id
-   booking_reference
-   user_id
-   room_id
-   check_in
-   check_out
-   guests
-   nights
-   price_per_night
-   total_price
-   status
-   special_requests
-   created_at
-   updated_at

### 6. payments

Stores payment transactions.

Attributes:

-   id
-   booking_id
-   payment_reference
-   amount
-   payment_method
-   status
-   paid_at
-   created_at
-   updated_at

## 8.3 Entity Relationships

-   One hotel has many rooms.
-   One room type has many rooms.
-   One customer has many bookings.
-   One room can have many bookings across different dates.
-   One booking can have multiple payment attempts.
-   One booking can have no payment or one successful payment.

## 8.4 Database Requirements

1.  Primary keys must be implemented.
2.  Foreign keys must be enforced.
3.  Unique constraints must be implemented.
4.  Required fields must use NOT NULL constraints.
5.  Monetary fields must use appropriate decimal types.
6.  Created and updated timestamps must be maintained.
7.  Database migrations must be managed using Prisma.
8.  Seed data must be provided.
9.  Critical operations must use database transactions.
10. Referential integrity must be maintained.

------------------------------------------------------------------------

# 9. NON-FUNCTIONAL REQUIREMENTS

## 9.1 Performance

-   API must support concurrent requests.
-   Database queries must be optimized.
-   Pagination must be implemented.
-   Response time must be measurable.
-   API must support controlled load testing.
-   Application must handle simultaneous booking requests safely.
-   Performance bottlenecks must be identifiable through testing.

## 9.2 Security

-   Passwords must be hashed using bcrypt.
-   JWT authentication must be implemented.
-   Role-based authorization must be enforced.
-   Input validation must be implemented.
-   SQL injection must be prevented.
-   Sensitive information must not appear in responses.
-   Secrets must be stored in environment variables.
-   Rate limiting must be applied to sensitive endpoints.
-   CORS must be configured appropriately.
-   Error responses must not expose internal stack traces in production.

## 9.3 Reliability

-   Application must return consistent error responses.
-   Database transactions must protect critical operations.
-   Duplicate booking operations must be prevented.
-   Duplicate payment operations must be prevented.
-   Health-check endpoint must be available.
-   Failed operations must not leave inconsistent database records.

## 9.4 Maintainability

-   Backend must use modular architecture.
-   Controllers, services, routes, middleware, and validators must be
    separated.
-   Database schema must be managed using migrations.
-   API documentation must be maintained.
-   Environment configurations must be separated.
-   Reusable logic must be implemented as shared services or utilities.

------------------------------------------------------------------------

# 10. APPLICATION ARCHITECTURE REQUIREMENTS

## 10.1 Frontend Architecture

Frontend must be developed separately from backend.

Technology:

-   React.js.
-   Vite.
-   JavaScript.
-   Axios.
-   CSS.

Responsibilities:

-   Handle user interaction.
-   Consume RESTful API.
-   Manage authentication state.
-   Handle application data.
-   Validate user input.
-   Handle loading and error states.
-   Integrate the provided CSS design system.

## 10.2 Backend Architecture

Backend must use modular architecture.

Recommended structure:

``` text
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js
│
├── src/
│   ├── config/
│   ├── controllers/
│   ├── services/
│   ├── routes/
│   ├── middlewares/
│   ├── validators/
│   ├── utils/
│   ├── app.js
│   └── server.js
│
├── .env.example
├── package.json
└── README.md
```

Responsibilities:

-   Handle HTTP requests.
-   Process business logic.
-   Validate request data.
-   Authenticate and authorize users.
-   Manage database operations.
-   Return consistent responses.
-   Handle application errors.

## 10.3 Communication

Frontend communicates with backend using HTTP requests.

All business logic must be processed on the backend.

Frontend must not directly access PostgreSQL.

------------------------------------------------------------------------

# 11. DEVELOPMENT PHASES

Development must follow the sequence below.

## Phase 1 --- Project Initialization

Tasks:

-   Initialize Git repository.
-   Create frontend and backend directories.
-   Initialize Node.js backend.
-   Initialize React and Vite frontend.
-   Install dependencies.
-   Configure environment variables.
-   Configure Express.
-   Configure PostgreSQL connection.
-   Configure Prisma ORM.
-   Integrate the mandatory CSS design system into frontend.

Deliverables:

-   Initial project structure.
-   Backend application.
-   Frontend application.
-   Database connection.
-   CSS design system integration.

## Phase 2 --- Database Development

Tasks:

-   Define database schema.
-   Define entity relationships.
-   Create Prisma models.
-   Generate migrations.
-   Create seed data.
-   Verify database relationships.

Deliverables:

-   Database schema.
-   Migration files.
-   Seed script.

## Phase 3 --- Authentication Development

Tasks:

-   Customer registration.
-   Login.
-   JWT generation.
-   Authentication middleware.
-   Authorization middleware.
-   Logout.
-   Profile retrieval.
-   Password change.

Deliverables:

-   Functional authentication API.
-   Role-based access control.

## Phase 4 --- User Management

Tasks:

-   Customer retrieval.
-   Customer detail.
-   Profile update.
-   User status management.
-   Admin customer management.

Deliverables:

-   User management API.

## Phase 5 --- Hotel and Room Management

Tasks:

-   Hotel CRUD.
-   Room type CRUD.
-   Room CRUD.
-   Hotel filtering.
-   Room filtering.
-   Search functionality.

Deliverables:

-   Hotel API.
-   Room type API.
-   Room API.

## Phase 6 --- Room Availability

Tasks:

-   Implement availability search.
-   Implement date validation.
-   Implement guest capacity validation.
-   Implement reservation conflict detection.
-   Verify availability calculation.

Deliverables:

-   Room availability API.

## Phase 7 --- Booking Development

Tasks:

-   Create booking.
-   Retrieve bookings.
-   Retrieve booking details.
-   Update booking.
-   Cancel booking.
-   Update booking status.
-   Implement price calculation.
-   Prevent double booking.

Deliverables:

-   Complete booking API.

## Phase 8 --- Payment Development

Tasks:

-   Create payment.
-   Process simulated payment.
-   Handle successful payment.
-   Handle failed payment.
-   Retrieve payment history.
-   Synchronize booking and payment status.

Deliverables:

-   Payment API.

## Phase 9 --- Dashboard Development

Tasks:

-   Calculate customer statistics.
-   Calculate hotel and room statistics.
-   Calculate booking statistics.
-   Calculate revenue.
-   Implement dashboard summary endpoint.

Deliverables:

-   Dashboard API.

## Phase 10 --- Frontend Integration

Tasks:

-   Implement frontend according to project owner's design.
-   Integrate provided CSS design system.
-   Connect frontend to backend API.
-   Implement authentication flow.
-   Implement customer features.
-   Implement administrator features.
-   Handle API errors.
-   Verify frontend and backend integration.

Deliverables:

-   Integrated web application.

## Phase 11 --- Application Verification

Tasks:

-   Verify all API endpoints.
-   Verify authentication and authorization.
-   Verify CRUD operations.
-   Verify booking business rules.
-   Verify payment business rules.
-   Verify data consistency.
-   Verify frontend integration.
-   Fix application defects.
-   Prepare test environment.

Deliverables:

-   Working application.
-   API documentation.
-   Seed data.
-   Test-ready environment.

------------------------------------------------------------------------

# 12. APPLICATION QUALITY AND TEST READINESS

The application must be developed so that its API can be tested
independently from the frontend.

## 12.1 Functional Testing Readiness

The application must support testing for:

-   Authentication.
-   Authorization.
-   CRUD operations.
-   Request validation.
-   Response validation.
-   HTTP status codes.
-   Invalid input.
-   Missing required fields.
-   Invalid identifiers.
-   Duplicate records.
-   Booking business rules.
-   Payment business rules.
-   Database consistency.

## 12.2 Performance Testing Readiness

The application must support controlled performance testing for:

-   Health check.
-   Authentication.
-   Hotel listing.
-   Room listing.
-   Room availability.
-   Booking retrieval.
-   Booking creation.
-   Payment processing.

Performance testing must use a controlled environment and a dedicated
test database.

## 12.3 Test Data Requirements

The application must provide seed data containing:

-   At least one administrator.
-   Multiple customer accounts.
-   Multiple hotels.
-   Multiple room types.
-   Multiple rooms.
-   Sample bookings.
-   Sample payment records.

Seed data must be reproducible and suitable for testing.

Test data must not contain actual customer information.

------------------------------------------------------------------------

# 13. API DOCUMENTATION REQUIREMENTS

API documentation must be provided for all implemented endpoints.

Each endpoint documentation must include:

1.  Endpoint name.
2.  HTTP method.
3.  URL.
4.  Authentication requirement.
5.  Required role.
6.  Request parameters.
7.  Request headers.
8.  Request body.
9.  Successful response.
10. Error response.
11. HTTP status codes.
12. Business rules.

API documentation must be maintained throughout development.

OpenAPI/Swagger documentation is recommended.

------------------------------------------------------------------------

# 14. ENVIRONMENT CONFIGURATION

The application must support separate environment configurations.

Required environments:

-   Development.
-   Testing.
-   Production.

Example environment variables:

``` env
NODE_ENV=development

PORT=5000

DATABASE_URL=postgresql://user:password@localhost:5432/hotel_booking_db

JWT_SECRET=your_secret_key

JWT_EXPIRES_IN=1d

FRONTEND_URL=http://localhost:5173
```

Rules:

-   `.env` must not be committed to GitHub.
-   `.env.example` must be provided.
-   Production secrets must be configured separately.
-   Testing must use a dedicated database.
-   Production data must never be used for destructive testing.

------------------------------------------------------------------------

# 15. PROJECT REPOSITORY STRUCTURE

Recommended monorepo structure:

``` text
hotel-booking-management-system/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── context/
│   │   └── styles/
│   │       ├── neser-design-system.css
│   │       └── custom.css
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── docs/
│   └── API_DOCUMENTATION.md
│
├── .gitignore
└── README.md
```

------------------------------------------------------------------------

# 16. ACCEPTANCE CRITERIA

Application development is considered complete when the following
requirements are satisfied.

## 16.1 Project Setup

-   [ ] Frontend application can run.
-   [ ] Backend application can run.
-   [ ] Database connection works.
-   [ ] Prisma ORM works.
-   [ ] Environment configuration works.
-   [ ] CSS design system is integrated into frontend.

## 16.2 Authentication

-   [ ] Customer registration works.
-   [ ] Customer login works.
-   [ ] Administrator login works.
-   [ ] JWT authentication works.
-   [ ] Protected endpoints work.
-   [ ] Role-based authorization works.
-   [ ] Password change works.
-   [ ] Logout and token invalidation work.

## 16.3 User Management

-   [ ] Retrieve customer works.
-   [ ] Retrieve customer detail works.
-   [ ] Update profile works.
-   [ ] Update customer status works.

## 16.4 Hotel Management

-   [ ] Create hotel works.
-   [ ] Retrieve hotels works.
-   [ ] Retrieve hotel detail works.
-   [ ] Update hotel works.
-   [ ] Delete hotel works.

## 16.5 Room Management

-   [ ] Create room type works.
-   [ ] Retrieve room types works.
-   [ ] Create room works.
-   [ ] Retrieve rooms works.
-   [ ] Update room works.
-   [ ] Delete room works.
-   [ ] Room filtering works.

## 16.6 Availability

-   [ ] Search available rooms works.
-   [ ] Date validation works.
-   [ ] Guest capacity validation works.
-   [ ] Booking conflict detection works.
-   [ ] Cancelled bookings do not block availability.

## 16.7 Booking

-   [ ] Create booking works.
-   [ ] Retrieve booking works.
-   [ ] Retrieve booking history works.
-   [ ] Update booking works.
-   [ ] Cancel booking works.
-   [ ] Booking price calculation works.
-   [ ] Duplicate booking is prevented.
-   [ ] Customer data access restrictions work.

## 16.8 Payment

-   [ ] Create payment works.
-   [ ] Successful payment simulation works.
-   [ ] Failed payment simulation works.
-   [ ] Payment history works.
-   [ ] Duplicate payment is prevented.
-   [ ] Booking status synchronization works.

## 16.9 Dashboard

-   [ ] Customer statistics are correct.
-   [ ] Hotel statistics are correct.
-   [ ] Room statistics are correct.
-   [ ] Booking statistics are correct.
-   [ ] Revenue calculations are correct.

## 16.10 Frontend Integration

-   [ ] Frontend can communicate with backend.
-   [ ] Authentication integration works.
-   [ ] API data can be displayed.
-   [ ] User actions can be processed.
-   [ ] API errors are handled.
-   [ ] Provided CSS design system is loaded.
-   [ ] Frontend follows the design provided by project owner.

## 16.11 API Readiness

-   [ ] API documentation is available.
-   [ ] All endpoints return consistent response structures.
-   [ ] Validation works.
-   [ ] Error handling works.
-   [ ] Seed data is available.
-   [ ] Application is ready for Postman testing.
-   [ ] Application is ready for Newman execution.
-   [ ] Application is ready for controlled JMeter testing.

------------------------------------------------------------------------

# 17. OUT OF SCOPE

The following features are not included in the current development
scope:

-   Real payment gateway integration.
-   Third-party hotel inventory integration.
-   External booking platform synchronization.
-   Mobile application.
-   Multi-tenant hotel management.
-   Real-time external hotel availability.
-   Advanced revenue forecasting.
-   Email and SMS notification integration.
-   AI-based hotel recommendations.
-   Advanced analytics.

UI/UX design creation, wireframing, prototyping, and design system
creation are also excluded because these responsibilities belong to the
project owner.

The developer is responsible only for implementing the provided design
and integrating the mandatory CSS design system.

------------------------------------------------------------------------

# 18. PROJECT SUCCESS CRITERIA

The project is considered successful when:

1.  Hotel Booking Management System is fully functional according to the
    defined requirements.
2.  Backend RESTful API supports all primary business processes.
3.  Frontend successfully integrates with the backend.
4.  PostgreSQL stores and maintains consistent application data.
5.  Authentication and authorization work correctly.
6.  Booking and payment processes follow the defined business rules.
7.  Application can run in a dedicated testing environment.
8.  API documentation is available.
9.  Application provides reproducible test data.
10. Application is ready to become the System Under Test for API
    Functional and Performance Testing.

**Final Deliverables:**

-   Complete frontend source code.
-   Complete backend source code.
-   PostgreSQL database schema.
-   Prisma migration files.
-   Seed data.
-   RESTful API endpoints.
-   API documentation.
-   Integrated CSS design system.
-   Environment configuration example.
-   Installation guide.
-   Application execution guide.
-   GitHub repository.

------------------------------------------------------------------------

**END OF DOCUMENT**
