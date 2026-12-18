/*
# Create bookings table for Chaya Salon

1. New Tables
- `bookings`
  - `id` (uuid, primary key, auto-generated)
  - `service_id` (text, not null) - identifier of the booked service from the app's service catalog
  - `service_name` (text, not null) - display name of the service at booking time
  - `service_price` (numeric, not null) - price of the service at booking time
  - `booking_date` (date, not null) - the calendar day of the appointment
  - `time_slot` (text, not null) - the start time of the appointment, e.g. "14:30"
  - `customer_name` (text, not null) - name of the customer
  - `customer_phone` (text, not null) - contact phone number of the customer
  - `status` (text, not null, default 'booked') - either 'booked' or 'done'
  - `created_at` (timestamptz, default now())

2. Constraints & Indexes
- `status` restricted to 'booked' or 'done' via CHECK.
- Phone number stored normalized (digits only) via CHECK.
- Partial UNIQUE index on (booking_date, time_slot) where status = 'booked':
  prevents double-booking the same slot while still allowing history of completed bookings.

3. Security
- Single-tenant app with NO sign-in: RLS enabled, policies scoped TO anon, authenticated
  because the anon-key frontend reads and writes bookings for its whole lifetime.
- SELECT/INSERT/UPDATE granted to anon + authenticated; UPDATE restricted to the `status`
  column only (marking a booking done), so no other field can be tampered with.
- INSERT restricted to the booking fields; `status` is not insertable and defaults to 'booked'.
- No DELETE grant: booking history is never removed.
*/

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id text NOT NULL,
  service_name text NOT NULL,
  service_price numeric(10, 2) NOT NULL CHECK (service_price >= 0),
  booking_date date NOT NULL,
  time_slot text NOT NULL,
  customer_name text NOT NULL CHECK (length(trim(customer_name)) BETWEEN 1 AND 80),
  customer_phone text NOT NULL CHECK (customer_phone ~ '^[0-9]{6,15}$'),
  status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'done')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_slot_unique
  ON bookings (booking_date, time_slot)
  WHERE status = 'booked';

CREATE INDEX IF NOT EXISTS bookings_booking_date_idx ON bookings (booking_date);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT (service_id, service_name, service_price, booking_date, time_slot, customer_name, customer_phone), UPDATE (status) ON bookings TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view bookings" ON bookings;
CREATE POLICY "Anyone can view bookings"
ON bookings FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can create a booking" ON bookings;
CREATE POLICY "Anyone can create a booking"
ON bookings FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'booked');

DROP POLICY IF EXISTS "Anyone can mark a booking done" ON bookings;
CREATE POLICY "Anyone can mark a booking done"
ON bookings FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (status = 'done');
