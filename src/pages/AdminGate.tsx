import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Loader2, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import AdminPage from '@/pages/AdminPage';

/**
 * The owner dashboard used to be open to anyone with the /admin link.
 * Now the owner signs in with Supabase Auth, and the database itself checks
 * that the signed-in user is listed in public.admins (see the lock-down migration).
 */
export default function AdminGate() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(data === true));
  }, [session]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (authError) setError('Wrong email or password.');
  }

  if (!ready || (session && isAdmin === null)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <Loader2 className="h-6 w-6 animate-spin text-stone-400" />
      </div>
    );
  }

  if (session && isAdmin) {
    return <AdminPage onSignOut={() => supabase.auth.signOut()} />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-stone-900">
          <Lock className="h-5 w-5 text-amber-100" />
        </div>
        <h1 className="text-center text-xl font-semibold text-stone-900">Owner sign in</h1>
        {session && !isAdmin && (
          <p className="mt-3 text-center text-sm text-red-600">
            This account is not an owner.{' '}
            <button type="button" className="underline" onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </p>
        )}
        <label className="mt-6 block text-sm font-medium text-stone-700">
          Email
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-900"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-stone-700">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-stone-900"
          />
        </label>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-stone-900 py-3 font-medium text-white disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
