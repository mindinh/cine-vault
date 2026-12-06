import { cn } from '@/utils/cn';
export function CineVaultLogo({
  iconOnly = false,
  className,
}: {
  iconOnly?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-2.5 font-semibold tracking-tight', className)}
    >
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none">
        <rect x="2" y="2" width="28" height="28" rx="8.5" fill="var(--cv-brand-mark)" />
        <circle
          cx="16"
          cy="16"
          r="8.25"
          stroke="var(--cv-canvas)"
          strokeWidth="2.1"
          strokeDasharray="35 8"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3" fill="var(--cv-accent)" />
        <circle cx="23.4" cy="8.6" r="1.25" fill="var(--cv-canvas)" fillOpacity=".85" />
      </svg>
      <span className={iconOnly ? 'sr-only' : undefined}>CineVault</span>
    </span>
  );
}
