import {
  BadRequestException,
  Controller,
  HttpCode,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ListingPolicy } from '../listings/listing.policy.js';
import { UploadsService, type UploadedPhoto } from './uploads.service.js';

const MAX_BYTES = 10 * 1024 * 1024;

/** The part of multer's file object used here (kept in memory, never written as-is). */
interface InMemoryFile {
  buffer: Buffer;
  mimetype: string;
}

@ApiTags('uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  /** One listing photo per request (multipart field "file"). Anyone who may post a listing may upload. */
  @Post('listing-photo')
  @HttpCode(201)
  @Can(ListingPolicy, 'create')
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_BYTES, files: 1 },
      fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
    }),
  )
  async listingPhoto(
    @UploadedFile() file: InMemoryFile | undefined,
  ): Promise<UploadedPhoto> {
    if (!file) throw new BadRequestException('Attach an image (max 10 MB) in the "file" field');
    return this.uploads.listingPhoto(file.buffer);
  }
}
