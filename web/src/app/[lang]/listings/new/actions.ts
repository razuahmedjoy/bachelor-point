'use server';

import { redirect } from 'next/navigation';
import { hasLocale } from '@/i18n/config';
import { apiAuthed } from '@/lib/api/server';
import { ApiError, type ListingDetail } from '@/lib/api/types';

export interface ListingFormState {
  errors?: string[];
}

function num(value: FormDataEntryValue | null): number | null {
  const s = String(value ?? '').trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n) : null;
}

function str(value: FormDataEntryValue | null): string | null {
  const s = String(value ?? '').trim();
  return s || null;
}

/** Builds the API payload from the form; the API validates it again (the real check). */
export async function createListingAction(_prev: ListingFormState, formData: FormData): Promise<ListingFormState> {
  const localeRaw = String(formData.get('locale') ?? 'bn');
  const locale = hasLocale(localeRaw) ? localeRaw : 'bn';
  const lng = num(formData.get('lng')) === null ? null : Number(formData.get('lng'));
  const lat = num(formData.get('lat')) === null ? null : Number(formData.get('lat'));
  const areaId = num(formData.get('areaId'));

  const payload = {
    title: str(formData.get('title')) ?? '',
    description: str(formData.get('description')) ?? '',
    type: str(formData.get('type')),
    genderPreference: str(formData.get('genderPreference')) ?? 'any',
    tenantType: str(formData.get('tenantType')) ?? 'any',
    rent: num(formData.get('rent')),
    deposit: num(formData.get('deposit')),
    availableFrom: str(formData.get('availableFrom')),
    bedrooms: num(formData.get('bedrooms')),
    bathrooms: num(formData.get('bathrooms')),
    furnished: formData.get('furnished') === 'on',
    amenities: formData.getAll('amenities').map(String),
    // URLs of photos already uploaded (and checked) by the API, in cover-first order.
    images: formData
      .getAll('images')
      .map(String)
      .filter((s) => s.startsWith('https://') || s.startsWith('http://'))
      .slice(0, 10),
    contactName: str(formData.get('contactName')),
    contactPhone: str(formData.get('contactPhone')),
    address: str(formData.get('address')),
    ...(areaId ? { areaId } : {}),
    ...(lng !== null && lat !== null ? { location: [lng, lat] } : {}),
  };

  let created: ListingDetail;
  try {
    created = await apiAuthed<ListingDetail>('/listings', { method: 'POST', body: payload });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect(`/${locale}/login?next=/${locale}/listings/new`);
      return { errors: error.messages.length ? error.messages : [`Error ${error.status}`] };
    }
    return { errors: ['Network error'] };
  }
  redirect(`/${locale}/dashboard?posted=${created.status}`);
}
