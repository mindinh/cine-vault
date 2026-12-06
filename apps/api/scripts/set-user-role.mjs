import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Pool } from 'pg';

const [, , rawEmail, rawRole] = process.argv;

if (!rawEmail || (rawRole !== 'admin' && rawRole !== 'user')) {
  console.error('Usage: node scripts/set-user-role.mjs <email> <admin|user>');
  process.exit(1);
}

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

const pool = new Pool({ connectionString });

try {
  const result = await pool.query(
    'UPDATE neon_auth."user" SET role = $1 WHERE lower(email) = lower($2) RETURNING id, email, role',
    [rawRole, rawEmail.trim()],
  );
  if (result.rowCount === 0) {
    console.error(`No user found with email "${rawEmail.trim()}". Sign up at /login first.`);
    process.exitCode = 1;
  } else {
    const user = result.rows[0];
    console.log(`Updated user ${user.email} (${user.id}) -> role=${user.role}`);
  }
} finally {
  await pool.end();
}
