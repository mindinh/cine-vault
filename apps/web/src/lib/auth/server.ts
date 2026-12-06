import { createNeonAuth } from '@neon/auth/next/server';

const baseUrl = process.env.NEON_AUTH_BASE_URL ?? 'https://unconfigured.neon.tech/neondb/auth';
const secret =
  process.env.NEON_AUTH_COOKIE_SECRET ?? 'unconfigured-build-only-placeholder-secret-32chars';

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret,
    sessionDataTtl: 300,
  },
});
