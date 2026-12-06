import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

loadEnv({ path: resolve(__dirname, '../../.env.local') });
loadEnv({ path: resolve(__dirname, '../../.env') });
loadEnv({ path: resolve(__dirname, '.env.local') });
loadEnv({ path: resolve(__dirname, '.env') });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Use direct (unpooled) connection for migrations per Neon Postgres best practices.
    url:
      process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_DATABASE_URL || env('DATABASE_URL'),
  },
});
