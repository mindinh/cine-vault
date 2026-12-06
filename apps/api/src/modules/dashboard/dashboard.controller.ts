import { Controller, Get, UseGuards } from '@nestjs/common';
import { NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @UseGuards(NeonAuthGuard)
  getSummary() {
    return this.dashboardService.getSummary();
  }
}
