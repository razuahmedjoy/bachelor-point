import clsx from 'clsx';
import type { ListingType } from '@/lib/api/types';
import { TYPE_ICONS } from './type-icon';

/**
 * Shown where a listing has no photo: a soft brand-colored panel with the
 * property-type icon, so cards and pages never look broken or empty.
 */
export function PhotoPlaceholder({
  type,
  label,
  className,
  size = 'md',
}: {
  type: ListingType;
  label?: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const Icon = TYPE_ICONS[type];
  return (
    <div
      role="img"
      aria-label={label}
      className={clsx(
        'relative flex flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200 text-brand-500',
        className,
      )}
    >
      {/* subtle pattern so large placeholders don't look flat */}
      <svg aria-hidden className="absolute inset-0 size-full opacity-[0.18]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="bd-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bd-dots)" />
      </svg>
      <Icon
        aria-hidden
        strokeWidth={1.5}
        className={clsx('relative', { xs: 'size-5', sm: 'size-9', md: 'size-14', lg: 'size-20' }[size])}
      />
      {label && (size === 'md' || size === 'lg') && <span className="relative text-xs font-medium text-brand-700/80">{label}</span>}
    </div>
  );
}
