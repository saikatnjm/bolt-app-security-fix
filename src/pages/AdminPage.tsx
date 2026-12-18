import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Clock,
  Loader2,
  Phone,
  Scissors,
  Search,
} from 'lucide-react';
import { supabase, type Booking } from '@/lib/supabase';
import { formatDate, formatPrice, formatTimeSlot } from '@/lib/services';

type Filter = 'upcoming' | 'done' | 'all';

function isPast(booking: Booking): boolean {
  const dt = new Date(`${booking.booking_date}T${booking.time_slot}:00`);
  return dt.getTime() < Date.now();
}

export default function AdminPage({ onSignOut }: { onSignOut: () => void }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [query, setQuery] = useState('');
  const [markingId, setMarkingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('bookings')
      .select('*')
      .order('booking_date', { ascending: true })
      .order('time_slot', { ascending: true });
    setLoading(false);
    if (fetchError) {
      setError('Could not load bookings. Please refresh the page.');
      return;
    }
    setBookings(data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function markDone(booking: Booking) {
    setMarkingId(booking.id);
    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status: 'done' })
      .eq('id', booking.id);
    setMarkingId(null);
    if (updateError) {
      setError('Could not update that booking. Please try again.');
      return;
    }
    setBookings((prev) =>
      prev.map((b) => (b.id === booking.id ? { ...b, status: 'done' } : b))
    );
  }

  const filtered = useMemo(() => {
    let list = bookings;
    if (filter === 'upcoming') {
      list = list.filter((b) => b.status === 'booked');
    } else if (filter === 'done') {
      list = list.filter((b) => b.status === 'done');
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (b) =>
          b.customer_name.toLowerCase().includes(q) ||
          b.customer_phone.includes(q) ||
          b.service_name.toLowerCase().includes(q)
      );
    }
    return list;
  }, [bookings, filter, query]);

  const upcomingCount = bookings.filter((b) => b.status === 'booked').length;
  const todayCount = bookings.filter(
    (b) => b.status === 'booked' && b.booking_date === new Date().toISOString().slice(0, 10)
  ).length;

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-900">
              <Scissors className="h-4.5 w-4.5 text-amber-100" />
            </div>
            <div>
              <p className="text-base font-semibold leading-tight tracking-tight text-stone-900">
                Willow Hair Studio
              </p>
              <p className="text-xs leading-tight text-stone-500">Owner dashboard</p>
            </div>
          </div>
          <a
            href="/"
            className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            <ChevronLeft className="h-4 w-4" /> Booking page
          </a>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-full px-4 py-2 text-sm font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Bookings</h1>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-md">
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-500">Upcoming</p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">{upcomingCount}</p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <p className="text-sm text-stone-500">Today</p>
            <p className="mt-1 text-2xl font-semibold text-stone-900">{todayCount}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex rounded-xl border border-stone-200 bg-white p-1">
            {(
              [
                ['upcoming', 'Upcoming'],
                ['done', 'Completed'],
                ['all', 'All'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
                  filter === key
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative sm:w-72">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone or service"
              className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-900 placeholder-stone-400 outline-none transition-colors focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10"
            />
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white px-4 py-14 text-center">
            <p className="font-medium text-stone-700">No bookings here yet</p>
            <p className="mt-1 text-sm text-stone-500">
              {filter === 'upcoming'
                ? 'New appointments will appear as customers book them.'
                : 'Try a different filter or search.'}
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {filtered.map((b) => {
              const done = b.status === 'done';
              const past = isPast(b);
              return (
                <li
                  key={b.id}
                  className={`rounded-2xl border bg-white p-5 transition-colors ${
                    done ? 'border-stone-100 opacity-70' : 'border-stone-200'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-stone-900">{b.customer_name}</p>
                        {done ? (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            <Check className="h-3 w-3" /> Done
                          </span>
                        ) : past ? (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                            Awaiting check-off
                          </span>
                        ) : (
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                            Upcoming
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-stone-600">
                        {b.service_name} · {formatPrice(b.service_price)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDate(b.booking_date)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTimeSlot(b.time_slot)}
                        </span>
                        <a
                          href={`tel:${b.customer_phone}`}
                          className="flex items-center gap-1.5 transition-colors hover:text-stone-900"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {b.customer_phone}
                        </a>
                      </div>
                    </div>
                    <div className="shrink-0">
                      {done ? (
                        <span className="text-sm text-stone-400">Completed</span>
                      ) : (
                        <button
                          onClick={() => markDone(b)}
                          disabled={markingId === b.id}
                          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {markingId === b.id && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Mark as done
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
