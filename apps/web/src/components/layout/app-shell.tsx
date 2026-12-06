'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
import { cn } from '@/utils/cn';
import { buttonVariants } from '@/components/ui/button';
const navigation = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Library', href: '/library', icon: BookOpen },
  { label: 'Purchases', href: '/purchases', icon: Receipt },
  { label: 'Import', href: '/imports/new', icon: Upload },
  { label: 'Discover', href: '/discover', icon: Compass },
  { label: 'Settings', href: '/settings', icon: Settings },
];
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-70 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex items-center justify-between gap-3 py-4">
            <Link href="/library" aria-label="CineVault library">
              <CineVaultLogo />
            </Link>
            <div className="flex items-center gap-1">
              <Link
                href="/library"
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                aria-label="Search library"
              >
                <Search />
              </Link>
              <Link
                href="/ui-kit"
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'gap-1.5')}
              >
                <Palette />
                UI Kit
              </Link>
              <Link
                href="/login"
                className={buttonVariants({ variant: 'soft', size: 'icon' })}
                aria-label="Sign-in page"
              >
                <UserRound />
              </Link>
            </div>
          </div>
          <nav aria-label="Main navigation" className="flex gap-5 overflow-x-auto">
            {navigation.map((item) => {
              const active =
                item.label === 'Discover'
                  ? ['/discover', '/watchlist', '/collections'].some((prefix) =>
                      pathname.startsWith(prefix),
                    )
                  : item.label === 'Import'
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
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <div className="border-b border-border bg-warm">
        <p className="mx-auto max-w-7xl px-4 py-2 text-xs leading-5 text-muted sm:px-8">
          UI preview · Sample catalog · Account, import and save actions are not connected yet.
        </p>
      </div>
      <main id="workspace-main" className="mx-auto min-w-0 max-w-7xl px-4 py-7 sm:px-8 sm:py-9">
        {children}
      </main>
      <footer className="mx-auto mt-8 max-w-7xl border-t border-border px-4 py-5 text-xs text-muted sm:px-8">
        CineVault · A place for every film.
      </footer>
    </>
  );
}
