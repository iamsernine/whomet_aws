'use client';

import { FormEvent, useEffect, useState } from 'react';
import ChatApp from './ChatApp';
import { browserBackendConfigured, getBrowserBackend } from '@/lib/backend-browser';

type Mode = 'signin' | 'signup' | 'reset' | 'new-password';

export default function AuthGate() {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('signin');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      setResetToken(token);
      setMode('new-password');
    }
    if (!browserBackendConfigured()) {
      setReady(true);
      return;
    }
    getBrowserBackend()
      .auth.getSession()
      .then(({ data }) => {
        const sessionEmail = data.session?.user.email ?? null;
        setSignedInEmail(sessionEmail);
        setEmail(sessionEmail ?? '');
      })
      .catch(() => setMessage('Could not check sign-in.'))
      .finally(() => setReady(true));
  }, []);

  if (!browserBackendConfigured()) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
        <img src="/logo.png" alt="" className="mb-6 h-16 w-16" />
        <h1 className="text-2xl font-semibold tracking-tight">Whomet</h1>
        <p className="mt-3 text-sm leading-6 text-neutral-700">
          The Amplify backend is not connected yet. Start the local stack with{' '}
          <code className="rounded bg-neutral-100 px-1">aws amplifygen3 local run</code>.
        </p>
      </main>
    );
  }

  if (!ready) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
        <p className="text-sm text-neutral-600">Checking sign-in…</p>
      </main>
    );
  }

  if (signedInEmail) {
    return (
      <ChatApp
        email={signedInEmail}
        onSignOut={() => {
          void getBrowserBackend()
            .auth.signOut()
            .then(() => {
              setSignedInEmail(null);
              setPassword('');
            });
        }}
      />
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const backend = getBrowserBackend();
    try {
      if (mode === 'signup') {
        const { error } = await backend.auth.signUp.email({ email, password, name: name || email });
        if (error) {
          setMessage(error.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' ? 'That email already has an account. Sign in instead.' : 'Could not create the account.');
          return;
        }
        setSignedInEmail(email);
        return;
      }
      if (mode === 'reset') {
        const { error } = await backend.auth.requestPasswordReset({ email, redirectTo: window.location.origin });
        setMessage(error ? 'Could not send a reset email.' : 'If that email has an account, a reset link was sent.');
        return;
      }
      if (mode === 'new-password' && resetToken) {
        const { error } = await backend.auth.resetPassword({ token: resetToken, newPassword: password });
        if (error) {
          setMessage('Could not reset the password. Request a new link.');
          return;
        }
        setMode('signin');
        setPassword('');
        setMessage('Password updated. Sign in with the new password.');
        window.history.replaceState({}, '', window.location.pathname);
        return;
      }
      const { data, error } = await backend.auth.signIn.email({ email, password });
      if (error || !data.session) {
        setMessage(error?.code === 'INVALID_EMAIL_OR_PASSWORD' ? 'Email or password is incorrect.' : 'Could not sign in.');
        return;
      }
      setSignedInEmail(data.session.user.email ?? email);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <img src="/logo.png" alt="Whomet" className="mb-6 h-16 w-16" />
      <h1 className="text-2xl font-semibold tracking-tight">Whomet</h1>
      <p className="mt-2 text-sm text-neutral-600">Who did I meet?</p>
      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
        {mode === 'signup' ? (
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none"
            placeholder="Name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        ) : null}
        {mode !== 'new-password' ? (
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none"
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        ) : null}
        {mode !== 'reset' ? (
          <input
            className="rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none"
            type="password"
            required
            minLength={8}
            placeholder={mode === 'new-password' ? 'New password' : 'Password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        ) : null}
        {message ? <p className="text-sm">{message}</p> : null}
        <button type="submit" disabled={busy} className="rounded-full bg-black px-4 py-2 text-sm text-white disabled:opacity-50">
          {mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : mode === 'new-password' ? 'Save password' : 'Sign in'}
        </button>
      </form>
      <div className="mt-4 flex flex-col gap-2 text-sm">
        {mode !== 'signin' ? (
          <button className="text-left underline" onClick={() => setMode('signin')}>
            Back to sign in
          </button>
        ) : null}
        {mode === 'signin' ? (
          <>
            <button className="text-left underline" onClick={() => setMode('signup')}>
              Create an account
            </button>
            <button className="text-left underline" onClick={() => setMode('reset')}>
              Forgot password
            </button>
          </>
        ) : null}
      </div>
    </main>
  );
}
