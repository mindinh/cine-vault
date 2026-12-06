import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Card, CardContent, buttonVariants } from '@/components/ui';
import { LoginForm } from '@/features/auth/login-form';

export default async function LoginPage() {
  const t = await getTranslations('login');

  return (
    <div className="min-h-screen bg-linear-to-br from-canvas via-canvas to-accent-soft/40">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-7 flex items-center justify-between">
          <CineVaultLogo />
          <LanguageSwitcher />
        </div>
        <Card className="shadow-popover">
          <CardContent className="space-y-5 p-6 sm:p-7">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">{t('title')}</h1>
              <p className="mt-2 text-sm leading-6 text-muted">{t('subtitle')}</p>
            </div>
            <LoginForm />
            <div className="border-t border-border pt-4">
              <Link
                href="/library"
                className={buttonVariants({ variant: 'soft', className: 'w-full' })}
              >
                {t('explorePreview')}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
