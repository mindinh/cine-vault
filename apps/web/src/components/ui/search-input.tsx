'use client';

import { useId, type ComponentProps } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Label } from './input';

export interface SearchInputProps extends Omit<ComponentProps<'input'>, 'type'> {
  label?: string;
  pill?: boolean;
  shortcutHint?: string;
  onClear?: () => void;
  wrapperClassName?: string;
}

export function SearchInput({
  id,
  label,
  pill = false,
  shortcutHint,
  value,
  onClear,
  onChange,
  wrapperClassName,
  className,
  ...props
}: SearchInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value);

  return (
    <div className={wrapperClassName}>
      {label && <Label htmlFor={inputId}>{label}</Label>}
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 size-4 text-muted" />
        <input
          {...props}
          id={inputId}
          type="search"
          value={value}
          onChange={onChange}
          aria-label={props['aria-label'] ?? label}
          className={cn(
            'cv-control h-control w-full border border-border bg-surface pr-9 pl-9 text-sm text-foreground placeholder:text-muted/75 transition-all hover:border-border-strong focus:border-foreground/45 focus:outline-none focus:ring-2 focus:ring-foreground/8 [&::-webkit-search-cancel-button]:hidden',
            pill ? 'rounded-full' : 'rounded-control',
            shortcutHint && !hasValue && 'pr-10',
            className,
          )}
        />
        {hasValue && onClear ? (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2.5 flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:bg-warm hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          shortcutHint && (
            <kbd className="pointer-events-none absolute right-2.5 rounded-small border border-border bg-warm px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted">
              {shortcutHint}
            </kbd>
          )
        )}
      </div>
    </div>
  );
}
