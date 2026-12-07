import clsx from 'clsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold rounded-md transition-colors disabled:opacity-60 disabled:pointer-events-none whitespace-nowrap';

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-on-brand hover:bg-brand-700 shadow-sm',
  secondary: 'bg-surface text-ink border border-line-strong hover:bg-surface-muted',
  ghost: 'text-ink-soft hover:bg-brand-50 hover:text-brand-700',
  danger: 'bg-surface text-danger border border-line-strong hover:bg-red-50',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

/** Class names for a button-looking element (works on <button>, <Link> and <a>). */
export function buttonClass(variant: Variant = 'primary', size: Size = 'md', extra?: string): string {
  return clsx(base, variants[variant], sizes[size], extra);
}
