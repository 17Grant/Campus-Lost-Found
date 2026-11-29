import Link from 'next/link';
import type { ItemSummary } from '@/types';
import { STATUS_LABELS, formatDate } from '@/lib/format';
import { badgeClass, cardClass } from '@/lib/ui';

interface Props {
  item: ItemSummary;
  similarity?: number;
}

export default function ItemCard({ item, similarity }: Props) {
  const isLost = item.type === 'LOST';

  return (
    <Link
      href={`/items/${item.id}`}
      className={`${cardClass} flex gap-3 p-3 transition-colors hover:border-accent`}
    >
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-20 w-20 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-surface-alt text-xs text-ink-faint">
          No photo
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          <span className={badgeClass(isLost ? 'lost' : 'found')}>{isLost ? 'Lost' : 'Found'}</span>
          <span className="text-xs text-ink-faint">{STATUS_LABELS[item.status]}</span>
          {similarity !== undefined && (
            <span className="text-xs font-medium text-accent">
              {Math.round(similarity * 100)}% match
            </span>
          )}
        </div>
        <p className="truncate font-medium">{item.title}</p>
        <p className="truncate text-sm text-ink-muted">
          {item.category} · {item.campusZone}
        </p>
        <p className="text-xs text-ink-faint">{formatDate(item.eventDate)}</p>
      </div>
    </Link>
  );
}