'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import {
  BookOpen,
  LayoutDashboard,
  Receipt,
  Upload,
  Compass,
  Settings,
  Palette,
  UserRound,
  Search,
} from 'lucide-react';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { cn } from '@/utils/cn';
import { buttonVariants } from '@/components/ui/button';

const navigation = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'library', href: '/library', icon: BookOpen },
  { key: 'purchases', href: '/purchases', icon: Receipt },
  { key: 'import', href: '/imports/new', icon: Upload },
  { key: 'discover', href: '/discover', icon: Compass },
  { key: 'settings', href: '/settings', icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');

  return (
    <>
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-70 focus:bg-surface focus:p-3"
      >
        {tCommon('skipToContent')}
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex items-center justify-between gap-3 py-4">
            <Link href="/library" aria-label="CineVault library">
              <CineVaultLogo />
            </Link>
            <div className="flex items-center gap-1.5">
              <LanguageSwitcher />
              <Link
                href="/library"
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                aria-label={tCommon('searchLibrary')}
              >
                <Search />
              </Link>
              <Link
                href="/ui-kit"
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'gap-1.5')}
              >
                <Palette />
                {tCommon('uiKit')}
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: 'soft', size: 'icon' })}
                aria-label={tCommon('signInPage')}
              >
                <UserRound />
              </Link>
            </div>
          </div>
          <nav aria-label={tNav('mainLabel')} className="flex gap-5 overflow-x-auto">
            {navigation.map((item) => {
              const active =
                item.key === 'discover'
                  ? ['/discover', '/watchlist', '/collections'].some((prefix) =>
                      pathname.startsWith(prefix),
                    )
                  : item.key === 'import'
                    ? pathname.startsWith('/imports')
                    : pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm transition-colors',
                    active
                      ? 'border-accent font-semibold text-foreground'
                      : 'border-transparent text-muted hover:text-foreground',
                  )}
                >
                  <item.icon className="size-4" />
                  {tNav(item.key)}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <div className="border-b border-border bg-warm">
        <p className="mx-auto max-w-7xl px-4 py-2 text-xs leading-5 text-muted sm:px-8">
          {tCommon('previewBanner')}
        </p>
      </div>
      <main id="workspace-main" className="mx-auto min-w-0 max-w-7xl px-4 py-7 sm:px-8 sm:py-9">
        {children}
      </main>
      <footer className="mx-auto mt-8 max-w-7xl border-t border-border px-4 py-5 text-xs text-muted sm:px-8">
        {tCommon('footerTagline')}
      </footer>
    </>
  );
}
