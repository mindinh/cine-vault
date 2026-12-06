import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getStatus(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'cine-vault-api' };
  }
  getVersion(): { version: string; service: string } {
    return { version: '1.0.0', service: 'cine-vault-api' };
  }
}
