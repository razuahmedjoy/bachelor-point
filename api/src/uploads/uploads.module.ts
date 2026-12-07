import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { storageDriver, type Env } from '../config/env.js';
import { CloudinaryStorage, FileStorage, LocalDiskStorage } from './storage.js';
import { UploadsController } from './uploads.controller.js';
import { UploadsService } from './uploads.service.js';

@Module({
  controllers: [UploadsController],
  providers: [
    UploadsService,
    {
      provide: FileStorage,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const driver = storageDriver({
          STORAGE_DRIVER: config.get('STORAGE_DRIVER', { infer: true }),
          CLOUDINARY_CLOUD_NAME: config.get('CLOUDINARY_CLOUD_NAME', { infer: true }),
          CLOUDINARY_API_KEY: config.get('CLOUDINARY_API_KEY', { infer: true }),
          CLOUDINARY_API_SECRET: config.get('CLOUDINARY_API_SECRET', { infer: true }),
        } as Env);
        new Logger('UploadsModule').log(`Photo storage: ${driver}`);
        return driver === 'cloudinary' ? new CloudinaryStorage(config) : new LocalDiskStorage(config);
      },
    },
  ],
  exports: [FileStorage],
})
export class UploadsModule {}
