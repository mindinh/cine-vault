import { cn } from '@/utils/cn';

export function Avatar({
  name,
  email,
  isAdmin = false,
  size = 'md',
  className,
}: {
  name?: string | null;
  email?: string | null;
  isAdmin?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const source = (name || email || 'U').trim();
  const initials = source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.slice(0, 1).toUpperCase())
    .join('');

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full border font-semibold',
        isAdmin
          ? 'border-accent-border bg-accent-soft text-accent-foreground'
          : 'border-border bg-warm text-muted',
        size === 'sm' ? 'size-7 text-[11px]' : size === 'lg' ? 'size-9 text-xs' : 'size-8 text-xs',
        className,
      )}
    >
      <span>{initials || 'U'}</span>
      {isAdmin && (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full border-[1.5px] border-surface bg-success"
        />
      )}
    </div>
  );
}
