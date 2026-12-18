/*
# Lock down bookings (fix for the Bolt export)

Problem: the first migration let the public anon key SELECT every booking (names and
phone numbers) and UPDATE any booking's status. The anon key ships in the site's JS,
so anyone could read the customer list or change it with one HTTP request.

After this migration:
- Public (anon): can only INSERT a new booking for today or later, and can only learn
  which time slots are taken on a date, through booked_slots(). No names, no phones.
- Owner: signs in with Supabase Auth and must be listed in public.admins. Only then
  can they read bookings and change the status.
- Sign-ups must be turned off in Auth settings, so nobody else can create an account.
*/

-- 1. Who is an owner. No policies: not readable or writable through the API at all.
CREATE TABLE IF NOT EXISTS public.admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admins FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = (SELECT auth.uid()));
$$;
REVOKE ALL ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Replace the open policies.
DROP POLICY IF EXISTS "Anyone can view bookings" ON public.bookings;
DROP POLICY IF EXISTS "Anyone can create a booking" ON public.bookings;
DROP POLICY IF EXISTS "Anyone can mark a booking done" ON public.bookings;

REVOKE ALL ON public.bookings FROM anon, authenticated;
GRANT INSERT (service_id, service_name, service_price, booking_date, time_slot, customer_name, customer_phone)
  ON public.bookings TO anon, authenticated;
GRANT SELECT, UPDATE (status) ON public.bookings TO authenticated;

CREATE POLICY "Public can book a future slot"
ON public.bookings FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'booked' AND booking_date >= current_date);

CREATE POLICY "Owner can read bookings"
ON public.bookings FOR SELECT
TO authenticated
USING ((SELECT public.is_admin()));

CREATE POLICY "Owner can update status"
ON public.bookings FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()) AND status IN ('booked', 'done'));

-- 3. The booking page only needs to know which slots are taken. Return nothing else.
CREATE OR REPLACE FUNCTION public.booked_slots(day date)
RETURNS TABLE (time_slot text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT b.time_slot FROM public.bookings b
  WHERE b.booking_date = day AND b.status = 'booked';
$$;
REVOKE ALL ON FUNCTION public.booked_slots(date) FROM public;
GRANT EXECUTE ON FUNCTION public.booked_slots(date) TO anon, authenticated;
