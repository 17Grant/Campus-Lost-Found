'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { buttonClass, cardClass, inputClass, noticeClass } from '@/lib/ui';
import type { User } from '@/types';

const DOMAIN_HINT = process.env.NEXT_PUBLIC_ALLOWED_DOMAIN ?? '';

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const normalizedEmail = email.trim().toLowerCase();

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await api('/auth/request-otp', { method: 'POST', body: { email: normalizedEmail } });
      setStep('code');
      setInfo('Code sent. Check your campus email.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const name = fullName.trim();
      await api<{ user: User }>('/auth/verify-otp', {
        method: 'POST',
        body: { email: normalizedEmail, code, ...(name ? { fullName: name } : {}) },
      });
      await refresh();
      router.push('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-10">
      <h1 className="mb-1 text-3xl font-bold tracking-tight">Campus Lost &amp; Found</h1>
      <p className="mb-6 text-sm text-ink-muted">Sign in with your campus email.</p>

      <div className={`${cardClass} p-5`}>
        {error && (
          <p role="alert" className={`mb-4 ${noticeClass('danger')}`}>
            {error}
          </p>
        )}
        {info && <p className={`mb-4 ${noticeClass('success')}`}>{info}</p>}

        {step === 'email' ? (
          <form onSubmit={requestCode} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium">
                Campus email
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`you${DOMAIN_HINT}`}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={busy} className={buttonClass('primary', { block: true })}>
              {busy ? 'Sending…' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="space-y-4">
            <p className="text-sm text-ink-muted">
              Enter the 6-digit code sent to <strong className="text-ink">{normalizedEmail}</strong>.
            </p>
            <div>
              <label htmlFor="code" className="mb-1 block text-sm font-medium">
                Code
              </label>
              <input
                id="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                className={`${inputClass} tracking-[0.4em]`}
              />
            </div>
            <div>
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium">
                Full name <span className="font-normal text-ink-faint">(first time only)</span>
              </label>
              <input
                id="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className={buttonClass('primary', { block: true })}
            >
              {busy ? 'Verifying…' : 'Sign in'}
            </button>
            <div className="flex justify-between text-sm">
              <button
                type="button"
                disabled={busy}
                onClick={() => requestCode()}
                className="text-accent hover:underline disabled:opacity-60"
              >
                Resend code
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setCode('');
                  setError(null);
                  setInfo(null);
                }}
                className="text-ink-muted hover:underline"
              >
                Use a different email
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}