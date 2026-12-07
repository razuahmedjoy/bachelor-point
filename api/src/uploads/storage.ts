import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type { Env } from '../config/env.js';

export interface StoredFile {
  url: string;
  width?: number;
  height?: number;
}

/**
 * Where uploaded photos live. Implementations: CloudinaryStorage (default
 * when configured) and LocalDiskStorage (development fallback). Picked in
 * uploads.module.ts; nothing else knows which one is used.
 */
export abstract class FileStorage {
  /**
   * True when the host can resize on the fly (Cloudinary): no separate
   * thumbnail is stored, cards ask for a transformed URL instead.
   */
  abstract readonly transformsOnTheFly: boolean;
  /** Stores bytes under a key like "listings/2026/12/<id>" (no extension). */
  abstract put(key: string, body: Buffer, contentType: string): Promise<StoredFile>;
  /** Whether a URL points at a file this app stored (listings accept only those). */
  abstract owns(url: string): boolean;
}

@Injectable()
export class LocalDiskStorage extends FileStorage {
  readonly transformsOnTheFly = false;
  private readonly root: string;
  private readonly baseUrl: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.root = resolve(config.get('UPLOADS_DIR', { infer: true }));
    this.baseUrl = config.get('PUBLIC_UPLOADS_URL', { infer: true }).replace(/\/$/, '');
  }

  async put(key: string, body: Buffer, contentType: string): Promise<StoredFile> {
    const ext = contentType === 'image/webp' ? '.webp' : '';
    const path = resolve(this.root, `${key}${ext}`);
    if (!path.startsWith(this.root + '/')) throw new Error('Invalid storage key');
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, body);
    return { url: `${this.baseUrl}/${key}${ext}` };
  }

  owns(url: string): boolean {
    return url.startsWith(`${this.baseUrl}/`);
  }
}

/**
 * Cloudinary via its signed Upload API (plain HTTPS, no SDK). Photos arrive
 * already re-encoded and stripped of metadata by UploadsService.
 * Docs: https://cloudinary.com/documentation/image_upload_api_reference
 */
@Injectable()
export class CloudinaryStorage extends FileStorage {
  readonly transformsOnTheFly = true;
  private readonly logger = new Logger(CloudinaryStorage.name);
  private readonly cloud: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly folder: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.cloud = config.get('CLOUDINARY_CLOUD_NAME', { infer: true }) ?? '';
    this.apiKey = config.get('CLOUDINARY_API_KEY', { infer: true }) ?? '';
    this.apiSecret = config.get('CLOUDINARY_API_SECRET', { infer: true }) ?? '';
    this.folder = config.get('CLOUDINARY_FOLDER', { infer: true }).replace(/^\/|\/$/g, '');
  }

  async put(key: string, body: Buffer, contentType: string): Promise<StoredFile> {
    // Signed params, sorted by name, joined, + secret, SHA-1 (Cloudinary's scheme).
    const params: Record<string, string> = {
      overwrite: 'false',
      public_id: `${this.folder}/${key}`,
      timestamp: String(Math.floor(Date.now() / 1000)),
    };
    const toSign = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('&');
    const signature = createHash('sha1').update(toSign + this.apiSecret).digest('hex');

    const form = new FormData();
    form.set('file', new Blob([new Uint8Array(body)], { type: contentType }), 'photo');
    for (const [k, v] of Object.entries(params)) form.set(k, v);
    form.set('api_key', this.apiKey);
    form.set('signature', signature);

    // One retry for network errors and 5xx answers (Cloudinary or the connection hiccups).
    let response: Response | undefined;
    let networkError: unknown;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        response = await fetch(`https://api.cloudinary.com/v1_1/${this.cloud}/image/upload`, {
          method: 'POST',
          body: form,
          signal: AbortSignal.timeout(30_000),
        });
        if (response.status < 500) break;
      } catch (error) {
        networkError = error;
        response = undefined;
      }
      this.logger.warn('Cloudinary upload attempt failed', {
        attempt,
        status: response?.status,
        error: networkError instanceof Error ? networkError.message : undefined,
      });
    }
    if (!response) throw new Error(`Cloudinary unreachable: ${(networkError as Error | undefined)?.message ?? 'unknown'}`);
    const result = (await response.json().catch(() => ({}))) as {
      secure_url?: string;
      width?: number;
      height?: number;
      error?: { message?: string };
    };
    if (!response.ok || !result.secure_url) {
      // Logged without the secret; the client gets a generic 502.
      this.logger.error('Cloudinary upload failed', { status: response.status, error: result.error?.message });
      throw new Error(`Cloudinary upload failed (${response.status})`);
    }
    return { url: result.secure_url, width: result.width, height: result.height };
  }

  owns(url: string): boolean {
    return (
      url.startsWith(`https://res.cloudinary.com/${this.cloud}/image/upload/`) &&
      url.includes(`/${this.folder}/`)
    );
  }
}
