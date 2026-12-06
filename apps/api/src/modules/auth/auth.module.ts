import { Global, Module } from '@nestjs/common';
import { NeonAuthGuard } from '../../common/guards/neon-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuthController } from './auth.controller';

@Global()
@Module({
  controllers: [AuthController],
  providers: [NeonAuthGuard, RolesGuard],
  exports: [NeonAuthGuard, RolesGuard],
})
export class AuthModule {}
