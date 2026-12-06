import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { I18nService } from 'nestjs-i18n';
import { RolesGuard } from './roles.guard';

function createMockContext(user?: { id: string; role: 'user' | 'admin' }): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no @Roles metadata is set', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createMockContext({ id: 'u1', role: 'user' }))).toBe(true);
  });

  it('allows admin when @Roles("admin") is required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;

    const guard = new RolesGuard(reflector);
    expect(guard.canActivate(createMockContext({ id: 'a1', role: 'admin' }))).toBe(true);
  });

  it('throws localized ForbiddenException when regular user accesses @Roles("admin")', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const i18n = {
      t: jest.fn().mockReturnValue('Bạn cần quyền quản trị (Admin) để thực hiện thao tác này.'),
    } as unknown as I18nService;

    const guard = new RolesGuard(reflector, i18n);
    expect(() => guard.canActivate(createMockContext({ id: 'u1', role: 'user' }))).toThrow(
      ForbiddenException,
    );
    expect(i18n.t).toHaveBeenCalledWith('common.forbiddenAdmin', { lang: undefined });
  });
});
