import { Injectable } from '@nestjs/common';

@Injectable()
export class HealthService {
  getStatus(): { status: 'ok'; service: string } {
    return { status: 'ok', service: 'cine-vault-api' };
  }
}
