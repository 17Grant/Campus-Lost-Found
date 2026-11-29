'use client';

import Link from 'next/link';
import AnimatedCheck from '@/components/AnimatedCheck';
import ItemCard from '@/components/ItemCard';
import { buttonClass, noticeClass } from '@/lib/ui';
import type { Item, ItemMatch } from '@/types';

interface Props {
  item: Item;
  matches: ItemMatch[];
  onDone: () => void;
}

export default function MatchResultsModal({ item, matches, onDone }: Props) {
  const isLost = item.type === 'LOST';

  let message: string;
  if (matches.length > 0) {
    message = isLost
      ? 'These found items look similar to yours. Open one to see details.'
      : 'These lost reports look similar to what you found. Open one to see details.';
  } else {
    message = isLost
      ? 'No similar found items yet. Your report is listed so a match can be found later.'
      : 'No matching lost reports yet. Your item is listed so its owner can find it.';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-title"
      className="fade fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
    >
      <div className="pop-in max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-surface p-5 text-ink sm:rounded-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-ink">
            <AnimatedCheck className="h-5 w-5" />
          </span>
          <h2 id="match-title" className="text-lg font-bold">
            Report submitted
          </h2>
        </div>
        <p className="mt-2 text-sm text-ink-muted">{message}</p>

        {!isLost && item.custodyLocation && (
          <p className={`mt-3 ${noticeClass('warning')}`}>
            If you haven&apos;t already, please hand the item in at{' '}
            <strong>{item.custodyLocation}</strong>.
          </p>
        )}

        {matches.length > 0 && (
          <div className="mt-4 space-y-2">
            {matches.map((m, i) => (
              <ItemCard key={m.id} item={m} similarity={m.similarity} index={i} />
            ))}
          </div>
        )}

        <div className="mt-5 flex gap-2">
          <Link href={`/items/${item.id}`} className={`${buttonClass('secondary')} flex-1`}>
            View my report
          </Link>
          <button type="button" onClick={onDone} className={`${buttonClass('primary')} flex-1`}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}