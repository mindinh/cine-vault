import { normalizeUserRole, type AuthenticatedUserDto } from '@cine-vault/shared';
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { PrismaService } from '../../database/prisma.service';
import { dynamicImport } from '../utils/esm-import';

export type AuthenticatedUser = AuthenticatedUserDto;

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

interface NeonAuthUserRow {
  role: string | null;
  banned: boolean | null;
  name: string | null;
  email: string | null;
}

type JoseModule = typeof import('jose');

@Injectable()
export class NeonAuthGuard implements CanActivate {
  private josePromise?: Promise<JoseModule>;
  private jwks?: ReturnType<JoseModule['createRemoteJWKSet']>;
  private jwksUrl?: string;

  constructor(
    @Optional() private readonly prisma?: PrismaService,
    @Optional() private readonly i18n?: I18nService,
  ) {}

  private getJose(): Promise<JoseModule> {
    if (!this.josePromise) {
      this.josePromise = dynamicImport<JoseModule>('jose');
    }
    return this.josePromise;
  }

  private async getJwks(url: string) {
    const jose = await this.getJose();
    if (!this.jwks || this.jwksUrl !== url) {
      this.jwks = jose.createRemoteJWKSet(new URL(url));
      this.jwksUrl = url;
    }
    return { jose, jwks: this.jwks };
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Missing Bearer token.');
    }

    const jwksUrl = process.env.NEON_AUTH_JWKS_URL?.trim();
    const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
    if (!jwksUrl || !baseUrl) {
      throw new ServiceUnavailableException('Neon Auth JWKS configuration is missing.');
    }

    try {
      const { jose, jwks } = await this.getJwks(jwksUrl);
      const issuers = Array.from(new Set([baseUrl.replace(/\/+$/, ''), new URL(baseUrl).origin]));
      const { payload } = await jose.jwtVerify(token, jwks, { issuer: issuers });

      if (typeof payload.sub !== 'string' || !payload.sub) {
        throw new UnauthorizedException('Token missing subject.');
      }

      let dbUser: NeonAuthUserRow | undefined;
      if (this.prisma?.isConfigured) {
        const rows = await this.prisma.$queryRaw<NeonAuthUserRow[]>`
          SELECT role, banned, name, email
          FROM neon_auth."user"
          WHERE id = ${payload.sub}::uuid
          LIMIT 1
        `;
        dbUser = rows[0];
      }

      if (dbUser?.banned === true) {
        const lang = I18nContext.current()?.lang;
        const message =
          this.i18n?.t('common.accountBanned', { lang }) ?? 'Your account has been suspended.';
        throw new ForbiddenException(message);
      }

      const email =
        dbUser?.email ?? (typeof payload.email === 'string' ? payload.email : undefined);
      const name = dbUser?.name ?? (typeof payload.name === 'string' ? payload.name : undefined);

      request.user = {
        id: payload.sub,
        role: normalizeUserRole(dbUser?.role ?? payload.role),
        ...(email ? { email } : {}),
        ...(name ? { name } : {}),
      };
      return true;
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired Neon Auth token.');
    }
  }
}
