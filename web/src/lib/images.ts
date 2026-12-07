const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/;

/** Ready-made Cloudinary transformations: the right size and best format (AVIF/WebP) per browser. */
export const IMAGE_SIZES = {
  hero: 'c_limit,w_1400,q_auto,f_auto',
  thumb: 'c_fill,g_auto,w_200,h_150,q_auto,f_auto',
} as const;

/**
 * Resized URL for an original Cloudinary image; other URLs (e.g. scraped sites) are returned
 * unchanged. Don't pass an already-transformed URL (like a card thumbnail): transforms chain.
 */
export function sizedImage(url: string, size: keyof typeof IMAGE_SIZES): string {
  const m = CLOUDINARY_UPLOAD.exec(url);
  return m ? `${m[1]}${IMAGE_SIZES[size]}/${m[2]}` : url;
}
