# Willow Hair Studio: fixing a Bolt.new app before it goes live

A demo of the work I do on AI-built apps (Bolt, Lovable, Replit, v0): take the exported code,
find what is unsafe or broken, fix it, move it to the client's own accounts and deploy it.

**Live:** https://willow-hair-studio.pages.dev · **Owner dashboard:** `/admin` (sign-in required)

The app is a salon booking site: customers pick a service, a date and a time, and leave a name and
phone number. The owner sees bookings at `/admin` and marks them done. Bolt generated the whole app
from one prompt. It looked finished, it built without errors, and its own summary said the database
had "proper security policies".

## What was wrong (checked with the public key only)

The Supabase anon key is public by design: it ships inside the site's JavaScript. So the database
rules (RLS) are the only thing protecting customer data. In the Bolt export:

| Check | Result |
|---|---|
| Read every customer's name and phone number | **Anyone could**: one `curl` with the public key |
| Change any booking's status | **Anyone could** |
| Open `/admin` | **No login**: anyone with the link saw the full customer list |
| Book a date in the past | Allowed |
| Who owns the database | Bolt Cloud, not the business |

RLS was switched on, but the policies were `USING (true)` for the public role. "RLS enabled" is not
the same as "data protected"; this is the most common problem I see in AI-built Supabase apps.

## What I changed

1. **Moved the database to the owner's own Supabase project** and re-ran the schema as migrations.
2. **Rewrote the RLS rules** ([migration](supabase/migrations/20261218120000_lock_down_bookings.sql)):
   - the public can only *add* a booking for today or later;
   - the booking page learns which times are taken through `booked_slots(day)`, which returns the
     time only, never names or phone numbers;
   - reading bookings and changing their status require a signed-in user listed in `public.admins`.
3. **Put `/admin` behind Supabase Auth** (email and password) and turned off public sign-ups.
4. **Small production fixes:** the booking form no longer reads rows back after saving, the app fails
   loudly if environment variables are missing, `.env.example` documents them, and Cloudflare Pages
   sends security headers (`/admin` is also `noindex`).
5. **Deployed to Cloudflare Pages.**

The first commit is Bolt's export as-is, and the second commit holds all the fixes, so `git diff` shows exactly what changed.

## After

| Check (public key) | Result |
|---|---|
| Customer books a future slot | ✅ works |
| Read names and phones | ❌ `permission denied` |
| Change a booking | ❌ `permission denied` |
| Book a past date | ❌ blocked by RLS |
| Double-book a slot | ❌ blocked (unique index) |
| Taken slots on the booking page | ✅ shows time only |

## Run it yourself

```bash
cp .env.example .env   # add your Supabase URL and anon key
npm install
npm run dev
```

Run the two files in `supabase/migrations/` in order. Then turn off sign-ups in Auth settings, create the owner user, and add them as owner:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'owner@example.com';
```

Stack: React, Vite, Tailwind, Supabase, Cloudflare Pages.

---

Demo project built by [Saikat Roy](https://github.com/saikatnjm). Need the same for your Bolt or Lovable app?
[Fiverr](https://www.fiverr.com/njmsaikat) · [Upwork](https://www.upwork.com/freelancers/~017a6b074dbd601705)
