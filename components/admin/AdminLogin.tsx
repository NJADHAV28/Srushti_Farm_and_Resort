'use client';
import { useState } from 'react';

export function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const data = await res.json();
      if (!res.ok) {
        const until = data.lockedUntil ? ` (until ${new Date(data.lockedUntil).toLocaleTimeString('en-IN')})` : '';
        throw new Error((data.error ?? 'Login failed') + until);
      }
      window.location.reload();
    } catch (err) {
      setError((err as Error).message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-forest-900 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-surface p-8 shadow-2xl">
        <p className="font-serif text-3xl text-ink">Srushti</p>
        <p className="text-xs uppercase tracking-widest2 text-accent">Console</p>
        <label className="label mt-8" htmlFor="u">Username</label>
        <input id="u" className="input" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required />
        <label className="label mt-4" htmlFor="p">Password</label>
        <div className="relative">
          <input id="p" className="input pr-16" type={show ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-controls="p" className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-accent">
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-forest mt-6 w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="mt-4 text-center text-[11px] text-muted">Locked for 15 minutes after 5 failed attempts.</p>
      </form>
    </main>
  );
}
