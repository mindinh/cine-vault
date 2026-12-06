import type { UserRole } from '@cine-vault/shared';
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { ROLES_KEY } from '../decorators/roles.decorator';
import type { AuthenticatedUser } from './neon-auth.guard';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly i18n?: I18nService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthenticatedUser }>();
    if (request.user && requiredRoles.includes(request.user.role)) {
      return true;
    }

    const lang = I18nContext.current()?.lang;
    const message =
      this.i18n?.t('common.forbiddenAdmin', { lang }) ??
      'Admin permission is required for this action.';
    throw new ForbiddenException(message);
  }
}
