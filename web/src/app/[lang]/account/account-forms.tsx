'use client';

import { CheckCircle2 } from 'lucide-react';
import { useActionState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type { User } from '@/lib/api/types';
import { changePasswordAction, updateProfileAction, type AccountFormState } from './actions';

export interface AccountLabels {
  profileTitle: string;
  profileHint: string;
  name: string;
  email: string;
  emailHint: string;
  phone: string;
  language: string;
  save: string;
  saved: string;
  passwordTitle: string;
  passwordHint: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  mismatch: string;
  changePassword: string;
  passwordChanged: string;
}

function Status({ state, okText, mismatch }: { state: AccountFormState; okText: string; mismatch?: string }) {
  if (state.ok)
    return (
      <p role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700">
        <CheckCircle2 className="size-4" aria-hidden />
        {okText}
      </p>
    );
  if (state.error)
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error === 'mismatch' && mismatch ? mismatch : state.error}
      </p>
    );
  return null;
}

export function ProfileForm({ user, labels }: { user: User; labels: AccountLabels }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="card flex flex-col gap-4 p-5">
      <div>
        <h2 className="font-display text-lg font-bold text-ink">{labels.profileTitle}</h2>
        <p className="text-sm text-ink-muted">{labels.profileHint}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">{labels.name}</label>
          <input id="name" name="name" className="field" required minLength={2} maxLength={100} defaultValue={user.name} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="email">{labels.email}</label>
          <input id="email" className="field bg-surface-muted text-ink-muted" value={user.email} readOnly aria-describedby="email-hint" />
          <p id="email-hint" className="mt-1 text-xs text-ink-muted">{labels.emailHint}</p>
        </div>
        <div>
          <label className="label" htmlFor="phone">{labels.phone}</label>
          <input
            id="phone"
            name="phone"
            type="tel"
            className="field"
            defaultValue={user.phone ?? ''}
            placeholder="01XXXXXXXXX"
            pattern="(\+?88)?01[3-9][0-9]{8}"
            autoComplete="tel"
          />
        </div>
        <div>
          <label className="label" htmlFor="preferredLocale">{labels.language}</label>
          <Select
            id="preferredLocale"
            name="preferredLocale"
            defaultValue={user.preferredLocale}
            options={[
              { value: 'bn', label: 'বাংলা' },
              { value: 'en', label: 'English' },
            ]}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={buttonClass('primary', 'md')}>
          {labels.save}
        </button>
        <Status state={state} okText={labels.saved} />
      </div>
    </form>
  );
}

export function PasswordForm({ labels }: { labels: AccountLabels }) {
  const [state, action, pending] = useActionState<AccountFormState, FormData>(changePasswordAction, {});
  return (
    <form action={action} className="card flex flex-col gap-4 p-5" key={state.ok ? 'done' : 'form'}>
      <div>
        <h2 className="font-display text-lg font-bold text-ink">{labels.passwordTitle}</h2>
        <p className="text-sm text-ink-muted">{labels.passwordHint}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="currentPassword">{labels.currentPassword}</label>
          <input id="currentPassword" name="currentPassword" type="password" className="field" required autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="newPassword">{labels.newPassword}</label>
          <input id="newPassword" name="newPassword" type="password" className="field" required minLength={8} autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirmPassword">{labels.confirmPassword}</label>
          <input id="confirmPassword" name="confirmPassword" type="password" className="field" required minLength={8} autoComplete="new-password" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={buttonClass('secondary', 'md')}>
          {labels.changePassword}
        </button>
        <Status state={state} okText={labels.passwordChanged} mismatch={labels.mismatch} />
      </div>
    </form>
  );
}
