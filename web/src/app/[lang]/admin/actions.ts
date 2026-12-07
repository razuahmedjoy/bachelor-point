'use server';

import { revalidatePath } from 'next/cache';
import { apiAuthed } from '@/lib/api/server';
import { ApiError, type ListingStatus } from '@/lib/api/types';

/** Every admin action is re-checked by the API (AdminPolicy); these only forward the call. */

const refresh = () => revalidatePath('/[lang]/admin', 'layout');

export async function moderateListingAction(id: string, status: ListingStatus): Promise<void> {
  await apiAuthed(`/admin/listings/${id}`, { method: 'PATCH', body: { status } });
  refresh();
}

export async function setListingAreaAction(id: string, formData: FormData): Promise<void> {
  const areaId = Number(formData.get('areaId'));
  if (!areaId) return;
  await apiAuthed(`/admin/listings/${id}`, { method: 'PATCH', body: { areaId } });
  refresh();
}

export async function deleteListingAdminAction(id: string): Promise<void> {
  await apiAuthed(`/admin/listings/${id}`, { method: 'DELETE' });
  refresh();
}

export async function updateUserAction(id: string, changes: { role?: 'user' | 'admin'; status?: 'active' | 'banned' }): Promise<void> {
  await apiAuthed(`/admin/users/${id}`, { method: 'PATCH', body: changes });
  refresh();
}

export interface FormResult {
  ok?: boolean;
  message?: string;
  error?: string;
}

export async function importTextAction(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const text = String(formData.get('text') ?? '').trim();
  const sourceUrl = String(formData.get('sourceUrl') ?? '').trim();
  try {
    const { result } = await apiAuthed<{ result: 'created' | 'duplicate' | 'skipped' }>('/admin/scraper/import-text', {
      method: 'POST',
      body: { text, ...(sourceUrl ? { sourceUrl } : {}) },
    });
    refresh();
    return { ok: result === 'created', message: result };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : 'Network error' };
  }
}

export async function createSourceAction(_prev: FormResult, formData: FormData): Promise<FormResult> {
  let config: unknown;
  try {
    config = JSON.parse(String(formData.get('config') || '{}'));
  } catch {
    return { error: 'Config is not valid JSON' };
  }
  try {
    await apiAuthed('/admin/scraper/sources', {
      method: 'POST',
      body: {
        name: String(formData.get('name') ?? ''),
        adapter: String(formData.get('adapter') ?? 'selector'),
        baseUrl: String(formData.get('baseUrl') ?? ''),
        config,
        enabled: formData.get('enabled') === 'on',
        autoPublish: formData.get('autoPublish') === 'on',
      },
    });
    refresh();
    return { ok: true };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : 'Network error' };
  }
}

export async function toggleSourceAction(id: string, changes: { enabled?: boolean; autoPublish?: boolean }): Promise<void> {
  await apiAuthed(`/admin/scraper/sources/${id}`, { method: 'PATCH', body: changes });
  refresh();
}

export async function runSourceAction(id: string): Promise<void> {
  await apiAuthed(`/admin/scraper/sources/${id}/run`, { method: 'POST' });
  refresh();
}

export async function deleteSourceAction(id: string): Promise<void> {
  await apiAuthed(`/admin/scraper/sources/${id}`, { method: 'DELETE' });
  refresh();
}
