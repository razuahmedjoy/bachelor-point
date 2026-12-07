const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/**
 * The card-sized version of a listing photo:
 * - Cloudinary: a transformation URL (480×360, smart crop, best format per browser).
 * - Local disk: the "<id>.thumb.webp" file stored next to "<id>.webp".
 * Anything else (scraped images on other sites) is returned as is.
 */
export function thumbnailFor(url: string): string {
  const cloudinary = CLOUDINARY_UPLOAD.exec(url);
  if (cloudinary) return `${cloudinary[1]}c_fill,g_auto,w_480,h_360,q_auto,f_auto/${cloudinary[2]}`;
  if (/\/uploads\/listings\/.+\/[\w-]+\.webp$/.test(url)) return url.replace(/\.webp$/, '.thumb.webp');
  return url;
}
