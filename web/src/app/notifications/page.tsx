'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { BlockSkeleton } from '@/components/Skeletons';
import { formatDateTime } from '@/lib/format';
import { NOTIFICATIONS_CHANGED } from '@/components/NotificationBell';
import { cardClass, noticeClass } from '@/lib/ui';
import type { AppNotification } from '@/types';

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      try {
        const data = await api<{ notifications: AppNotification[]; unreadCount: number }>(
          '/notifications?limit=50',
        );
        if (cancelled) return;
        setItems(data.notifications);

        // Unread items stay highlighted during this visit but are marked read on the server
        const unreadIds = data.notifications.filter((n) => !n.readAt).map((n) => n.id);
        if (unreadIds.length > 0) {
          await api('/notifications/read', { method: 'POST', body: { ids: unreadIds } });
          window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));
        }
      } catch {
        if (!cancelled) setError('Could not load notifications.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold">Notifications</h1>
      <p className="mb-4 text-sm text-ink-muted">
        Updates about your reports and claims.{' '}
        <Link href="/claims" className="text-accent hover:underline">
          View my claims
        </Link>
      </p>

      {error && <p className={noticeClass('danger')}>{error}</p>}
      {!items && !error && (
        <BlockSkeleton count={4} className="h-16" label="Loading notifications" />
      )}

      {items && items.length === 0 && (
        <p className="py-8 text-center text-ink-faint">You have no notifications yet.</p>
      )}

      <ul className="space-y-2">
        {items?.map((n, i) => {
          const tone = n.readAt ? cardClass : 'rounded-xl border border-accent/40 bg-brand-soft';
          const body = (
            <div className="flex items-start gap-3">
              {!n.readAt && (
                <span
                  aria-label="Unread"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"
                />
              )}
              <div>
                <p className="text-sm">{n.message}</p>
                <p className="mt-1 text-xs text-ink-faint">{formatDateTime(n.createdAt)}</p>
              </div>
            </div>
          );

          return (
            <li key={n.id} style={{ '--i': i } as CSSProperties} className="reveal">
              {n.href ? (
                <Link
                  href={n.href}
                  className={`block p-4 transition-colors hover:border-accent ${tone}`}
                >
                  {body}
                </Link>
              ) : (
                <div className={`p-4 ${tone}`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}