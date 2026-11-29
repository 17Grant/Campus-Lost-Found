'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

const POLL_MS = 60_000;

// Dispatched on window when notifications are marked read, so the bell refreshes immediately
export const NOTIFICATIONS_CHANGED = 'notifications:changed';

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const [ringKey, setRingKey] = useState(0);
  const lastCount = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ count: number }>('/notifications/unread-count');
      const previous = lastCount.current;
      lastCount.current = data.count;
      // Ring only when something new arrives while the page is open, not on first load
      if (previous !== null && data.count > previous) setRingKey((k) => k + 1);
      setCount(data.count);
    } catch {
      // Keep the last known count; the next poll will try again
    }
  }, []);

  useEffect(() => {
    refresh();

    // Poll only while the tab is visible
    const tick = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const timer = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
    };
  }, [refresh]);

  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
      className="relative rounded-md p-1.5 text-ink-muted transition-colors hover:text-ink"
    >
      {/* A new key restarts the ring animation each time the count goes up */}
      <span key={ringKey} className={`inline-flex ${ringKey > 0 ? 'bell-ring' : ''}`}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      </span>
      {count > 0 && (
        <span
          key={count}
          className="pop-in absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-on-brand"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}