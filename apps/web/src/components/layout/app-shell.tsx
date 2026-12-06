'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type ReactNode } from 'react';
import {
  BookOpen,
  Bookmark,
  Compass,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Receipt,
  Settings,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useUiStore } from '@/stores/ui-store';
import { cn } from '@/utils/cn';

type NavItemDef = {
  key:
    | 'dashboard'
    | 'library'
    | 'purchases'
    | 'import'
    | 'discover'
    | 'watchlist'
    | 'collections'
    | 'settings';
  href: string;
  icon: typeof LayoutDashboard;
  match: readonly string[];
  adminOrGuestOnly?: boolean;
};

const NAV_GROUPS: ReadonlyArray<{
  groupKey: 'groupOverview' | 'groupCurate' | 'groupSystem';
  items: readonly NavItemDef[];
}> = [
  {
    groupKey: 'groupOverview',
    items: [
      { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard, match: ['/dashboard'] },
      { key: 'library', href: '/library', icon: BookOpen, match: ['/library'] },
      {
        key: 'purchases',
        href: '/purchases',
        icon: Receipt,
        match: ['/purchases'],
        adminOrGuestOnly: true,
      },
    ],
  },
  {
    groupKey: 'groupCurate',
    items: [
      {
        key: 'import',
        href: '/imports/new',
        icon: Upload,
        match: ['/imports'],
        adminOrGuestOnly: true,
      },
      { key: 'discover', href: '/discover', icon: Compass, match: ['/discover'] },
      { key: 'watchlist', href: '/watchlist', icon: Bookmark, match: ['/watchlist'] },
      { key: 'collections', href: '/collections', icon: FolderKanban, match: ['/collections'] },
    ],
  },
  {
    groupKey: 'groupSystem',
    items: [{ key: 'settings', href: '/settings', icon: Settings, match: ['/settings'] }],
  },
];

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const tNav = useTranslations('nav');
  const tLib = useTranslations('library');
  const tLogin = useTranslations('login');
  const { user, isAuthenticated, isAdmin, signOut } = useAuth();

  const showAllNav = !isAuthenticated || isAdmin;

  return (
    <div className="flex h-full flex-col justify-between gap-4 p-3.5">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <Link href="/dashboard" aria-label="CineVault home" onClick={onNavigate}>
            <CineVaultLogo />
          </Link>
        </div>

        <nav aria-label={tNav('mainLabel')} className="space-y-4">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) =>
              showAllNav ? true : !item.adminOrGuestOnly,
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.groupKey}>
                <p className="mb-1 px-2.5 text-[10px] font-semibold tracking-wider text-muted uppercase">
                  {tNav(group.groupKey)}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const active = item.match.some(
                      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
                    );
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-2.5 rounded-control px-2.5 py-2 text-[13px] font-medium transition-colors',
                          active
                            ? 'bg-accent-soft font-semibold text-accent-foreground'
                            : 'text-muted hover:bg-warm/65 hover:text-foreground',
                        )}
                      >
                        <item.icon
                          className={cn(
                            'size-4 shrink-0',
                            active ? 'text-accent-foreground' : 'text-muted',
                          )}
                        />
                        <span>{tNav(item.key)}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border pt-4">
        {isAuthenticated && user ? (
          <div className="rounded-panel border border-border bg-warm/45 p-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={user.name} email={user.email} isAdmin={isAdmin} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-foreground">
                  {user.name ?? user.email}
                </p>
                <p className="truncate text-[11px] text-muted">{user.email}</p>
              </div>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <Badge variant={isAdmin ? 'blue' : 'cream'}>
                {isAdmin && <ShieldCheck className="size-3" />}
                {isAdmin ? tLib('roleAdmin') : tLib('roleUser')}
              </Badge>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1 rounded-small px-2 py-1 text-xs font-medium text-muted transition-colors hover:bg-surface hover:text-foreground"
              >
                <LogOut className="size-3.5" />
                {tLogin('signOut')}
              </button>
            </div>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={onNavigate}
            className={buttonVariants({
              variant: 'primary',
              className: 'w-full justify-center',
            })}
          >
            <LogIn className="size-4" />
            {tLogin('submit')}
          </Link>
        )}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const tCommon = useTranslations('common');
  const tNav = useTranslations('nav');
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const { user, isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="flex min-h-screen bg-canvas">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-70 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:shadow-panel"
      >
        {tCommon('skipToContent')}
      </a>

      <aside className="hidden w-58 shrink-0 border-r border-border bg-surface lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        <SidebarBody />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-overlay backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-popover">
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close menu"
                className={buttonVariants({ variant: 'ghost', size: 'icon' })}
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="-mt-6 flex-1 overflow-y-auto">
              <SidebarBody onNavigate={() => setMobileNavOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-7">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label={tNav('openMenu')}
                className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'lg:hidden')}
              >
                <Menu className="size-4" />
              </button>
              <Link href="/library" className="lg:hidden" aria-label="CineVault library">
                <CineVaultLogo iconOnly />
              </Link>
            </div>

            <div className="flex items-center gap-2.5">
              <LanguageSwitcher />
              {isAuthenticated && user ? (
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-2 rounded-control border border-border bg-surface py-1 pr-2.5 pl-1.5 text-xs font-medium text-foreground transition-colors hover:border-border-strong hover:bg-warm/60"
                  aria-label={tCommon('signInPage')}
                >
                  <Avatar name={user.name} email={user.email} isAdmin={isAdmin} size="sm" />
                  <span className="hidden max-w-28 truncate sm:inline">
                    {user.name ?? user.email}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/login"
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                  aria-label={tCommon('signInPage')}
                >
                  <LogIn className="size-3.5" />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        <main
          id="workspace-main"
          className="mx-auto w-full min-w-0 max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <footer className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-5 text-xs text-muted sm:px-6 lg:px-8">
          <span>{tCommon('footerTagline')}</span>
          <span>{tCommon('tmdbAttribution')}</span>
        </footer>
      </div>
    </div>
  );
}
