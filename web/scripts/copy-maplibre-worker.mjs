/**
 * MapLibre v6 builds its worker URL at runtime (new URL(`./${name}`, import.meta.url)),
 * which bundlers can't follow, so the worker file is never emitted. We serve it
 * from public/ instead and point MapLibre at it (see src/components/map/base.ts).
 * Runs before `dev` and `build`; the copy is git-ignored.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('maplibre-gl/package.json'));
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));

const outDir = join(import.meta.dirname, '..', 'public', 'vendor');
mkdirSync(outDir, { recursive: true });
copyFileSync(join(pkgDir, 'dist', 'maplibre-gl-worker.mjs'), join(outDir, 'maplibre-gl-worker.mjs'));
console.log(`maplibre-gl ${version}: worker copied to public/vendor/`);
