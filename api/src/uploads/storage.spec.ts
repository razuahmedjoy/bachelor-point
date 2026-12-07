import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { CloudinaryStorage, LocalDiskStorage } from './storage.js';
import { thumbnailFor } from './thumbnail.js';

const config = (values: Partial<Env>) =>
  ({ get: (key: keyof Env) => values[key] }) as unknown as ConfigService<Env, true>;

describe('photo URLs', () => {
  const cloudinary = new CloudinaryStorage(
    config({ CLOUDINARY_CLOUD_NAME: 'demo', CLOUDINARY_API_KEY: 'k', CLOUDINARY_API_SECRET: 's', CLOUDINARY_FOLDER: 'bachelor-dhaka' }),
  );
  const local = new LocalDiskStorage(config({ UPLOADS_DIR: 'uploads', PUBLIC_UPLOADS_URL: 'http://localhost:4000/uploads' }));

  it('accepts only photos this app stored', () => {
    expect(cloudinary.owns('https://res.cloudinary.com/demo/image/upload/v1/bachelor-dhaka/listings/2026/12/a.webp')).toBe(true);
    expect(cloudinary.owns('https://res.cloudinary.com/other/image/upload/v1/bachelor-dhaka/listings/a.webp')).toBe(false);
    expect(cloudinary.owns('https://res.cloudinary.com/demo/image/upload/v1/someone-else/a.webp')).toBe(false);
    expect(cloudinary.owns('https://evil.example/pixel.gif')).toBe(false);
    expect(local.owns('http://localhost:4000/uploads/listings/2026/12/a.webp')).toBe(true);
    expect(local.owns('http://localhost:4000/other/a.webp')).toBe(false);
  });

  it('derives card thumbnails', () => {
    expect(thumbnailFor('https://res.cloudinary.com/demo/image/upload/v17/bachelor-dhaka/listings/2026/12/a.webp')).toBe(
      'https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_480,h_360,q_auto,f_auto/v17/bachelor-dhaka/listings/2026/12/a.webp',
    );
    expect(thumbnailFor('http://localhost:4000/uploads/listings/2026/12/abc-1.webp')).toBe(
      'http://localhost:4000/uploads/listings/2026/12/abc-1.thumb.webp',
    );
    expect(thumbnailFor('https://scraped.example/photo.jpg')).toBe('https://scraped.example/photo.jpg');
  });
});
