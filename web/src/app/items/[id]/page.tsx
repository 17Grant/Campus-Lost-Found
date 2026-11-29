'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useConfirm } from '@/components/ConfirmProvider';
import AnimatedCheck from '@/components/AnimatedCheck';
import { ItemDetailSkeleton } from '@/components/Skeletons';
import { CLAIM_LABELS, STATUS_LABELS, formatDate } from '@/lib/format';
import { badgeClass, buttonClass, cardClass, inputClass, noticeClass, type NoticeTone } from '@/lib/ui';
import type { ClaimSummary, ItemDetail, MyClaim } from '@/types';

function Notice({ tone, children }: { tone: NoticeTone; children: ReactNode }) {
  return <div className={`mt-4 ${noticeClass(tone)}`}>{children}</div>;
}

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const confirm = useConfirm();

  const [item, setItem] = useState<ItemDetail | null>(null);
  const [claim, setClaim] = useState<ClaimSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<{ item: ItemDetail }>(`/items/${id}`)
      .then((data) => setItem(data.item))
      .catch((err) =>
        setError(
          err instanceof ApiError && err.status === 404
            ? 'This item could not be found.'
            : 'Could not load this item.',
        ),
      );
    api<{ claims: MyClaim[] }>('/claims/mine')
      .then((data) => setClaim(data.claims.find((c) => c.item.id === id) ?? null))
      .catch(() => {});
  }, [user, id]);

  async function submitClaim(e: FormEvent) {
    e.preventDefault();
    if (!item) return;

    const ok = await confirm({
      title: 'Submit your answer?',
      message: 'You only get one attempt for this item, so check your answer before continuing.',
      confirmLabel: 'Submit claim',
      cancelLabel: 'Review answer',
    });
    if (!ok) return;

    setSubmitting(true);
    setClaimError(null);
    try {
      const data = await api<{ claim: ClaimSummary }>('/claims', {
        method: 'POST',
        body: { itemId: item.id, proofAnswer: answer.trim() },
      });
      setClaim(data.claim);
      const fresh = await api<{ item: ItemDetail }>(`/items/${item.id}`).catch(() => null);
      if (fresh) setItem(fresh.item);
    } catch (err) {
      setClaimError(err instanceof ApiError ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="mb-4 text-ink-muted">{error}</p>
        <Link href="/" className="text-accent hover:underline">
          Back to browse
        </Link>
      </main>
    );
  }

  if (!item) {
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        <ItemDetailSkeleton />
      </main>
    );
  }

  const isLost = item.type === 'LOST';
  const holdingPlace = item.custodyLocation ?? 'the security desk';

  let panel: ReactNode = null;

  if (claim) {
    if (claim.status === 'PENDING') {
      panel = (
        <Notice tone="info">
          <p className="font-medium">Claim submitted. Waiting for desk review.</p>
          <p className="mt-1">
            Bring your Student ID and show this code at <strong>{holdingPlace}</strong>:
          </p>
          <p className="pop-in my-2 text-center font-mono text-3xl font-bold tracking-[0.3em]">
            {claim.pickupCode}
          </p>
        </Notice>
      );
    } else if (claim.status === 'APPROVED') {
      panel = (
        <Notice tone="success">
          <div className="flex items-center gap-3">
            <AnimatedCheck className="h-6 w-6 shrink-0" />
            <p>Your claim was approved. This item has been returned to you.</p>
          </div>
        </Notice>
      );
    } else {
      panel = (
        <Notice tone="warning">
          Your claim was {CLAIM_LABELS[claim.status].toLowerCase()}. If you believe this is a
          mistake, visit {holdingPlace}.
        </Notice>
      );
    }
  } else if (item.isMine) {
    panel = (
      <Notice tone="info">
        {isLost
          ? 'This is your lost report. Check the browse page for found items that match.'
          : item.status === 'OPEN'
            ? `This is your found report. Please hand the item in at ${holdingPlace}. It opens for claims once the desk confirms receipt.`
            : 'This is your found report. The item is at the security desk and can now be claimed by its owner.'}
      </Notice>
    );
  } else if (isLost) {
    panel = (
      <Notice tone="info">
        Found this item?{' '}
        <Link href="/report?type=found" className="font-medium text-accent underline">
          Report it as found
        </Link>{' '}
        and hand it in at a drop-off point.
      </Notice>
    );
  } else if (item.status === 'OPEN') {
    panel = (
      <Notice tone="warning">
        This item has not been received at the security desk yet. Claims open once it has.
      </Notice>
    );
  } else if (item.status === 'RESOLVED' || item.status === 'ARCHIVED') {
    panel = <Notice tone="info">This item is no longer available.</Notice>;
  } else {
    panel = (
      <form onSubmit={submitClaim} className={`${cardClass} mt-4 space-y-3 p-4`}>
        <h2 className="font-semibold">Is this yours?</h2>
        <label htmlFor="proof" className="block text-sm font-medium">
          {item.secretPrompt ??
            'Describe something only the owner would know (marks, contents, serial number).'}
        </label>
        <textarea
          id="proof"
          required
          minLength={2}
          maxLength={500}
          rows={3}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className={inputClass}
        />
        <p className="text-xs text-ink-faint">
          You get one attempt per item. You will receive a pickup code to show at {holdingPlace}{' '}
          along with your Student ID.
        </p>
        {claimError && (
          <p role="alert" className={noticeClass('danger')}>
            {claimError}
          </p>
        )}
        <button type="submit" disabled={submitting} className={buttonClass('primary', { block: true })}>
          {submitting ? 'Submitting…' : 'Submit claim'}
        </button>
      </form>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/" className="mb-4 inline-block text-sm text-accent hover:underline">
        ← Back to browse
      </Link>

      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.title}
          className="mb-4 max-h-80 w-full rounded-xl object-cover"
        />
      )}

      <div className="mb-2 flex items-center gap-2">
        <span className={badgeClass(isLost ? 'lost' : 'found')}>{isLost ? 'Lost' : 'Found'}</span>
        <span className="text-sm text-ink-faint">{STATUS_LABELS[item.status]}</span>
        {item.isMine && <span className="text-sm text-ink-faint">· Your report</span>}
      </div>

      <h1 className="mb-3 text-2xl font-bold">{item.title}</h1>
      <p className="mb-4 whitespace-pre-wrap text-ink">{item.description}</p>

      <dl className={`${cardClass} space-y-2 p-4 text-sm`}>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-faint">Category</dt>
          <dd>{item.category}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-faint">{isLost ? 'Lost at' : 'Found at'}</dt>
          <dd>{item.campusZone}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-ink-faint">Date</dt>
          <dd>{formatDate(item.eventDate)}</dd>
        </div>
        {item.custodyLocation && (
          <div className="flex justify-between gap-4">
            <dt className="text-ink-faint">Held at</dt>
            <dd>{item.custodyLocation}</dd>
          </div>
        )}
      </dl>

      {panel}
    </main>
  );
}