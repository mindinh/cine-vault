import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../generated/prisma/client';

function normalizeNeonPgUrl(rawUrl: string): string {
  // Neon URLs default to sslmode=require; pg treats verify-full identically while silencing warnings.
  return rawUrl.includes('sslmode=require')
    ? rawUrl.replace('sslmode=require', 'sslmode=verify-full')
    : rawUrl;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  readonly isConfigured: boolean;
  private readonly pool?: Pool;

  constructor() {
    const rawUrl = process.env.DATABASE_URL?.trim();
    if (rawUrl) {
      const pool = new Pool({
        connectionString: normalizeNeonPgUrl(rawUrl),
        max: 5,
      });
      super({ adapter: new PrismaPg(pool) });
      this.pool = pool;
      this.isConfigured = true;
    } else {
      super({
        adapter: new PrismaPg({
          connectionString: 'postgresql://unconfigured:unconfigured@127.0.0.1:5432/unconfigured',
        }),
      });
      this.isConfigured = false;
    }
  }

  ensureConfigured(): void {
    if (!this.isConfigured) {
      throw new ServiceUnavailableException('DATABASE_URL is not configured.');
    }
  }

  async checkConnection(): Promise<boolean> {
    this.ensureConfigured();
    await this.$queryRaw`SELECT 1`;
    return true;
  }

  async onModuleDestroy(): Promise<void> {
    if (this.isConfigured) {
      await this.$disconnect();
    }
    if (this.pool) {
      await this.pool.end();
    }
  }
}
