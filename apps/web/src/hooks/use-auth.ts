'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { ApiError, fetchMe } from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';

export function useAuth() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pushToast = useUiStore((s) => s.pushToast);

  const authQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => fetchMe(locale),
    retry: false,
    staleTime: 60_000,
  });

  const isUnauthorized = authQuery.error instanceof ApiError && authQuery.error.status === 401;
  const user = authQuery.data?.user ?? null;
  const isAuthenticated = Boolean(user) && !isUnauthorized;
  const isAdmin = user?.role === 'admin';

  async function signOut() {
    await authClient.signOut();
    queryClient.removeQueries();
    pushToast({
      tone: 'info',
      title: locale === 'vi' ? 'Đã đăng xuất khỏi CineVault' : 'Signed out of CineVault',
    });
    router.push('/login');
  }

  return {
    user,
    isAuthenticated,
    isAdmin,
    isUnauthorized,
    isLoading: authQuery.isLoading,
    error: authQuery.error,
    refetch: authQuery.refetch,
    signOut,
  };
}
