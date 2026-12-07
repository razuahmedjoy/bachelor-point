'use client';

import { useActionState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { createSourceAction, importTextAction, type FormResult } from '../actions';

const EXAMPLE_CONFIG = `{
  "listUrl": "https://example.com/to-let?page={page}",
  "pages": 1,
  "itemSelector": ".ad-card",
  "fields": {
    "title": ".ad-title",
    "text": ".ad-description",
    "url": "a",
    "price": ".price",
    "location": ".location",
    "postedAt": "time@datetime",
    "image": "img@src"
  }
}`;

export function ImportTextForm({ labels }: { labels: Record<string, string> }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(importTextAction, {});
  const message =
    state.message === 'created'
      ? labels.imported
      : state.message === 'duplicate'
        ? labels.importDuplicate
        : state.message === 'skipped'
          ? labels.importSkipped
          : state.error;
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <label className="label" htmlFor="import-text">{labels.importText}</label>
        <textarea id="import-text" name="text" rows={6} required minLength={20} maxLength={5000} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="import-url">{labels.importUrl}</label>
        <input id="import-url" name="sourceUrl" type="url" className="field" placeholder="https://www.facebook.com/groups/…" />
      </div>
      {message && (
        <p role="status" className={state.ok ? 'text-sm font-medium text-brand-700' : 'text-sm font-medium text-warning'}>
          {message}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass('primary', 'md', 'self-start')}>
        {labels.importButton}
      </button>
    </form>
  );
}

export function NewSourceForm({ labels, adapters }: { labels: Record<string, string>; adapters: string[] }) {
  const [state, action, pending] = useActionState<FormResult, FormData>(createSourceAction, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="src-name">{labels.sourceName}</label>
          <input id="src-name" name="name" required minLength={2} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="src-adapter">{labels.adapter}</label>
          <Select id="src-adapter" name="adapter" options={adapters.map((a) => ({ value: a, label: a }))} />
        </div>
        <div>
          <label className="label" htmlFor="src-url">{labels.baseUrl}</label>
          <input id="src-url" name="baseUrl" type="url" required className="field" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="src-config">{labels.config}</label>
        <textarea id="src-config" name="config" rows={10} className="field font-mono text-xs" defaultValue={EXAMPLE_CONFIG} />
      </div>
      <div className="flex flex-wrap gap-4 text-sm text-ink-soft">
        <label className="flex items-center gap-2"><input type="checkbox" name="enabled" className="size-4 accent-brand-600" />{labels.enabled}</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="autoPublish" className="size-4 accent-brand-600" />{labels.autoPublish}</label>
      </div>
      {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm font-medium text-brand-700">{labels.saved}</p>}
      <button type="submit" disabled={pending} className={buttonClass('primary', 'md', 'self-start')}>
        {labels.addSource}
      </button>
    </form>
  );
}
