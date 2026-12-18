import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loudly at build/deploy time instead of a blank page in production.
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type BookingStatus = 'booked' | 'done';

export interface Booking {
  id: string;
  service_id: string;
  service_name: string;
  service_price: number;
  booking_date: string;
  time_slot: string;
  customer_name: string;
  customer_phone: string;
  status: BookingStatus;
  created_at: string;
}
