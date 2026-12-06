import { Injectable, Optional, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class HealthService {
  constructor(@Optional() private readonly prisma?: PrismaService) {}

  getStatus(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'cine-vault-api' };
  }

  getVersion(): { version: string; service: string } {
    return { version: '1.0.0', service: 'cine-vault-api' };
  }

  async getDatabaseStatus(): Promise<{ status: 'ok'; database: 'connected' }> {
    if (!this.prisma) {
      throw new ServiceUnavailableException('PrismaService is not available.');
    }
    await this.prisma.checkConnection();
    return { status: 'ok', database: 'connected' };
  }
}
