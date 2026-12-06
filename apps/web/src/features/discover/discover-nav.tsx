'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/utils/cn';
export function DiscoverNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Discover pages" className="mb-6 flex gap-5 border-b border-border">
      {[
        { href: '/discover', label: 'Overview' },
        { href: '/watchlist', label: 'Watchlist' },
        { href: '/collections', label: 'Collections' },
      ].map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={pathname === item.href ? 'page' : undefined}
          className={cn(
            'border-b-2 py-3 text-sm',
            pathname === item.href
              ? 'border-accent font-medium text-foreground'
              : 'border-transparent text-muted',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
