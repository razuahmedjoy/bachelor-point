'use client';

import { Camera, Check, MapPin, X } from 'lucide-react';
import { useActionState, useRef, useState } from 'react';
import { PhotoUploader, type PhotoUploaderLabels } from '@/components/listings/photo-uploader';
import { AreaCombobox } from '@/components/search/area-combobox';
import { LocationPickerLazy } from '@/components/map/lazy';
import { buttonClass } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import type { Locale } from '@/i18n/config';
import { AMENITIES, GENDERS, LISTING_TYPES, TENANTS, type AreaSummary, type LngLat, type ListingType } from '@/lib/api/types';
import { createListingAction, type ListingFormState } from './actions';

export interface ListingFormLabels {
  form: Record<string, string>;
  types: Record<ListingType, string>;
  genders: Record<string, string>;
  tenants: Record<string, string>;
  amenities: Record<string, string>;
  area: { placeholder: string; noMatch: string; clear: string };
  photos: PhotoUploaderLabels & { title: string; why: string; noneTitle: string; noneText: string; addNow: string; postAnyway: string };
}

export function ListingForm({
  locale,
  areas,
  labels,
  defaults,
}: {
  locale: Locale;
  areas: AreaSummary[];
  labels: ListingFormLabels;
  defaults: { contactName: string; contactPhone: string };
}) {
  const f = labels.form;
  const [state, action, pending] = useActionState<ListingFormState, FormData>(createListingAction, {});
  const [type, setType] = useState<ListingType>('seat');
  const [areaId, setAreaId] = useState<number | null>(null);
  const [pin, setPin] = useState<LngLat | null>(null);
  const [photoCount, setPhotoCount] = useState(0);
  const [uploading, setUploading] = useState(false);
  // Nudge for at least one photo: asked once, the owner can still post without.
  const [askPhotos, setAskPhotos] = useState(false);
  // A ref, not state: the click that confirms is the same event as the submit.
  const noPhotosOk = useRef(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const photosSection = useRef<HTMLFieldSetElement>(null);
  const p = labels.photos;
  const area = areas.find((a) => a.id === areaId) ?? null;

  return (
    <form
      action={action}
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        if (photoCount === 0 && !noPhotosOk.current) {
          e.preventDefault();
          setAskPhotos(true);
          photosSection.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="type" value={type} />
      {pin && <input type="hidden" name="lng" value={pin[0]} />}
      {pin && <input type="hidden" name="lat" value={pin[1]} />}

      <fieldset ref={photosSection} className="card flex flex-col gap-3 p-5">
        <legend className="sr-only">{p.title}</legend>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-100 text-brand-700">
            <Camera className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">{p.title}</h2>
            <p className="text-sm text-ink-muted">{p.why}</p>
          </div>
        </div>
        <PhotoUploader
          labels={p}
          inputRef={photoInput}
          onCountChange={(n) => {
            setPhotoCount(n);
            if (n > 0) setAskPhotos(false);
          }}
          onBusyChange={setUploading}
        />
        {askPhotos && photoCount === 0 && (
          <div role="alert" className="flex flex-col gap-3 rounded-lg border border-age-stale-bg bg-age-stale-bg/60 p-4 sm:flex-row sm:items-center">
            <div className="flex-1 text-sm">
              <p className="font-semibold text-ink">{p.noneTitle}</p>
              <p className="text-ink-soft">{p.noneText}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => photoInput.current?.click()} className={buttonClass('primary', 'sm')}>
                {p.addNow}
              </button>
              <button
                type="submit"
                onClick={() => {
                  noPhotosOk.current = true;
                }}
                className={buttonClass('secondary', 'sm')}
              >
                {p.postAnyway}
              </button>
            </div>
          </div>
        )}
      </fieldset>

      <fieldset className="card flex flex-col gap-4 p-5">
        <legend className="sr-only">{f.basics}</legend>
        <div>
          <span className="label">{f.typeLabel}</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LISTING_TYPES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setType(value)}
                aria-pressed={type === value}
                className={
                  type === value
                    ? 'h-11 rounded-md border-2 border-brand-500 bg-brand-50 font-semibold text-brand-800'
                    : 'h-11 rounded-md border border-line-strong bg-surface font-medium text-ink-soft hover:border-brand-300'
                }
              >
                {labels.types[value]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="title">{f.titleLabel}</label>
          <input id="title" name="title" className="field" required minLength={5} maxLength={200} placeholder={f.titlePlaceholder} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="rent">{f.rentLabel}</label>
            <input id="rent" name="rent" type="number" inputMode="numeric" min={500} max={500000} step={100} required className="field" />
          </div>
          <div>
            <label className="label" htmlFor="deposit">{f.depositLabel}</label>
            <input id="deposit" name="deposit" type="number" inputMode="numeric" min={0} step={100} className="field" />
          </div>
          <div>
            <label className="label" htmlFor="genderPreference">{f.genderLabel}</label>
            <Select id="genderPreference" name="genderPreference" defaultValue="any" options={GENDERS.map((g) => ({ value: g, label: labels.genders[g] }))} />
          </div>
          <div>
            <label className="label" htmlFor="tenantType">{f.tenantLabel}</label>
            <Select id="tenantType" name="tenantType" defaultValue="any" options={TENANTS.map((g) => ({ value: g, label: labels.tenants[g] }))} />
          </div>
          <div>
            <label className="label" htmlFor="availableFrom">{f.availableFromLabel}</label>
            <input id="availableFrom" name="availableFrom" type="date" className="field" />
          </div>
          {(type === 'flat' || type === 'sublet') && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="bedrooms">{f.bedroomsLabel}</label>
                <input id="bedrooms" name="bedrooms" type="number" min={0} max={20} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="bathrooms">{f.bathroomsLabel}</label>
                <input id="bathrooms" name="bathrooms" type="number" min={0} max={20} className="field" />
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="description">{f.descriptionLabel}</label>
          <textarea id="description" name="description" rows={5} maxLength={5000} className="field" placeholder={f.descriptionPlaceholder} />
        </div>

        <div>
          <span className="label">{f.amenitiesLabel}</span>
          <div className="flex flex-wrap gap-2">
            {AMENITIES.map((a) => (
              <label key={a} className="cursor-pointer">
                <input type="checkbox" name="amenities" value={a} className="peer sr-only" />
                <span className="inline-flex items-center gap-1 rounded-pill border border-line-strong bg-surface px-3 py-1.5 text-sm text-ink-soft peer-checked:border-brand-500 peer-checked:bg-brand-50 peer-checked:text-brand-800 peer-focus-visible:shadow-(--shadow-focus)">
                  {labels.amenities[a]}
                </span>
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" name="furnished" className="size-4 accent-brand-600" />
            {f.furnishedLabel}
          </label>
        </div>
      </fieldset>

      <fieldset className="card flex flex-col gap-4 p-5">
        <legend className="mb-2 font-display text-lg font-bold">{f.locationTitle}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="areaId">{f.areaLabel}</label>
            <AreaCombobox
              id="areaId"
              areas={areas}
              value={area}
              onChange={(a) => setAreaId(a?.id ?? null)}
              locale={locale}
              labels={labels.area}
              name="areaId"
              valueKind="id"
              required={!pin}
              showCounts={false}
            />
          </div>
          <div>
            <label className="label" htmlFor="address">{f.addressLabel}</label>
            <input id="address" name="address" className="field" maxLength={500} />
          </div>
        </div>
        <p className="text-sm text-ink-muted">{f.pinHint}</p>
        <LocationPickerLazy value={pin} onChange={setPin} areaCenter={area?.center ?? null} areaId={areaId} />
        {pin && (
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-medium text-brand-700">
              <MapPin className="size-4" aria-hidden />
              {f.pinSet}
            </span>
            <button type="button" onClick={() => setPin(null)} className="inline-flex items-center gap-1 text-ink-muted hover:text-danger">
              <X className="size-3.5" aria-hidden />
              {f.clearPin}
            </button>
          </div>
        )}
      </fieldset>

      <fieldset className="card flex flex-col gap-4 p-5">
        <legend className="mb-2 font-display text-lg font-bold">{f.contactTitle}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="contactName">{f.contactNameLabel}</label>
            <input id="contactName" name="contactName" className="field" defaultValue={defaults.contactName} maxLength={100} />
          </div>
          <div>
            <label className="label" htmlFor="contactPhone">{f.contactPhoneLabel}</label>
            <input
              id="contactPhone"
              name="contactPhone"
              type="tel"
              className="field"
              defaultValue={defaults.contactPhone}
              placeholder="01XXXXXXXXX"
              pattern="(\+?88)?01[3-9][0-9]{8}"
            />
          </div>
        </div>
      </fieldset>

      {state.errors && (
        <ul role="alert" className="rounded-md bg-red-50 px-4 py-3 text-sm text-danger">
          {state.errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <button type="submit" disabled={pending || uploading} className={buttonClass('primary', 'lg', 'self-start')}>
        <Check className="size-4" aria-hidden />
        {pending ? f.submitting : f.submit}
      </button>
    </form>
  );
}
