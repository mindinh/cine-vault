import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Button, Card, CardContent, Input, buttonVariants } from '@/components/ui';

export default async function LoginPage() {
  const t = await getTranslations('login');

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-7 flex items-center justify-between">
        <CineVaultLogo />
        <LanguageSwitcher />
      </div>
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h1 className="text-xl font-semibold">{t('title')}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{t('subtitle')}</p>
          </div>
          <Input
            label={t('emailLabel')}
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            disabled
          />
          <Input
            label={t('passwordLabel')}
            type="password"
            autoComplete="current-password"
            disabled
          />
          <Button className="w-full" variant="primary" disabled>
            {t('submit')}
          </Button>
          <p className="text-xs leading-5 text-muted">{t('previewNote')}</p>
          <Link href="/library" className={buttonVariants({ variant: 'soft' })}>
            {t('explorePreview')}
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
