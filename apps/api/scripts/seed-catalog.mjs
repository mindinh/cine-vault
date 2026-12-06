import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';

for (const candidate of [
  resolve(process.cwd(), '../../.env.local'),
  resolve(process.cwd(), '../../.env'),
  resolve(process.cwd(), '.env.local'),
  resolve(process.cwd(), '.env'),
]) {
  if (existsSync(candidate)) {
    process.loadEnvFile(candidate);
  }
}

const rawDbUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!rawDbUrl) {
  console.error('DATABASE_URL is not configured.');
  process.exit(1);
}

const connectionString = rawDbUrl.includes('sslmode=require')
  ? rawDbUrl.replace('sslmode=require', 'sslmode=verify-full')
  : rawDbUrl;

function normalizeSearchText(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const pool = new Pool({ connectionString });

try {
  const adminRow = await pool.query(
    `SELECT id FROM neon_auth."user" WHERE role = 'admin' ORDER BY "createdAt" ASC LIMIT 1`,
  );
  const ownerId = adminRow.rows[0]?.id ?? 'seed-admin';

  const existing = await pool.query('SELECT COUNT(*)::int AS cnt FROM movies');
  if (existing.rows[0].cnt > 0) {
    console.log(`Catalog already has ${existing.rows[0].cnt} movies. Skipping demo movies seed.`);
    process.exit(0);
  }

  await pool.query('BEGIN');

  const batchIds = {
    lotA: randomUUID(),
    lotB: randomUUID(),
  };

  await pool.query(
    `INSERT INTO purchase_batches (id, owner_id, title, vendor, purchased_at, total_price, notes, updated_at)
     VALUES
       ($1, $3, 'Boutique 4K Collection - Spring', 'Criterion / Vinegar Archive', NOW() - INTERVAL '14 days', 1850000, 'First curated 4K UHD batch', NOW()),
       ($2, $3, 'Asian Cinema Essentials', 'KimchiDVD / Local Vault', NOW() - INTERVAL '5 days', 1120000, 'Hong Kong & Korean restorations', NOW())`,
    [batchIds.lotA, batchIds.lotB, ownerId],
  );

  const seedMovies = [
    {
      id: randomUUID(),
      title: 'In the Mood for Love',
      originalTitle: 'Fa yeung nin wah',
      vietnameseTitle: 'Tâm trạng khi yêu',
      releaseYear: 2000,
      runtimeMinutes: 98,
      genres: ['Drama', 'Romance'],
      overview:
        'Two neighbors in 1962 Hong Kong suspect their spouses of infidelity and form an intimate, restrained bond.',
      copy: {
        batchId: batchIds.lotB,
        catalogNumber: 'CV-001',
        format: '4K 66G',
        audioSpec: 'LPCM 1.0 · Dolby Vision',
        edition: 'Criterion 4K Restoration',
        price: 420000,
        fileSizeMb: 54200,
      },
    },
    {
      id: randomUUID(),
      title: 'Blade Runner 2049',
      originalTitle: 'Blade Runner 2049',
      vietnameseTitle: 'Tội phạm nhân bản 2049',
      releaseYear: 2017,
      runtimeMinutes: 164,
      genres: ['Sci-Fi', 'Mystery', 'Drama'],
      overview:
        'Young Blade Runner K uncovers a long-buried secret that leads him to seek former Blade Runner Rick Deckard.',
      copy: {
        batchId: batchIds.lotA,
        catalogNumber: 'CV-002',
        format: '4K 100G',
        audioSpec: 'TrueHD 7.1.4 Dolby Atmos',
        edition: 'UHD Dolby Vision Remux',
        price: 550000,
        fileSizeMb: 78400,
      },
    },
    {
      id: randomUUID(),
      title: 'Parasite',
      originalTitle: 'Gisaengchung',
      vietnameseTitle: 'Ký sinh trùng',
      releaseYear: 2019,
      runtimeMinutes: 132,
      genres: ['Thriller', 'Drama', 'Comedy'],
      overview:
        'Greed and class discrimination threaten the newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan.',
      copy: {
        batchId: batchIds.lotB,
        catalogNumber: 'CV-003',
        format: '2D 50G',
        audioSpec: 'DTS-HD MA 5.1',
        edition: 'Collector Blu-ray',
        price: 350000,
        fileSizeMb: 31200,
      },
    },
    {
      id: randomUUID(),
      title: 'Spirited Away',
      originalTitle: 'Sen to Chihiro no Kamikakushi',
      vietnameseTitle: 'Vùng đất linh hồn',
      releaseYear: 2001,
      runtimeMinutes: 125,
      genres: ['Animation', 'Fantasy', 'Adventure'],
      overview:
        'During her family move to the suburbs, a sullen 10-year-old girl wanders into a world ruled by gods, witches, and spirits.',
      copy: {
        batchId: batchIds.lotB,
        catalogNumber: 'CV-004',
        format: '2D 25G',
        audioSpec: 'DTS-HD MA 6.1',
        edition: 'Studio Ghibli Steelbook',
        price: 350000,
        fileSizeMb: 28900,
      },
    },
    {
      id: randomUUID(),
      title: 'Dune: Part Two',
      originalTitle: 'Dune: Part Two',
      vietnameseTitle: 'Hành tinh cát: Phần 2',
      releaseYear: 2024,
      runtimeMinutes: 166,
      genres: ['Sci-Fi', 'Adventure', 'Action'],
      overview:
        'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
      copy: {
        batchId: batchIds.lotA,
        catalogNumber: 'CV-005',
        format: '4K 100G',
        audioSpec: 'TrueHD 7.1.4 Dolby Atmos',
        edition: 'IMAX Remux Atmos',
        price: 650000,
        fileSizeMb: 84100,
      },
    },
    {
      id: randomUUID(),
      title: 'Chungking Express',
      originalTitle: 'Chung Hing sam lam',
      vietnameseTitle: 'Trùng Khánh sâm lâm',
      releaseYear: 1994,
      runtimeMinutes: 102,
      genres: ['Drama', 'Romance', 'Comedy'],
      overview:
        'Two melancholic Hong Kong policemen fall in love: one with a mysterious underworld figure, the other with an ethereal snack bar worker.',
      copy: {
        batchId: batchIds.lotA,
        catalogNumber: 'CV-006',
        format: '2D 50G',
        audioSpec: 'LPCM 2.0',
        edition: 'World of Wong Kar Wai',
        price: 650000,
        fileSizeMb: 26400,
      },
    },
  ];

  for (const m of seedMovies) {
    const normalized = normalizeSearchText(
      [m.title, m.originalTitle, m.vietnameseTitle].filter(Boolean).join(' '),
    );
    await pool.query(
      `INSERT INTO movies (id, owner_id, title, original_title, vietnamese_title, normalized_search_text, release_year, overview, genres, runtime_minutes, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [
        m.id,
        ownerId,
        m.title,
        m.originalTitle,
        m.vietnameseTitle,
        normalized,
        m.releaseYear,
        m.overview,
        m.genres,
        m.runtimeMinutes,
      ],
    );

    await pool.query(
      `INSERT INTO movie_copies (id, owner_id, movie_id, purchase_batch_id, catalog_number, format, audio_spec, edition, price, file_size_mb, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
      [
        randomUUID(),
        ownerId,
        m.id,
        m.copy.batchId,
        m.copy.catalogNumber,
        m.copy.format,
        m.copy.audioSpec,
        m.copy.edition,
        m.copy.price,
        m.copy.fileSizeMb,
      ],
    );
  }

  await pool.query(
    `INSERT INTO watchlist_items (id, owner_id, movie_id, priority, notes, updated_at)
     VALUES
       ($1, $2, $3, 'high', 'Weekend 4K OLED double feature', NOW()),
       ($4, $2, $5, 'medium', 'Rewatch with commentary track', NOW())`,
    [randomUUID(), ownerId, seedMovies[0].id, randomUUID(), seedMovies[4].id],
  );

  const col1 = randomUUID();
  const col2 = randomUUID();
  await pool.query(
    `INSERT INTO collections (id, owner_id, name, description, updated_at)
     VALUES
       ($1, $3, 'Wong Kar-wai Restorations', 'Lush nocturnal Hong Kong cinema curated for group nights.', NOW()),
       ($2, $3, 'Reference 4K Audio & Visuals', 'Demo-worthy UHD discs and remuxes for Dolby Vision + Atmos.', NOW())`,
    [col1, col2, ownerId],
  );

  await pool.query(
    `INSERT INTO collection_items (id, collection_id, movie_id)
     VALUES
       ($1, $2, $3),
       ($4, $2, $5),
       ($6, $7, $8),
       ($9, $7, $10)`,
    [
      randomUUID(),
      col1,
      seedMovies[0].id,
      randomUUID(),
      seedMovies[5].id,
      randomUUID(),
      col2,
      seedMovies[1].id,
      randomUUID(),
      seedMovies[4].id,
    ],
  );

  await pool.query('COMMIT');
  console.log('Seeded 2 purchase batches, 6 movies, 2 watchlist items, and 2 collections.');
} catch (error) {
  await pool.query('ROLLBACK').catch(() => {});
  console.error('Seed failed:', error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
