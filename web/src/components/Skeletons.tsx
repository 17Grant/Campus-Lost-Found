import { cardClass } from '@/lib/ui';

function Bar({ className = '' }: { className?: string }) {
  return <div className={`rounded-md bg-surface-alt motion-safe:animate-pulse ${className}`} />;
}

export function ItemCardSkeleton() {
  return (
    <div className={`${cardClass} flex gap-3 p-3`} aria-hidden="true">
      <div className="h-20 w-20 shrink-0 rounded-lg bg-surface-alt motion-safe:animate-pulse" />
      <div className="min-w-0 flex-1 space-y-2 py-1">
        <Bar className="h-4 w-24" />
        <Bar className="h-4 w-3/4" />
        <Bar className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4, label = 'Loading' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-2">
      {Array.from({ length: count }, (_, i) => (
        <ItemCardSkeleton key={i} />
      ))}
    </div>
  );
}

// Generic card-shaped placeholders for pages whose cards look different from item cards
export function BlockSkeleton({
  count = 3,
  className = 'h-24',
  label = 'Loading',
}: {
  count?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-3">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={`rounded-xl border border-line bg-surface-alt motion-safe:animate-pulse ${className}`}
        />
      ))}
    </div>
  );
}

export function ItemDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading item" className="space-y-4">
      <Bar className="h-4 w-28" />
      <div className="h-64 w-full rounded-xl bg-surface-alt motion-safe:animate-pulse" />
      <Bar className="h-5 w-32" />
      <Bar className="h-7 w-3/4" />
      <Bar className="h-4 w-full" />
      <Bar className="h-4 w-5/6" />
      <div className="h-32 w-full rounded-xl bg-surface-alt motion-safe:animate-pulse" />
    </div>
  );
}