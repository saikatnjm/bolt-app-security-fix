// Checks the live demo the way a stranger would: with nothing but the public
// key that ships in the site's JavaScript. Read-only, it never adds a booking.
const SITE = process.env.SITE_URL ?? 'https://willow-hair-studio.pages.dev';
const NOBODY = '00000000-0000-0000-0000-000000000000';

let failed = 0;
function report(ok, name, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` (${detail})`}`);
  if (!ok) failed++;
}
const get = (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });

// 1. The site is up, and its bundle tells us which database it talks to.
const page = await get(SITE);
report(page.ok, 'Site opens', `HTTP ${page.status}`);
const scripts = [...(await page.text()).matchAll(/src="([^"]+\.js)"/g)].map((m) => new URL(m[1], SITE));
const bundle = (await Promise.all(scripts.map(async (s) => (await get(s)).text()))).join('\n');
const db = bundle.match(/https:\/\/[a-z0-9]{20}\.supabase\.co/)?.[0];
const key = bundle.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+|sb_publishable_[\w-]+/)?.[0];
if (!db || !key) {
  console.error('FAIL  Could not find the Supabase URL and public key in the site bundle');
  process.exit(1);
}

const headers = { apikey: key, 'Content-Type': 'application/json' };
if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
const api = async (path, init) => {
  const res = await get(`${db}/rest/v1/${path}`, { headers, ...init });
  return { status: res.status, body: await res.json().catch(() => null) };
};
// 42501 is Postgres "permission denied": the database answered, and said no.
const denied = (r) => r.body?.code === '42501';
const why = (r) => `HTTP ${r.status}, code ${r.body?.code ?? 'none'}`;

// 2. The booking page can still ask which times are taken, and learns only that.
const day = new Date().toISOString().slice(0, 10);
const slots = await api('rpc/booked_slots', { method: 'POST', body: JSON.stringify({ day }) });
const onlyTimes =
  slots.status === 200 &&
  Array.isArray(slots.body) &&
  slots.body.every((row) => Object.keys(row).join() === 'time_slot');
report(onlyTimes, 'Booking page sees taken times only', why(slots));

// 3. Customer data stays locked. The PATCH targets an id that does not exist,
//    so it changes nothing even if the rules were ever opened by mistake.
const read = await api('bookings?select=id&limit=1');
report(denied(read), 'Public cannot read bookings', why(read));
const change = await api(`bookings?id=eq.${NOBODY}`, {
  method: 'PATCH',
  body: JSON.stringify({ status: 'done' }),
});
report(denied(change), 'Public cannot change bookings', why(change));
const admins = await api('admins?select=user_id&limit=1');
report(denied(admins), 'Public cannot see the owner list', why(admins));

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log('\nDemo is up and customer data is locked.');
