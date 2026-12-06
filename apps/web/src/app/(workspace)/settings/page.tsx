import { HardDrive } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { LanguageSwitcher } from '@/components/language-switcher';
import { PageHeader } from '@/components/layout/page-header';
import { ThemeControls } from '@/components/theme-controls';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { copies } from '@/features/catalog/preview-data';

export default async function SettingsPage() {
  const t = await getTranslations('settings');

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('languageTitle')}</CardTitle>
            <p className="mt-1 text-sm text-muted">{t('languageDescription')}</p>
          </CardHeader>
          <CardContent>
            <LanguageSwitcher />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('appearanceTitle')}</CardTitle>
            <p className="mt-1 text-sm text-muted">{t('appearanceDescription')}</p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <ThemeControls />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t('storageTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {['NAS · Cinema', 'Drive A', 'Drive B'].map((location) => (
              <div
                key={location}
                className="flex items-center justify-between gap-3 border-b border-border pb-4 last:border-0 last:pb-0"
              >
                <p className="flex items-center gap-2 text-sm">
                  <HardDrive className="size-4 text-brand" />
                  {location}
                </p>
                <Badge>
                  {t('copiesCount', {
                    count: copies.filter((copy) => copy.location === location).length,
                  })}
                </Badge>
              </div>
            ))}
            <Button disabled>{t('addStorage')}</Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold">{t('backupTitle')}</h2>
              <p className="mt-1 text-sm text-muted">{t('backupDescription')}</p>
            </div>
            <Button disabled>{t('exportXlsx')}</Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <h2 className="font-semibold">{t('accountTitle')}</h2>
            <p className="mt-2 text-sm text-muted">{t('accountDescription')}</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
