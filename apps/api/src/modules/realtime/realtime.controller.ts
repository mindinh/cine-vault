import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RealtimeService } from './realtime.service';

@Controller('realtime')
export class RealtimeController {
  constructor(private readonly realtimeService: RealtimeService) {}

  @Post('movies/seal')
  @HttpCode(HttpStatus.OK)
  @UseGuards(NeonAuthGuard)
  sealMoviesQuery() {
    return this.realtimeService.sealMoviesQuery();
  }
}
