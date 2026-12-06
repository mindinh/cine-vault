'use client';

import { SUPPORTED_LOCALES, type Locale } from '@cine-vault/shared';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { setLocaleAction } from '@/i18n/actions';

export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale() as Locale;
  const t = useTranslations('common');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(nextLocale: Locale) {
    if (nextLocale === locale) return;
    startTransition(async () => {
      await setLocaleAction(nextLocale);
      router.refresh();
    });
  }

  return (
    <SegmentedControl
      aria-label={t('languageLabel')}
      size="sm"
      value={locale}
      onValueChange={handleChange}
      className={className}
      options={SUPPORTED_LOCALES.map((item) => ({
        value: item,
        label: item.toUpperCase(),
        disabled: isPending,
      }))}
    />
  );
}
