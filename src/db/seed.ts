import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bookings,
  hotels,
  payments,
  roomTypes,
  rooms,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

/**
 * Ensures initial catalog and sample test data exist in PostgreSQL idempotently.
 * Safe to invoke on first API request without blocking server boot or causing race conditions.
 */
export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed initialization failed:', err);
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const [{ value: hotelCount }] = await db.select({ value: count() }).from(hotels);
  if (Number(hotelCount) > 0) {
    return;
  }

  // 1. Seed Room Types
  const roomTypeSeeds = [
    {
      name: 'Standard',
      description: 'Tailored sanctuary with bespoke oak furnishings, rainfall shower, and acoustic glazing.',
    },
    {
      name: 'Deluxe',
      description: 'Generous corner room featuring floor-to-ceiling daylight windows and seating alcove.',
    },
    {
      name: 'Suite',
      description: 'Separate living parlor with sculpted travertine table, pantry bar, and panoramic views.',
    },
    {
      name: 'Family',
      description: 'Two queen beds, dedicated lounge terrace, and interconnecting living comfort for groups.',
    },
  ];

  for (const rt of roomTypeSeeds) {
    await db.insert(roomTypes).values(rt).onConflictDoNothing();
  }

  const allRoomTypes = await db.select().from(roomTypes);
  const rtByName = new Map(allRoomTypes.map((r) => [r.name, r.id]));

  // 2. Seed Hotels
  const insertedHotels = await db
    .insert(hotels)
    .values([
      {
        name: 'Neser Courtyard House',
        description:
          'A serene urban refuge built around a sunlit olive courtyard, honed travertine lobby, and quiet architectural lounges.',
        address: '48 Meridian Way, Civic Arts District',
        city: 'Singapore',
        country: 'Singapore',
        contactNumber: '+65 6410 8820',
        imageUrl: '/src/assets/images/hero_boutique_hotel_1795951083393.jpg',
        status: 'active',
      },
      {
        name: 'Grand Harbor Pavilion',
        description:
          'Waterfront limestone and bronze hotel overlooking the marina promenade with private terrace dining and twilight decks.',
        address: '12 Waterfront Quay, Marina Bay',
        city: 'Kuala Lumpur',
        country: 'Malaysia',
        contactNumber: '+60 3 2788 4910',
        imageUrl: '/src/assets/images/hotel_grand_harbor_1795951082902.jpg',
        status: 'active',
      },
      {
        name: 'Elk Ridge Alpine Sanctuary',
        description:
          'Highland timber-and-slate lodge perched above misty pine valleys with cedar decks and heated mineral plunge pools.',
        address: '704 Ridgecrest Trail',
        city: 'Ubud',
        country: 'Indonesia',
        contactNumber: '+62 361 908 4412',
        imageUrl: '/src/assets/images/hotel_alpine_sanctuary_1795951083305.jpg',
        status: 'active',
      },
    ])
    .returning();

  const [courtyard, harbor, alpine] = insertedHotels;

  // 3. Seed Rooms
  const insertedRooms = await db
    .insert(rooms)
    .values([
      {
        hotelId: courtyard.id,
        roomTypeId: rtByName.get('Standard')!,
        roomNumber: '201',
        capacity: 2,
        pricePerNight: '185.00',
        description: 'Courtyard-facing king studio with warm plaster walls and acoustic casements.',
        imageUrl: '/src/assets/images/room_deluxe_king_1795951082883.jpg',
        status: 'active',
      },
      {
        hotelId: courtyard.id,
        roomTypeId: rtByName.get('Deluxe')!,
        roomNumber: '304',
        capacity: 2,
        pricePerNight: '245.00',
        description: 'Corner deluxe king room overlooking the olive grove with reading armchair.',
        imageUrl: '/src/assets/images/room_deluxe_king_1795951082883.jpg',
        status: 'active',
      },
      {
        hotelId: courtyard.id,
        roomTypeId: rtByName.get('Suite')!,
        roomNumber: '501',
        capacity: 3,
        pricePerNight: '420.00',
        description: 'Top-floor executive suite with travertine lounge and panoramic skyline terrace.',
        imageUrl: '/src/assets/images/room_executive_suite_1795951083495.jpg',
        status: 'active',
      },
      {
        hotelId: harbor.id,
        roomTypeId: rtByName.get('Deluxe')!,
        roomNumber: '402',
        capacity: 2,
        pricePerNight: '275.00',
        description: 'Harborfront king room featuring private bronze Juliet balcony and morning sun.',
        imageUrl: '/src/assets/images/room_deluxe_king_1795951082883.jpg',
        status: 'active',
      },
      {
        hotelId: harbor.id,
        roomTypeId: rtByName.get('Suite')!,
        roomNumber: '601',
        capacity: 4,
        pricePerNight: '495.00',
        description: 'Corner marina executive suite with oak parlor, dining bar, and sunset deck.',
        imageUrl: '/src/assets/images/room_executive_suite_1795951083495.jpg',
        status: 'active',
      },
      {
        hotelId: harbor.id,
        roomTypeId: rtByName.get('Family')!,
        roomNumber: '310',
        capacity: 4,
        pricePerNight: '360.00',
        description: 'Two-queen harbor terrace suite tailored for families with spacious seating area.',
        imageUrl: '/src/assets/images/room_family_loft_1795951083217.jpg',
        status: 'active',
      },
      {
        hotelId: alpine.id,
        roomTypeId: rtByName.get('Standard')!,
        roomNumber: '102',
        capacity: 2,
        pricePerNight: '210.00',
        description: 'Cedar-clad valley room with fireplace hearth and deep soaking tub.',
        imageUrl: '/src/assets/images/room_deluxe_king_1795951082883.jpg',
        status: 'active',
      },
      {
        hotelId: alpine.id,
        roomTypeId: rtByName.get('Family')!,
        roomNumber: '208',
        capacity: 5,
        pricePerNight: '390.00',
        description: 'Sunlit mountain family loft opening onto a private pine canopy balcony.',
        imageUrl: '/src/assets/images/room_family_loft_1795951083217.jpg',
        status: 'active',
      },
    ])
    .returning();

  // 4. Seed Sample Customers (for bookings/payment history & API testing)
  const samplePasswordHash = await bcrypt.hash('GuestPass2026!', 10);
  const existingAlice = await db
    .select()
    .from(users)
    .where(eq(users.email, 'claire.vance@example.com'));

  let claireId: number;
  let danielId: number;

  if (existingAlice.length > 0) {
    claireId = existingAlice[0].id;
  } else {
    const [claire] = await db
      .insert(users)
      .values({
        name: 'Claire Vance',
        email: 'claire.vance@example.com',
        passwordHash: samplePasswordHash,
        role: 'customer',
        status: 'active',
      })
      .returning();
    claireId = claire.id;
  }

  const existingDaniel = await db
    .select()
    .from(users)
    .where(eq(users.email, 'daniel.okafor@example.com'));

  if (existingDaniel.length > 0) {
    danielId = existingDaniel[0].id;
  } else {
    const [daniel] = await db
      .insert(users)
      .values({
        name: 'Daniel Okafor',
        email: 'daniel.okafor@example.com',
        passwordHash: samplePasswordHash,
        role: 'customer',
        status: 'active',
      })
      .returning();
    danielId = daniel.id;
  }

  // 5. Seed Sample Bookings & Payments using future dates relative to current year
  const [bk1, bk2, bk3] = await db
    .insert(bookings)
    .values([
      {
        bookingReference: 'BK-2026-000101',
        userId: claireId,
        roomId: insertedRooms[1].id, // Courtyard 304 ($245)
        checkIn: '2026-12-15',
        checkOut: '2026-12-18',
        guests: 2,
        nights: 3,
        pricePerNight: '245.00',
        totalPrice: '735.00',
        status: 'confirmed',
        specialRequests: 'Quiet courtyard upper floor preferred.',
      },
      {
        bookingReference: 'BK-2026-000102',
        userId: danielId,
        roomId: insertedRooms[4].id, // Harbor 601 ($495)
        checkIn: '2026-12-20',
        checkOut: '2026-12-22',
        guests: 2,
        nights: 2,
        pricePerNight: '495.00',
        totalPrice: '990.00',
        status: 'pending',
        specialRequests: 'Late evening check-in around 21:00.',
      },
      {
        bookingReference: 'BK-2026-000103',
        userId: claireId,
        roomId: insertedRooms[7].id, // Alpine 208 ($390)
        checkIn: '2026-12-24',
        checkOut: '2026-12-27',
        guests: 4,
        nights: 3,
        pricePerNight: '390.00',
        totalPrice: '1170.00',
        status: 'cancelled',
        specialRequests: 'Extra crib requested.',
      },
    ])
    .returning();

  await db.insert(payments).values([
    {
      bookingId: bk1.id,
      paymentReference: 'PAY-2026-000101',
      amount: '735.00',
      paymentMethod: 'credit_card',
      status: 'paid',
      paidAt: new Date(),
    },
    {
      bookingId: bk3.id,
      paymentReference: 'PAY-2026-000102',
      amount: '1170.00',
      paymentMethod: 'bank_transfer',
      status: 'failed',
      paidAt: null,
    },
  ]);

  void bk2;
}
