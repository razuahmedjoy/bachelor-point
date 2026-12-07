'use server';

import { revalidatePath } from 'next/cache';
import { apiAuthed } from '@/lib/api/server';

export async function setListingStatusAction(id: string, status: 'rented' | 'active'): Promise<void> {
  await apiAuthed(`/listings/${encodeURIComponent(id)}`, { method: 'PATCH', body: { status } });
  revalidatePath('/[lang]/dashboard', 'page');
}

export async function deleteListingAction(id: string): Promise<void> {
  await apiAuthed(`/listings/${encodeURIComponent(id)}`, { method: 'DELETE' });
  revalidatePath('/[lang]/dashboard', 'page');
}
