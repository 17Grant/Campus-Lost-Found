'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { BlockSkeleton } from '@/components/Skeletons';
import { CLAIM_LABELS, STATUS_LABELS, formatDateTime } from '@/lib/format';
import { badgeClass, cardClass, noticeClass, type BadgeKind } from '@/lib/ui';
import type { ClaimStatus, MyClaim } from '@/types';

const CLAIM_BADGE: Record<ClaimStatus, BadgeKind> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

export default function MyClaimsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [claims, setClaims] = useState<MyClaim[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    api<{ claims: MyClaim[] }>('/claims/mine')
      .then((data) => setClaims(data.claims))
      .catch(() => setError('Could not load your claims.'));
  }, [user]);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold">My claims</h1>

      {error && <p className={noticeClass('danger')}>{error}</p>}
      {!claims && !error && <BlockSkeleton count={3} className="h-28" label="Loading claims" />}

      {claims && claims.length === 0 && (
        <p className="text-ink-muted">
          You have not claimed anything yet.{' '}
          <Link href="/" className="text-accent hover:underline">
            Browse found items
          </Link>
        </p>
      )}

      <div className="space-y-3">
        {claims?.map((c, i) => (
          <div
            key={c.id}
            style={{ '--i': i } as CSSProperties}
            className={`${cardClass} reveal p-4`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className={badgeClass(CLAIM_BADGE[c.status])}>{CLAIM_LABELS[c.status]}</span>
              <span className="text-xs text-ink-faint">{formatDateTime(c.createdAt)}</span>
            </div>
            <Link href={`/items/${c.item.id}`} className="font-medium hover:underline">
              {c.item.title}
            </Link>
            <p className="text-sm text-ink-faint">Item status: {STATUS_LABELS[c.item.status]}</p>

            {c.status === 'PENDING' && c.pickupCode && (
              <div className="pop-in mt-3 rounded-lg bg-surface-alt px-3 py-2 text-center">
                <p className="text-xs text-ink-muted">
                  Show this code and your Student ID at{' '}
                  {c.item.custodyLocation ?? 'the security desk'}
                </p>
                <p className="font-mono text-2xl font-bold tracking-[0.3em]">{c.pickupCode}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}