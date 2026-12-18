import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, Clock, Loader2, Scissors, Sparkles } from 'lucide-react';
import { supabase, type Booking } from '@/lib/supabase';
import {
  SERVICES,
  TIME_SLOTS,
  formatDate,
  formatPrice,
  formatTimeSlot,
  type Service,
} from '@/lib/services';

function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function getNextDays(count: number): Date[] {
  const days: Date[] = [];
  const now = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    days.push(d);
  }
  return days;
}

type Step = 'service' | 'slot' | 'details' | 'confirm';

export default function BookingPage() {
  const [step, setStep] = useState<Step>('service');
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [date, setDate] = useState<string>('');
  const [slot, setSlot] = useState<string>('');
  const [takenSlots, setTakenSlots] = useState<Set<string>>(new Set());
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const days = useMemo(() => getNextDays(14), []);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSlot('');
    // Only the taken time slots come back; customer names and phones stay private.
    supabase
      .rpc('booked_slots', { day: date })
      .then(({ data, error: slotsError }) => {
        if (cancelled) return;
        if (slotsError) setError('Could not load free times. Please refresh the page.');
        setTakenSlots(new Set(((data ?? []) as { time_slot: string }[]).map((b) => b.time_slot)));
        setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  const phoneDigits = phone.replace(/\D/g, '');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !date || !slot) return;
    setError(null);

    if (name.trim().length === 0) {
      setError('Please enter your name.');
      return;
    }
    if (phoneDigits.length < 6 || phoneDigits.length > 15) {
      setError('Please enter a valid phone number.');
      return;
    }

    setSubmitting(true);
    const booking = {
      service_id: selectedService.id,
      service_name: selectedService.name,
      service_price: selectedService.price,
      booking_date: date,
      time_slot: slot,
      customer_name: name.trim(),
      customer_phone: phoneDigits,
    };
    // No .select() here: the public key may add a booking but not read bookings back.
    const { error: insertError } = await supabase.from('bookings').insert(booking);

    setSubmitting(false);

    if (insertError) {
      setError(
        insertError?.code === '23505'
          ? 'Sorry, that time was just taken. Please pick another slot.'
          : 'Something went wrong while booking. Please try again.'
      );
      return;
    }
    setConfirmed({ ...booking, id: '', status: 'booked', created_at: new Date().toISOString() });
  }

  if (confirmed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
            <Check className="h-7 w-7 text-emerald-600" strokeWidth={2.5} />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-stone-900">
            You're booked!
          </h1>
          <p className="mt-2 text-stone-500">
            We can't wait to see you, {confirmed.customer_name.split(' ')[0]}.
          </p>
          <div className="mt-6 space-y-3 rounded-xl bg-stone-50 p-5 text-left">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">Service</span>
              <span className="font-medium text-stone-900">{confirmed.service_name}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">When</span>
              <span className="font-medium text-stone-900">
                {formatDate(confirmed.booking_date)} at {formatTimeSlot(confirmed.time_slot)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-500">Price</span>
              <span className="font-medium text-stone-900">
                {formatPrice(confirmed.service_price)}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              setConfirmed(null);
              setStep('service');
              setSelectedService(null);
              setDate('');
              setSlot('');
              setName('');
              setPhone('');
            }}
            className="mt-6 w-full rounded-xl bg-stone-900 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Book another appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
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
              <p className="text-xs leading-tight text-stone-500">Book your visit</p>
            </div>
          </div>
          <a
            href="/admin"
            className="hidden rounded-full px-4 py-2 text-sm font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 sm:block"
          >
            Owner dashboard
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
        {/* Stepper */}
        <ol className="mb-10 flex items-center justify-center gap-2 text-sm sm:gap-4">
          {(
            [
              ['service', 'Service'],
              ['slot', 'Time'],
              ['details', 'Details'],
            ] as const
          ).map(([key, label], i) => {
            const order = ['service', 'slot', 'details'];
            const active = order.indexOf(step) >= i;
            return (
              <li key={key} className="flex items-center gap-2 sm:gap-4">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                    active ? 'bg-stone-900 text-white' : 'bg-stone-200 text-stone-500'
                  }`}
                >
                  {i + 1}
                </span>
                <span className={active ? 'font-medium text-stone-900' : 'text-stone-500'}>
                  {label}
                </span>
                {i < 2 && <span className="h-px w-6 bg-stone-300 sm:w-10" />}
              </li>
            );
          })}
        </ol>

        {/* Step 1: choose service */}
        {step === 'service' && (
          <section>
            <h1 className="text-center text-3xl font-semibold tracking-tight text-stone-900">
              Choose a service
            </h1>
            <p className="mt-2 text-center text-stone-500">
              Pick what you'd like done — pricing is per person.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedService(s);
                    setStep('slot');
                  }}
                  className={`group rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                    selectedService?.id === s.id
                      ? 'border-stone-900 bg-white ring-2 ring-stone-900/10'
                      : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                      <Sparkles className="h-5 w-5 text-amber-600" />
                    </div>
                    <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                      {s.duration}
                    </span>
                  </div>
                  <h3 className="mt-4 font-medium text-stone-900">{s.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-500">{s.description}</p>
                  <p className="mt-3 text-lg font-semibold text-stone-900">
                    {formatPrice(s.price)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Step 2: date + time */}
        {step === 'slot' && selectedService && (
          <section className="mx-auto max-w-2xl">
            <h1 className="text-center text-3xl font-semibold tracking-tight text-stone-900">
              Pick a date &amp; time
            </h1>
            <p className="mt-2 text-center text-stone-500">
              {selectedService.name} · {selectedService.duration}
            </p>

            <div className="mt-8">
              <h2 className="mb-3 text-sm font-medium text-stone-700">Date</h2>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {days.map((d) => {
                  const iso = toISODate(d);
                  const active = date === iso;
                  return (
                    <button
                      key={iso}
                      onClick={() => setDate(iso)}
                      className={`flex min-w-[4.5rem] flex-col items-center rounded-xl border px-3 py-3 transition-colors ${
                        active
                          ? 'border-stone-900 bg-stone-900 text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                      }`}
                    >
                      <span
                        className={`text-xs ${active ? 'text-stone-300' : 'text-stone-400'}`}
                      >
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span className="mt-0.5 text-base font-semibold">
                        {d.getDate()}
                      </span>
                      <span
                        className={`text-xs ${active ? 'text-stone-300' : 'text-stone-400'}`}
                      >
                        {d.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <h2 className="mb-3 text-sm font-medium text-stone-700">Time</h2>
              {!date ? (
                <p className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-6 text-center text-sm text-stone-400">
                  Choose a date first to see available times.
                </p>
              ) : loadingSlots ? (
                <div className="flex items-center justify-center rounded-xl border border-stone-200 bg-white px-4 py-6 text-stone-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {TIME_SLOTS.map((t) => {
                    const taken = takenSlots.has(t);
                    const active = slot === t;
                    return (
                      <button
                        key={t}
                        disabled={taken}
                        onClick={() => setSlot(t)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors ${
                          taken
                            ? 'cursor-not-allowed border-stone-100 bg-stone-100 text-stone-300 line-through'
                            : active
                              ? 'border-stone-900 bg-stone-900 text-white'
                              : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                        }`}
                      >
                        <Clock
                          className={`h-3.5 w-3.5 ${taken ? 'hidden' : ''}`}
                        />
                        {formatTimeSlot(t)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setStep('service')}
                className="flex items-center gap-1.5 text-sm font-medium text-stone-500 transition-colors hover:text-stone-900"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
              <button
                onClick={() => setStep('details')}
                disabled={!date || !slot}
                className="rounded-xl bg-stone-900 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
              >
                Continue
              </button>
            </div>
          </section>
        )}

        {/* Step 3: details */}
        {step === 'details' && selectedService && date && slot && (
          <section className="mx-auto max-w-md">
            <h1 className="text-center text-3xl font-semibold tracking-tight text-stone-900">
              Your details
            </h1>

            <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-500">Service</span>
                <span className="font-medium text-stone-900">{selectedService.name}</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-stone-500">When</span>
                <span className="font-medium text-stone-900">
                  {formatDate(date)} at {formatTimeSlot(slot)}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-stone-500">Price</span>
                <span className="font-medium text-stone-900">
                  {formatPrice(selectedService.price)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-sm font-medium text-stone-700"
                >
                  Full name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  maxLength={80}
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-900 placeholder-stone-400 outline-none transition-colors focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10"
                />
              </div>
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1.5 block text-sm font-medium text-stone-700"
                >
                  Phone number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-stone-900 placeholder-stone-400 outline-none transition-colors focus:border-stone-900 focus:ring-2 focus:ring-stone-900/10"
                />
                <p className="mt-1.5 text-xs text-stone-400">
                  We'll only use this to confirm or reschedule your visit.
                </p>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep('slot')}
                  className="flex items-center gap-1.5 text-sm font-medium text-stone-500 transition-colors hover:text-stone-900"
                >
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-xl bg-stone-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm booking
                </button>
              </div>
            </form>
          </section>
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white py-6">
        <p className="text-center text-sm text-stone-400">
          Willow Hair Studio · Open Mon–Sat · Walk-ins welcome when slots are free
        </p>
      </footer>
    </div>
  );
}
