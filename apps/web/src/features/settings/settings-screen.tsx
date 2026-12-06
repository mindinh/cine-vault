'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Download, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/language-switcher';
import { PageHeader } from '@/components/layout/page-header';
import { ThemeControls } from '@/components/theme-controls';
import {
  Avatar,
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { useAuth } from '@/hooks/use-auth';
import { downloadCopiesXlsx } from '@/lib/api/client';
import { useUiStore } from '@/stores/ui-store';
import { triggerBlobDownload } from '@/utils/format';

export function SettingsScreen() {
  const t = useTranslations('settings');
  const tLib = useTranslations('library');
  const tLogin = useTranslations('login');
  const locale = useLocale();
  const pushToast = useUiStore((s) => s.pushToast);

  const { user, isAuthenticated, isAdmin, signOut } = useAuth();
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const blob = await downloadCopiesXlsx({}, locale);
      triggerBlobDownload(blob, 'cinevault-copies.xlsx');
      pushToast({
        tone: 'success',
        title: locale === 'vi' ? 'Đã tải file Excel' : 'Downloaded cinevault-copies.xlsx',
      });
    } catch (error) {
      pushToast({
        tone: 'error',
        title: error instanceof Error ? error.message : 'Export failed',
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('description')} />

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('languageTitle')}</CardTitle>
            <CardDescription>{t('languageDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <LanguageSwitcher />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('appearanceTitle')}</CardTitle>
            <CardDescription>{t('appearanceDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <ThemeControls />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('backupTitle')}</CardTitle>
            <CardDescription>{t('backupDescription')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="secondary"
              disabled={!isAuthenticated || exporting}
              onClick={() => void handleExport()}
            >
              <Download className="size-4" />
              {exporting ? t('exporting') : t('exportXlsx')}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('accountTitle')}</CardTitle>
            <CardDescription>{t('accountDescription')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} email={user.email} isAdmin={isAdmin} size="lg" />
                  <div>
                    <p className="text-sm font-semibold">{user.name ?? user.email}</p>
                    <p className="text-xs text-muted">{user.email}</p>
                    <div className="mt-1.5">
                      <Badge variant={isAdmin ? 'blue' : 'cream'}>
                        {isAdmin && <ShieldCheck className="size-3" />}
                        {isAdmin ? tLib('roleAdmin') : tLib('roleUser')}
                      </Badge>
                    </div>
                  </div>
                </div>
                <Button variant="secondary" onClick={() => void signOut()}>
                  <LogOut className="size-4" />
                  {tLogin('signOut')}
                </Button>
              </>
            ) : (
              <Link href="/login" className={buttonVariants({ variant: 'primary' })}>
                <LogIn className="size-4" />
                {tLogin('submit')}
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
