import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { type AuthenticatedRequest, NeonAuthGuard } from '../../common/guards/neon-auth.guard';

@Controller('auth')
export class AuthController {
  @Get('me')
  @UseGuards(NeonAuthGuard)
  getMe(@Req() req: AuthenticatedRequest) {
    return {
      authenticated: true,
      user: req.user,
    };
  }
}
