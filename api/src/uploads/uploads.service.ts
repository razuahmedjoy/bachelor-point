import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import sharp, { type Metadata } from 'sharp';
import { FileStorage } from './storage.js';
import { thumbnailFor } from './thumbnail.js';

export interface UploadedPhoto {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
}

const ACCEPTED_FORMATS = new Set([
  'jpeg',
  'png',
  'webp',
  'avif',
  'heif',
  'gif',
  'tiff',
]);
const MAX_PIXELS = 50_000_000; // decompression-bomb guard

/**
 * Re-encodes every photo: auto-rotated, resized, saved as WebP, and stripped
 * of EXIF metadata (phone photos often carry the GPS position of the owner's
 * home). Re-encoding also means no uploaded file is ever served as-is.
 * sharp works on libuv's thread pool, so this doesn't block the event loop.
 */
@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(private readonly storage: FileStorage) {}

  async listingPhoto(input: Buffer): Promise<UploadedPhoto> {
    let meta: Metadata;
    try {
      meta = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    } catch {
      throw new BadRequestException('Not a readable image');
    }
    if (!meta.format || !ACCEPTED_FORMATS.has(meta.format)) {
      throw new BadRequestException('Use a JPG, PNG or WebP photo');
    }

    const base = sharp(input, {
      limitInputPixels: MAX_PIXELS,
      failOn: 'error',
    }).rotate();
    const full = await base
      .clone()
      .resize({
        width: 1600,
        height: 1600,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true })
      .catch(() => {
        throw new BadRequestException('Could not process this image');
      });

    const now = new Date();
    const folder = `listings/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    // Random, unguessable names; nothing in the URL says who uploaded it.
    const key = `${folder}/${randomUUID()}`;

    let url: string;
    try {
      ({ url } = await this.storage.put(key, full.data, 'image/webp'));
      // Hosts that resize on the fly (Cloudinary) need no stored thumbnail.
      if (!this.storage.transformsOnTheFly) {
        const thumb = await base
          .clone()
          .resize({
            width: 480,
            height: 360,
            fit: 'cover',
            position: 'attention',
          })
          .webp({ quality: 72 })
          .toBuffer();
        await this.storage.put(`${key}.thumb`, thumb, 'image/webp');
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Storing a photo failed', {
        error: (error as Error).message,
      });
      throw new BadGatewayException(
        'Photo storage is unavailable, please try again',
      );
    }
    const thumbUrl = thumbnailFor(url);
    return { url, thumbUrl, width: full.info.width, height: full.info.height };
  }
}
