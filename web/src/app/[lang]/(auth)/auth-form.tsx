'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n/dictionaries';
import { loginAction, registerAction, type AuthFormState } from './actions';

export function AuthForm({
  mode,
  locale,
  dict,
}: {
  mode: 'login' | 'register';
  locale: Locale;
  dict: Dictionary['auth'];
}) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    mode === 'login' ? loginAction : registerAction,
    {},
  );
  const error =
    state.error === 'invalid'
      ? dict.invalid
      : state.error === 'emailTaken'
        ? dict.emailTaken
        : state.error === 'validation'
          ? state.messages?.join(' · ')
          : state.error
            ? dict.genericError
            : null;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />

      {mode === 'register' && (
        <div>
          <label className="label" htmlFor="name">{dict.name}</label>
          <input id="name" name="name" className="field" required minLength={2} maxLength={100} autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">{dict.email}</label>
        <input id="email" name="email" type="email" className="field" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">{dict.password}</label>
        <input
          id="password"
          name="password"
          type="password"
          className="field"
          required
          minLength={mode === 'register' ? 8 : 1}
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        />
      </div>
      {mode === 'register' && (
        <div>
          <label className="label" htmlFor="phone">{dict.phone}</label>
          <input id="phone" name="phone" type="tel" className="field" placeholder="01XXXXXXXXX" autoComplete="tel" pattern="(\+?88)?01[3-9][0-9]{8}" />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={buttonClass('primary', 'lg', 'w-full')}>
        {mode === 'login' ? dict.submitLogin : dict.submitRegister}
      </button>

      <p className="text-center text-sm text-ink-muted">
        {mode === 'login' ? dict.noAccount : dict.haveAccount}{' '}
        <Link
          href={`/${locale}/${mode === 'login' ? 'register' : 'login'}`}
          onClick={(e) => {
            // Keep the return path when switching between log in and sign up.
            e.currentTarget.search = window.location.search;
          }}
          className="font-semibold text-brand-700 hover:underline"
        >
          {mode === 'login' ? dict.submitRegister : dict.submitLogin}
        </Link>
      </p>
    </form>
  );
}
