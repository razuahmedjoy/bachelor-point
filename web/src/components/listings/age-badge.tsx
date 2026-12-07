import clsx from 'clsx';
import { Clock } from 'lucide-react';
import type { AgeLabel } from '@/i18n/format';

const tierClass = {
  fresh: 'bg-age-fresh-bg text-age-fresh',
  recent: 'bg-age-recent-bg text-age-recent',
  stale: 'bg-age-stale-bg text-age-stale',
} as const;

/** "Today" in green, "3 days ago" in grey, "9 days old" in muted amber. */
export function AgeBadge({ age, className }: { age: AgeLabel; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-xs font-medium',
        tierClass[age.tier],
        className,
      )}
    >
      <Clock className="size-3" aria-hidden />
      {age.label}
    </span>
  );
}
