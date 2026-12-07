'use client';

import clsx from 'clsx';
import { ImagePlus, Loader2, RotateCw, Star, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sizedImage } from '@/lib/images';

export const MAX_PHOTOS = 10;

export interface PhotoUploaderLabels {
  add: string;
  dropHint: string;
  limits: string;
  cover: string;
  makeCover: string;
  remove: string;
  retry: string;
  failed: string;
}

interface Item {
  key: string;
  preview: string;
  status: 'uploading' | 'done' | 'error';
  progress: number;
  url?: string;
  error?: string;
  file: File;
}

/** Big phone photos are shrunk in the browser first: much faster uploads on mobile data. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000 && /jpe?g|webp/.test(file.type)) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', 0.9));
  } catch {
    return file; // the browser can't decode it (e.g. HEIC on Chrome): let the server try
  }
}

/** Upload with progress (fetch has no upload progress). Resolves to the stored photo URL. */
function upload(blob: Blob, onProgress: (p: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let body: { url?: string; message?: string | string[] } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // keep empty
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.url) resolve(body.url);
      else reject(new Error(Array.isArray(body.message) ? body.message.join(', ') : (body.message ?? `Error ${xhr.status}`)));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    const form = new FormData();
    form.append('file', blob, 'photo.jpg');
    xhr.send(form);
  });
}

/**
 * Photo picker for a listing: drag & drop or tap, up to 10 photos, the first
 * is the cover. Each photo is uploaded as soon as it's chosen; the form gets
 * hidden `images` inputs with the stored URLs, in order.
 */
export function PhotoUploader({
  labels,
  onCountChange,
  onBusyChange,
  inputRef,
}: {
  labels: PhotoUploaderLabels;
  onCountChange?: (count: number) => void;
  onBusyChange?: (busy: boolean) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const ownInput = useRef<HTMLInputElement>(null);
  const fileInput = inputRef ?? ownInput;

  const doneCount = items.filter((i) => i.status === 'done').length;
  const busy = items.some((i) => i.status === 'uploading');
  useEffect(() => onCountChange?.(doneCount), [doneCount, onCountChange]);
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);
  // Free preview memory when photos are removed or the form is left.
  const previews = useRef(new Set<string>());
  useEffect(() => () => previews.current.forEach((p) => URL.revokeObjectURL(p)), []);

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  async function start(item: Item) {
    update(item.key, { status: 'uploading', progress: 0, error: undefined });
    try {
      const url = await upload(await shrink(item.file), (p) => update(item.key, { progress: p }));
      update(item.key, { status: 'done', url, progress: 1 });
    } catch (error) {
      update(item.key, { status: 'error', error: (error as Error).message });
    }
  }

  function add(files: FileList | File[]) {
    const room = MAX_PHOTOS - items.length;
    const chosen = Array.from(files)
      .filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
      .slice(0, room);
    const next = chosen.map<Item>((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { key: crypto.randomUUID(), preview, status: 'uploading', progress: 0, file };
    });
    setItems((list) => [...list, ...next]);
    next.forEach(start);
  }

  function remove(key: string) {
    setItems((list) => {
      const gone = list.find((i) => i.key === key);
      if (gone) {
        URL.revokeObjectURL(gone.preview);
        previews.current.delete(gone.preview);
      }
      return list.filter((i) => i.key !== key);
    });
  }

  function makeCover(key: string) {
    setItems((list) => [...list.filter((i) => i.key === key), ...list.filter((i) => i.key !== key)]);
  }

  return (
    <div className="flex flex-col gap-3">
      {items
        .filter((i) => i.status === 'done' && i.url)
        .map((i) => (
          <input key={i.key} type="hidden" name="images" value={i.url} />
        ))}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={clsx(
          'grid grid-cols-3 gap-2 rounded-lg border-2 border-dashed p-2 transition sm:grid-cols-5',
          dragging ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-surface-muted/40',
        )}
      >
        {items.map((item, index) => (
          <figure key={item.key} className="group relative aspect-square overflow-hidden rounded-md bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview or Cloudinary thumbnail */}
            <img
              src={item.url ? sizedImage(item.url, 'thumb') : item.preview}
              alt=""
              className={clsx('size-full object-cover', item.status !== 'done' && 'opacity-60')}
            />
            {index === 0 && item.status === 'done' && (
              <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-pill bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                <Star className="size-2.5" aria-hidden />
                {labels.cover}
              </span>
            )}
            {item.status === 'uploading' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/25 text-white">
                <Loader2 className="size-5 animate-spin" aria-hidden />
                <div className="h-1 w-3/4 overflow-hidden rounded-pill bg-white/40">
                  <div className="h-full bg-white transition-all" style={{ width: `${Math.round(item.progress * 100)}%` }} />
                </div>
              </div>
            )}
            {item.status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-900/60 p-1 text-center text-[10px] text-white">
                <span className="line-clamp-2">{labels.failed}: {item.error}</span>
                <button type="button" onClick={() => start(item)} className="inline-flex items-center gap-0.5 rounded bg-white/90 px-1.5 py-0.5 font-semibold text-ink">
                  <RotateCw className="size-3" aria-hidden />
                  {labels.retry}
                </button>
              </div>
            )}
            <div className="absolute right-1 top-1 flex gap-1">
              {index > 0 && item.status === 'done' && (
                <button
                  type="button"
                  onClick={() => makeCover(item.key)}
                  title={labels.makeCover}
                  aria-label={labels.makeCover}
                  className="flex size-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                >
                  <Star className="size-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(item.key)}
                title={labels.remove}
                aria-label={labels.remove}
                className="flex size-6 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </figure>
        ))}

        {items.length < MAX_PHOTOS && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className={clsx(
              'flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-line-strong bg-surface text-brand-700 transition hover:border-brand-400 hover:bg-brand-50',
              items.length === 0 && 'col-span-3 aspect-auto py-8 sm:col-span-5',
            )}
          >
            <ImagePlus className={items.length === 0 ? 'size-8' : 'size-6'} aria-hidden />
            <span className="text-sm font-semibold">{labels.add}</span>
            {items.length === 0 && <span className="text-xs text-ink-muted">{labels.dropHint}</span>}
          </button>
        )}
      </div>
      <p className="text-xs text-ink-muted">{labels.limits}</p>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
