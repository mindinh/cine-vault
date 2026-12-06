'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@/utils/cn';

export function DiscoverNav() {
  const pathname = usePathname();
  const t = useTranslations('discover');

  return (
    <nav aria-label="Discover pages" className="mb-6">
      <div className="inline-flex items-center rounded-full border border-border/70 bg-warm p-1">
        {[
          { href: '/discover', label: t('overview') },
          { href: '/watchlist', label: t('watchlist') },
          { href: '/collections', label: t('collections') },
        ].map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-all',
                active
                  ? 'bg-surface text-foreground shadow-control'
                  : 'text-muted hover:text-foreground',
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
