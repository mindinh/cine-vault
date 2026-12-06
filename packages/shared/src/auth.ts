export const USER_ROLES = ['user', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function normalizeUserRole(value: unknown): UserRole {
  return value === 'admin' ? 'admin' : 'user';
}

export interface AuthenticatedUserDto {
  id: string;
  email?: string;
  name?: string;
  role: UserRole;
}

export interface AuthMeResponse {
  authenticated: true;
  user: AuthenticatedUserDto;
}
