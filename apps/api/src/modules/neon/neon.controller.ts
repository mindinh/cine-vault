import { Controller, Get } from '@nestjs/common';
import { NeonService } from './neon.service';

@Controller('neon')
export class NeonController {
  constructor(private readonly neonService: NeonService) {}

  @Get('function-ping')
  pingHelloFunction() {
    return this.neonService.pingHelloFunction();
  }
}
