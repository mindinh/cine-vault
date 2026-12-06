'use client';

import { SUPPORTED_LOCALES, type Locale } from '@cine-vault/shared';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { setLocaleAction } from '@/i18n/actions';
import { cn } from '@/utils/cn';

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
    <div
      role="group"
      aria-label={t('languageLabel')}
      className={cn(
        'inline-flex items-center rounded-control border border-border bg-canvas p-0.5 text-xs',
        className,
      )}
    >
      {SUPPORTED_LOCALES.map((item) => {
        const active = item === locale;
        return (
          <button
            key={item}
            type="button"
            disabled={isPending}
            aria-pressed={active}
            onClick={() => handleChange(item)}
            className={cn(
              'rounded-[calc(var(--cv-radius-control)-2px)] px-2 py-1 font-medium uppercase transition-colors',
              active ? 'bg-primary text-primary-foreground' : 'text-muted hover:text-foreground',
            )}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
