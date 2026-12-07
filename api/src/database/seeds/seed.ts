/**
 * Development seed: an admin account and some demo listings.
 *   pnpm seed        (after migrations; reads .env)
 * Safe to run twice: the admin is upserted and demo listings are only added
 * when there are none yet.
 */
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../typeorm.options.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@bachelordhaka.local').toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD ?? 'change-me-please';

const dataSource = await new DataSource(buildDataSourceOptions({ DATABASE_URL: url })).initialize();

try {
  await dataSource.runMigrations();

  const hash = await new PasswordHasher().hash(adminPassword);
  const [admin]: Array<{ id: string }> = await dataSource.query(
    `INSERT INTO users (email, password_hash, name, role, preferred_locale)
     VALUES ($1, $2, 'Admin', 'admin', 'en')
     ON CONFLICT (email) DO UPDATE SET role = 'admin'
     RETURNING id`,
    [adminEmail, hash],
  );
  console.log(`Admin: ${adminEmail} (password from ADMIN_PASSWORD)`);

  const [{ n }]: Array<{ n: number }> = await dataSource.query(`SELECT count(*)::int AS n FROM listings`);
  // Demo listings are for development only; production gets just the admin.
  const demo = (process.env.SEED_DEMO_LISTINGS ?? (process.env.NODE_ENV === 'production' ? 'false' : 'true')) === 'true';
  if (demo && n === 0) {
    const areas: Array<{ id: number; slug: string; lng: number; lat: number }> = await dataSource.query(
      `SELECT id, slug, ST_X(center) AS lng, ST_Y(center) AS lat FROM areas`,
    );
    const types = ['seat', 'room', 'flat', 'sublet'] as const;
    const genders = ['male', 'female', 'any'] as const;
    const titles: Record<(typeof types)[number], string[]> = {
      seat: ['Seat available in a clean mess', 'মেসে সিট খালি আছে', 'Student seat near main road'],
      room: ['Single room for bachelor', 'একটি রুম ভাড়া হবে', 'Furnished room with attached bath'],
      flat: ['2 bed flat for bachelors', 'ব্যাচেলর ফ্ল্যাট ভাড়া', '3 room flat, lift & generator'],
      sublet: ['Sublet room for 3 months', 'সাবলেট রুম ভাড়া', 'Sublet available from next month'],
    };
    const rentRange: Record<(typeof types)[number], [number, number]> = {
      seat: [2500, 6000],
      room: [5000, 12000],
      flat: [14000, 35000],
      sublet: [4500, 10000],
    };

    let created = 0;
    for (let i = 0; i < 160; i++) {
      const area = areas[i % areas.length];
      const type = types[(i * 7) % types.length];
      const [min, max] = rentRange[type];
      const rent = Math.round((min + ((i * 37) % 100) / 100 * (max - min)) / 100) * 100;
      const exact = i % 3 !== 0; // a third only know the area: shown as "somewhere in"
      // Spread exact pins up to ~600 m around the area centre.
      const lng = Number(area.lng) + (exact ? (((i * 13) % 21) - 10) * 0.0006 : 0);
      const lat = Number(area.lat) + (exact ? (((i * 17) % 21) - 10) * 0.0006 : 0);
      const daysAgo = (i * 3) % 21; // some older than 7 days, to show the age label
      await dataSource.query(
        `INSERT INTO listings
           (title, description, type, gender_preference, tenant_type, rent, deposit, amenities,
            contact_name, contact_phone, area_id, location, location_precision, status, origin,
            owner_id, posted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
                 ST_SetSRID(ST_MakePoint($12, $13), 4326), $14, 'active', $15, $16,
                 now() - make_interval(days => $17))`,
        [
          titles[type][i % 3],
          'Demo listing. Close to bus stop, 24h water and gas. Family-like environment.\nডেমো বিজ্ঞাপন — শুধুমাত্র পরীক্ষার জন্য।',
          type,
          genders[i % genders.length],
          i % 2 ? 'student' : 'any',
          rent,
          type === 'flat' ? rent * 2 : null,
          ['wifi', 'gas', 'water_24h', ...(i % 2 ? ['lift', 'generator'] : ['meal'])],
          'Demo Owner',
          `017${String(10_000_000 + i).slice(-8)}`,
          area.id,
          lng,
          lat,
          exact ? 'exact' : 'area',
          i % 5 === 0 ? 'scraped' : 'admin',
          i % 5 === 0 ? null : admin.id,
          daysAgo,
        ],
      );
      created++;
    }
    console.log(`Created ${created} demo listings`);
  } else {
    console.log(demo ? `Listings already exist (${n}); demo listings not added` : `Demo listings off (production)`);
  }
} finally {
  await dataSource.destroy();
}
