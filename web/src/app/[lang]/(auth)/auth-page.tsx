import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { AuthForm } from './auth-form';

/** Fully static: the return path (?next=) is read by the server action, so nothing here waits on the request. */
export function AuthPage({ mode, locale, dict }: { mode: 'login' | 'register'; locale: Locale; dict: Dictionary }) {
  return (
    <div className="container-page flex justify-center py-12 sm:py-20">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink">
          {mode === 'login' ? dict.auth.loginTitle : dict.auth.registerTitle}
        </h1>
        <p className="mb-6 mt-1 text-sm text-ink-muted">
          {mode === 'login' ? dict.auth.loginSubtitle : dict.auth.registerSubtitle}
        </p>
        <AuthForm mode={mode} locale={locale} dict={dict.auth} />
      </div>
    </div>
  );
}
