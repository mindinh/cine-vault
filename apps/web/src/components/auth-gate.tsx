'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { LockKeyhole, LogIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/hooks/use-auth';
import { buttonVariants, Card, CardContent } from '@/components/ui';

export function AuthGate({
  children,
  title,
  description,
  loadingText,
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  loadingText?: string;
}) {
  const tLib = useTranslations('library');
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-14 text-sm text-muted">
          {loadingText ?? tLib('loading')}
        </CardContent>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="overflow-hidden border-dashed">
        <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent-foreground">
            <LockKeyhole className="size-5" />
          </div>
          <h2 className="text-lg font-semibold tracking-tight">
            {title ?? tLib('signInRequiredTitle')}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
            {description ?? tLib('signInRequiredDescription')}
          </p>
          <Link href="/login" className={buttonVariants({ variant: 'primary', className: 'mt-5' })}>
            <LogIn className="size-4" />
            {tLib('signInButton')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}
