'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { formatDateTime } from '@/lib/format';
import { NOTIFICATIONS_CHANGED } from '@/components/NotificationBell';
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
      <p className="mb-4 text-sm text-gray-600">
        Updates about your reports and claims.{' '}
        <Link href="/claims" className="text-blue-600 hover:underline">
          View my claims
        </Link>
      </p>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!items && !error && <p className="text-gray-600">Loading…</p>}

      {items && items.length === 0 && (
        <p className="py-8 text-center text-gray-500">You have no notifications yet.</p>
      )}

      <ul className="space-y-2">
        {items?.map((n) => {
          const tone = n.readAt ? 'border-gray-200 bg-white' : 'border-blue-300 bg-blue-50';
          const body = (
            <div className="flex items-start gap-3">
              {!n.readAt && (
                <span
                  aria-label="Unread"
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                />
              )}
              <div>
                <p className="text-sm text-gray-900">{n.message}</p>
                <p className="mt-1 text-xs text-gray-500">{formatDateTime(n.createdAt)}</p>
              </div>
            </div>
          );

          return (
            <li key={n.id}>
              {n.href ? (
                <Link
                  href={n.href}
                  className={`block rounded-xl border p-4 hover:border-blue-500 ${tone}`}
                >
                  {body}
                </Link>
              ) : (
                <div className={`rounded-xl border p-4 ${tone}`}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}