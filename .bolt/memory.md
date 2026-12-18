# Project memory

## Product intent & audience

- Appointment booking app for "Chaya Salon", a small salon.
- Two audiences: customers (book a service → date → time slot → name + phone) and the owner (admin page at `/admin` to view bookings and mark them done).
- Built with Vite + React, Tailwind CSS, Supabase as the database.

## Brand personality & voice

- Small, personal local business vibe — warm and welcoming, not corporate.
- Customer-facing copy kept simple and friendly; salon-specific branding (name, services) is the identity anchor.

## Visual design & UX direction

- Booking flow is a guided three-step experience (service with prices/durations → date + time slot → contact details) ending in a confirmation screen.
- Unavailable time slots are shown crossed out; double-booking by slot and by phone number is prevented.
- Admin dashboard uses filter tabs (Upcoming / Completed / All), summary counts (upcoming, today), and search by name, phone, or service; each row has a "Mark as done" action.
- Header includes a link to the admin page, labeled "Owner login" (relabelled to reflect it's an open link, not a real login).
- Supabase table has row-level security policies; services/prices stored in the database as seed data.

## Decisions, constraints & rationale

- Admin page intentionally has no authentication — owner asked only for a page at `/admin`; adding a passcode was offered but not implemented.
- Tech stack constrained by `.bolt/prompt` (JSX, Tailwind, lucide-react icons, `@/` path alias; no extra UI packages) — follow it for future work.
- Database schema and security policies were created via Supabase; env setup assumed present.
- Sample services, prices, hours, and slot times are placeholders pending real data from the owner.

## Open questions & assumptions

- Real service list, prices, business hours, and slot length not yet provided — currently sample data.
- Should `/admin` be protected with a passcode or real auth? Offered, awaiting owner's answer.
- Does the owner need editing/cancellation of bookings, or only marking done?
- No reminder/notification requirements surfaced yet.