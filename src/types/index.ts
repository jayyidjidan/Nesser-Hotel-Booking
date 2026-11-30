export type UserRole = 'customer' | 'admin';
export type AccountStatus = 'active' | 'inactive';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type PaymentMethod = 'bank_transfer' | 'credit_card' | 'e_wallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface User {
  id: number;
  uid: string | null;
  name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  created_at: string;
  updated_at?: string;
}

export interface Hotel {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  contact_number: string;
  image_url: string;
  status: AccountStatus;
  room_count?: number;
  rooms?: Room[];
  created_at: string;
  updated_at: string;
}

export interface RoomType {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: number;
  hotel_id: number;
  hotel_name: string;
  hotel_city: string;
  hotel_country: string;
  hotel_status: AccountStatus;
  room_type_id: number;
  room_type_name: string;
  room_number: string;
  capacity: number;
  price_per_night: number;
  description: string;
  image_url: string;
  status: AccountStatus;
  nights?: number;
  estimated_total?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentSummary {
  id: number;
  booking_id?: number;
  booking_reference?: string;
  booking_status?: BookingStatus;
  customer_id?: number;
  customer_name?: string;
  customer_email?: string;
  hotel_name?: string;
  room_number?: string;
  payment_reference: string;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  paid_at: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Booking {
  id: number;
  booking_reference: string;
  user_id: number;
  customer_name: string;
  customer_email: string;
  room_id: number;
  room_number: string;
  room_type_name: string;
  hotel_id: number;
  hotel_name: string;
  hotel_city: string;
  check_in: string;
  check_out: string;
  guests: number;
  nights: number;
  price_per_night: number;
  total_price: number;
  status: BookingStatus;
  special_requests: string;
  latest_payment: PaymentSummary | null;
  payments?: PaymentSummary[];
  created_at: string;
  updated_at: string;
}

export interface DashboardSummary {
  total_customers: number;
  active_customers: number;
  total_hotels: number;
  active_hotels: number;
  total_rooms: number;
  active_rooms: number;
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  cancelled_bookings: number;
  completed_bookings: number;
  total_successful_payments: number;
  total_revenue: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
  errors?: Record<string, string[]>;
}
