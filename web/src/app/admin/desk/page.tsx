'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useConfirm } from '@/components/ConfirmProvider';
import { formatDateTime } from '@/lib/format';
import {
  badgeClass,
  buttonClass,
  cardClass,
  compactFieldClass,
  inputClass,
  noticeClass,
  tabClass,
  tabsClass,
} from '@/lib/ui';
import type { AdminClaim, AdminIntakeItem } from '@/types';

type Tab = 'claims' | 'intake';
type Verification = { prompt: string; answer: string };

function MatchBadge({ match }: { match: boolean | null }) {
  if (match === true) return <span className={badgeClass('success')}>Answer matches</span>;
  if (match === false) {
    return <span className={badgeClass('warning')}>Does not match. Check against the item.</span>;
  }
  return <span className={badgeClass('neutral')}>No verification question set</span>;
}

function IntakeCard({
  item,
  busy,
  onReceive,
}: {
  item: AdminIntakeItem;
  busy: boolean;
  onReceive: (item: AdminIntakeItem, verification: Verification | null) => void;
}) {
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const needsQuestion = !item.secretPrompt;

  function submit() {
    setFormError(null);
    const p = prompt.trim();
    const a = answer.trim();

    if (needsQuestion && Boolean(p) !== Boolean(a)) {
      setFormError('Fill in both the question and the answer, or leave both empty.');
      return;
    }
    if (needsQuestion && p && p.length < 5) {
      setFormError('The question needs at least 5 characters.');
      return;
    }
    onReceive(item, needsQuestion && p && a ? { prompt: p, answer: a } : null);
  }

  return (
    <article className={`${cardClass} p-4`}>
      <div className="flex gap-3">
        {item.imageUrl && (
          <img src={item.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        )}
        <div className="min-w-0">
          <p className="font-medium">{item.title}</p>
          <p className="text-xs text-ink-faint">
            {item.category} · found at {item.campusZone}
          </p>
          <p className="text-xs text-ink-faint">
            Hand-in point: {item.custodyLocation ?? 'not specified'}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-muted">{item.description}</p>
      <p className="mt-2 text-xs text-ink-faint">
        Reported by {item.reporter.fullName} ({item.reporter.email}) ·{' '}
        {formatDateTime(item.createdAt)}
      </p>

      {needsQuestion ? (
        <div className="mt-4 space-y-2 rounded-lg bg-surface-alt p-3">
          <p className="text-sm text-ink-muted">
            <strong className="text-ink">No verification question yet.</strong> Look at the item
            and add one only its owner could answer. It is optional, but it lets the system
            pre-check claims. Keep the answer out of the description and photo.
          </p>
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            maxLength={200}
            placeholder="Question, e.g. What is written inside the cover?"
            aria-label="Verification question"
            className={compactFieldClass}
          />
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={100}
            placeholder="Answer"
            aria-label="Verification answer"
            className={compactFieldClass}
          />
          {formError && (
            <p role="alert" className="text-sm text-danger-ink">
              {formError}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-ink-faint">
          Verification question: <em>{item.secretPrompt}</em>
        </p>
      )}

      <button
        onClick={submit}
        disabled={busy}
        className={`${buttonClass('primary', { block: true })} mt-4`}
      >
        {busy ? 'Saving…' : 'Mark as received'}
      </button>
    </article>
  );
}

export default function AdminDeskPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const confirm = useConfirm();
  const isAdmin = user?.role === 'SECURITY_ADMIN';

  const [tab, setTab] = useState<Tab>('claims');
  const [claims, setClaims] = useState<AdminClaim[] | null>(null);
  const [intake, setIntake] = useState<AdminIntakeItem[] | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [activeCode, setActiveCode] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login');
    else if (!isAdmin) router.replace('/');
  }, [loading, user, isAdmin, router]);

  const loadClaims = useCallback(async (code: string) => {
    try {
      const query = code ? `?code=${encodeURIComponent(code)}` : '';
      const data = await api<{ claims: AdminClaim[] }>(`/admin/claims${query}`);
      setClaims(data.claims);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load claims');
    }
  }, []);

  const loadIntake = useCallback(async () => {
    try {
      const data = await api<{ items: AdminIntakeItem[] }>('/admin/intake');
      setIntake(data.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load items');
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    loadClaims('');
    loadIntake();
  }, [isAdmin, loadClaims, loadIntake]);

  function searchCode(e: FormEvent) {
    e.preventDefault();
    const code = codeInput.trim().toUpperCase();
    setActiveCode(code);
    setNotice(null);
    loadClaims(code);
  }

  function clearSearch() {
    setCodeInput('');
    setActiveCode('');
    loadClaims('');
  }

  async function decide(claim: AdminClaim, decision: 'APPROVED' | 'REJECTED') {
    const ok =
      decision === 'APPROVED'
        ? await confirm({
            title: `Hand over "${claim.item.title}"?`,
            message: `This item will be released to ${claim.claimant.fullName}. Confirm you have checked their Student ID before approving.`,
            confirmLabel: 'Approve handover',
            tone: 'success',
          })
        : await confirm({
            title: 'Reject this claim?',
            message: `${claim.claimant.fullName}'s claim for "${claim.item.title}" will be rejected and they will be notified.`,
            confirmLabel: 'Reject claim',
            tone: 'danger',
          });
    if (!ok) return;

    setBusyId(claim.id);
    setError(null);
    setNotice(null);
    try {
      await api(`/admin/claims/${claim.id}/decision`, { method: 'POST', body: { decision } });
      setNotice(decision === 'APPROVED' ? 'Claim approved. Item marked as returned.' : 'Claim rejected.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusyId(null);
      await loadClaims(activeCode);
    }
  }

  async function receive(item: AdminIntakeItem, verification: Verification | null) {
    const ok = await confirm({
      title: 'Item received at the desk?',
      message: `Confirm "${item.title}" is physically here. This opens it for claims and notifies the finder.`,
      confirmLabel: 'Mark as received',
    });
    if (!ok) return;

    setBusyId(item.id);
    setError(null);
    setNotice(null);

    const body: Record<string, string> = {};
    if (verification) {
      body.secretPrompt = verification.prompt;
      body.secretAnswer = verification.answer;
    }

    try {
      await api(`/admin/items/${item.id}/intake`, { method: 'POST', body });
      setNotice('Item received. It is now open for claims.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setBusyId(null);
      await loadIntake();
    }
  }

  if (loading || !isAdmin) {
    return <main className="mx-auto max-w-2xl px-4 py-10 text-ink-muted">Loading…</main>;
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Security desk</h1>

      <div className={`mb-4 ${tabsClass}`} role="group" aria-label="Desk sections">
        <button
          type="button"
          aria-pressed={tab === 'claims'}
          onClick={() => setTab('claims')}
          className={tabClass(tab === 'claims')}
        >
          Pending claims{claims ? ` (${claims.length})` : ''}
        </button>
        <button
          type="button"
          aria-pressed={tab === 'intake'}
          onClick={() => setTab('intake')}
          className={tabClass(tab === 'intake')}
        >
          Awaiting intake{intake ? ` (${intake.length})` : ''}
        </button>
      </div>

      {error && (
        <p role="alert" className={`mb-4 ${noticeClass('danger')}`}>
          {error}
        </p>
      )}
      {notice && <p className={`mb-4 ${noticeClass('success')}`}>{notice}</p>}

      {tab === 'claims' && (
        <section>
          <form onSubmit={searchCode} className="mb-4 flex gap-2">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="Pickup code"
              aria-label="Pickup code"
              className={`${inputClass} min-w-0 flex-1 font-mono uppercase tracking-widest`}
            />
            <button type="submit" className={buttonClass('primary')}>
              Find
            </button>
            {activeCode && (
              <button type="button" onClick={clearSearch} className={buttonClass('secondary')}>
                Clear
              </button>
            )}
          </form>

          {!claims && !error && <p className="text-ink-muted">Loading…</p>}
          {claims && claims.length === 0 && (
            <p className="py-8 text-center text-ink-faint">
              {activeCode ? `No pending claim with code ${activeCode}.` : 'No pending claims.'}
            </p>
          )}

          <div className="space-y-4">
            {claims?.map((c) => {
              const own = c.claimant.email === user?.email;
              return (
                <article key={c.id} className={`${cardClass} p-4`}>
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 gap-3">
                      {c.item.imageUrl && (
                        <img
                          src={c.item.imageUrl}
                          alt=""
                          className="h-16 w-16 shrink-0 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium">{c.item.title}</p>
                        <p className="text-xs text-ink-faint">
                          {c.item.category} · held at {c.item.custodyLocation ?? 'desk'}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-lg font-bold tracking-widest">
                      {c.pickupCode}
                    </span>
                  </div>

                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-lg bg-surface-alt p-3">
                      <p className="text-xs font-medium text-ink-faint">Verification question</p>
                      <p>{c.item.secretPrompt ?? 'None set'}</p>
                    </div>
                    <div className="rounded-lg bg-surface-alt p-3">
                      <p className="text-xs font-medium text-ink-faint">Claimant&apos;s answer</p>
                      <p className="whitespace-pre-wrap">{c.proofAnswer}</p>
                    </div>
                  </div>

                  <div className="mt-3">
                    <MatchBadge match={c.answerMatch} />
                  </div>

                  <p className="mt-3 text-sm">
                    <strong>{c.claimant.fullName}</strong> · {c.claimant.email}
                    {c.claimant.studentId ? ` · ID ${c.claimant.studentId}` : ''}
                  </p>
                  <p className="text-xs text-ink-faint">Submitted {formatDateTime(c.createdAt)}</p>

                  {own ? (
                    <p className={`mt-3 ${noticeClass('warning')}`}>
                      This is your own claim. Another admin must review it.
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => decide(c, 'REJECTED')}
                        disabled={busyId === c.id}
                        className={buttonClass('danger')}
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => decide(c, 'APPROVED')}
                        disabled={busyId === c.id}
                        className={buttonClass('success')}
                      >
                        Approve handover
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'intake' && (
        <section>
          <p className="mb-4 text-sm text-ink-muted">
            Found items reported online. Mark an item as received once it is physically at the
            desk, which opens it for claims.
          </p>

          {!intake && !error && <p className="text-ink-muted">Loading…</p>}
          {intake && intake.length === 0 && (
            <p className="py-8 text-center text-ink-faint">Nothing waiting for intake.</p>
          )}

          <div className="space-y-4">
            {intake?.map((item) => (
              <IntakeCard
                key={item.id}
                item={item}
                busy={busyId === item.id}
                onReceive={receive}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}