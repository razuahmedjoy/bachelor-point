import Link from 'next/link';
import { buttonClass } from '@/components/ui/button';

/** Bilingual on purpose: not-found pages don't receive the locale. */
export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center gap-3 py-24 text-center">
      <p className="text-5xl font-bold text-brand-300">404</p>
      <h1 className="font-display text-2xl font-bold">পাতাটি পাওয়া যায়নি · Page not found</h1>
      <p className="text-ink-muted">আপনি যে পাতাটি খুঁজছেন সেটি নেই। · The page you’re looking for doesn’t exist.</p>
      <Link href="/" className={buttonClass('primary', 'md', 'mt-4')}>
        হোম · Home
      </Link>
    </div>
  );
}
