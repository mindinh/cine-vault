'use client';

import { useId, useMemo, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Label } from './input';

export interface FormatOption {
  value: string;
  count?: number;
}

export function FormatCombobox({
  label,
  value,
  onValueChange,
  options,
  placeholder = 'e.g. 2D 25G, 4K 66G, Remux',
  hint,
  className,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly FormatOption[];
  placeholder?: string;
  hint?: string;
  className?: string;
}) {
  const fieldId = useId();
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.value.toLowerCase().includes(q));
  }, [options, value]);

  return (
    <div className={cn('relative', className)}>
      <Label htmlFor={fieldId}>{label}</Label>
      <div className="relative">
        <input
          id={fieldId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setTimeout(() => setOpen(false), 140);
          }}
          onChange={(e) => {
            onValueChange(e.target.value);
            setOpen(true);
          }}
          className="cv-control h-control w-full rounded-control border border-border bg-surface pr-8 pl-3 text-sm text-foreground placeholder:text-muted/75 focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={label}
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen((prev) => !prev);
          }}
          className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-muted hover:text-foreground"
        >
          <ChevronDown className="size-4" />
        </button>
      </div>

      {open && filtered.length > 0 && (
        <ul
          role="listbox"
          className="cv-popover absolute z-50 mt-1 max-h-52 w-full overflow-y-auto rounded-panel border border-border bg-surface p-1 shadow-popover"
        >
          {filtered.map((opt) => {
            const selected = opt.value.toLowerCase() === value.trim().toLowerCase();
            return (
              <li key={opt.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onValueChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-small px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-accent-soft hover:text-accent-foreground',
                    selected && 'bg-accent-soft font-medium text-accent-foreground',
                  )}
                >
                  <span className="truncate">{opt.value}</span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
                    {opt.count !== undefined && <span>{opt.count}</span>}
                    {selected && <Check className="size-3.5 text-accent-foreground" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
