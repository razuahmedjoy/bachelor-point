import { ConsoleLogger, StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import { resolve } from 'node:path';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observe.js';

const isProduction = process.env.NODE_ENV === 'production';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  instrument: ObserveInstrument,
  logger: new ConsoleLogger({
    json: isProduction,
    colors: !isProduction,
    logLevels: isProduction ? ['log', 'warn', 'error', 'fatal'] : ['log', 'warn', 'error', 'fatal', 'debug'],
    redact: ['password', 'authorization', 'refreshToken', 'accessToken'],
  }),
});

app.set('trust proxy', 1);
app.set('query parser', 'simple');
// Photos are loaded by the website from another origin: allow cross-origin embedding of resources.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.enableCors({
  origin: (process.env.CORS_ORIGINS ?? 'http://localhost:3000').split(',').map((o) => o.trim()),
  credentials: true,
});
// Uploaded photos (local storage driver). Names are unique, so they can be cached forever.
app.useStaticAssets(resolve(process.env.UPLOADS_DIR ?? 'uploads'), {
  prefix: '/uploads/',
  maxAge: '365d',
  immutable: true,
  index: false,
  dotfiles: 'deny',
});
app.setGlobalPrefix('v1', { exclude: ['health', 'ready'] });
app.useGlobalPipes(new StandardSchemaValidationPipe());
app.enableShutdownHooks();

if (!isProduction) {
  const config = new DocumentBuilder()
    .setTitle('Bachelor Dhaka API')
    .setDescription('Rooms, seats and flats for bachelors in Dhaka')
    .setVersion('0.1')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
}

const server = app.getHttpServer();
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;

// HOST=127.0.0.1 in production behind nginx, so the port isn't reachable from outside.
await app.listen(process.env.PORT ?? 4000, process.env.HOST ?? '0.0.0.0');
