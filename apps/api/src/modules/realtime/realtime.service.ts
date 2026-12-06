import { Injectable, ServiceUnavailableException, type OnModuleDestroy } from '@nestjs/common';
import type { RealtimeDirectServer } from '@neon/realtime/server';
import { dynamicImport } from '../../common/utils/esm-import';

type RealtimeServerModule = typeof import('@neon/realtime/server');

function extractDbName(databaseUrl: string): string {
  const pathname = new URL(databaseUrl).pathname.replace(/^\/+/, '');
  return pathname || 'neondb';
}

@Injectable()
export class RealtimeService implements OnModuleDestroy {
  private modulePromise?: Promise<RealtimeServerModule>;
  private server?: RealtimeDirectServer<unknown>;

  private getModule(): Promise<RealtimeServerModule> {
    if (!this.modulePromise) {
      this.modulePromise = dynamicImport<RealtimeServerModule>('@neon/realtime/server');
    }
    return this.modulePromise;
  }

  private async getServer() {
    const url = process.env.NEON_REALTIME_URL?.trim();
    const secret = process.env.NEON_REALTIME_SECRET?.trim();
    const databaseUrl = process.env.DATABASE_URL?.trim();

    if (!url || !secret || !databaseUrl) {
      throw new ServiceUnavailableException('Neon Realtime configuration is missing.');
    }

    const mod = await this.getModule();
    if (!this.server) {
      this.server = mod.createRealtime({
        url,
        secret,
        db: extractDbName(databaseUrl),
      });
    }

    return { mod, server: this.server };
  }

  async sealMoviesQuery() {
    const { mod, server } = await this.getServer();
    const query = mod.rawSql(
      'SELECT id, owner_id, title, release_year, created_at FROM movies ORDER BY created_at DESC LIMIT 50',
      [],
    );

    return server.seal({ query });
  }

  onModuleDestroy(): void {
    this.server?.close();
  }
}
