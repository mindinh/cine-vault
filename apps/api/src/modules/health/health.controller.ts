import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth() {
    return this.healthService.getStatus();
  }

  @Get('version')
  getVersion() {
    return this.healthService.getVersion();
  }

  @Get('db')
  getDatabaseHealth() {
    return this.healthService.getDatabaseStatus();
  }
}
