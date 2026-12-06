'use client';

import { useId, useState, type ComponentProps } from 'react';
import { Popover } from 'radix-ui';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/utils/cn';
import { Button } from './button';
import { Label } from './input';

// Dates are local calendar days. Never use toISOString() for this field contract.
function parseDay(value?: string): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : undefined;
}

function formatDay(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export interface DatePickerProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  name?: string;
  hint?: string;
  error?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  className?: string;
  locale?: DayPickerProps['locale'];
  triggerProps?: Omit<
    ComponentProps<'button'>,
    'children' | 'id' | 'disabled' | 'value' | 'name' | 'type'
  >;
}

export function DatePicker({
  label,
  value,
  onValueChange,
  id,
  name,
  hint,
  error,
  min,
  max,
  disabled,
  required,
  placeholder = 'Pick a date',
  className,
  locale,
  triggerProps,
}: DatePickerProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  const { portalContainer } = useTheme();
  const selected = parseDay(value);
  const minDay = parseDay(min);
  const maxDay = parseDay(max);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date | undefined>(selected);
  const [today, setToday] = useState<Date>();
  const yesterday = today
    ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1, 12)
    : undefined;

  const outsideBounds = (date: Date) => {
    const day = formatDay(date);
    return Boolean((minDay && day < formatDay(minDay)) || (maxDay && day > formatDay(maxDay)));
  };

  const choose = (date?: Date) => {
    if (!date || outsideBounds(date)) return;
    onValueChange(formatDay(date));
    setOpen(false);
  };

  const descriptions =
    [triggerProps?.['aria-describedby'], hint && `${fieldId}-hint`, error && `${fieldId}-error`]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className={className}>
      <Label htmlFor={fieldId} required={required}>
        {label}
      </Label>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          if (next) {
            const now = new Date();
            now.setHours(12, 0, 0, 0);
            setToday(now);
            setMonth(parseDay(value) ?? now);
          }
          setOpen(next);
        }}
      >
        <Popover.Trigger asChild>
          <button
            {...triggerProps}
            id={fieldId}
            type="button"
            disabled={disabled}
            aria-invalid={error ? true : triggerProps?.['aria-invalid']}
            aria-describedby={descriptions}
            className={cn(
              'cv-control flex h-control w-full items-center justify-between gap-2.5 rounded-control border border-border bg-surface px-3 text-sm text-foreground transition-all hover:border-border-strong aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-45',
              open && 'border-primary/50 ring-2 ring-primary/10',
              triggerProps?.className,
            )}
          >
            <span className="flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-3.5 text-muted" />
              <span className={selected ? 'font-mono text-xs tabular-nums' : 'text-xs text-muted'}>
                {selected ? value : placeholder}
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                'size-3.5 text-muted transition-transform duration-150',
                open && 'rotate-180',
              )}
            />
          </button>
        </Popover.Trigger>
        <Popover.Portal container={portalContainer ?? undefined}>
          <Popover.Content
            aria-label={`${label} calendar`}
            align="start"
            sideOffset={6}
            collisionPadding={12}
            className="cv-popover w-auto max-w-[calc(100vw-1.5rem)] rounded-panel border border-border bg-surface p-2.5 text-foreground shadow-popover outline-none"
          >
            <DayPicker
              className="cv-calendar"
              mode="single"
              required
              showOutsideDays
              selected={selected}
              onSelect={(date) => choose(date)}
              month={month}
              onMonthChange={setMonth}
              locale={locale}
              today={today}
              navLayout="around"
              autoFocus
              disabled={outsideBounds}
              components={{
                Chevron: ({ orientation }) =>
                  orientation === 'left' ? (
                    <ChevronLeft className="size-3.5" />
                  ) : (
                    <ChevronRight className="size-3.5" />
                  ),
              }}
            />
            <div className="mt-2 flex items-center gap-1 border-t border-border/80 pt-2">
              <Button
                size="sm"
                shape="pill"
                variant="soft"
                className="h-7 px-2.5 text-[11px]"
                disabled={!today || outsideBounds(today)}
                onClick={() => today && choose(today)}
              >
                Today
              </Button>
              <Button
                size="sm"
                shape="pill"
                variant="ghost"
                className="h-7 px-2.5 text-[11px]"
                disabled={!yesterday || outsideBounds(yesterday)}
                onClick={() => yesterday && choose(yesterday)}
              >
                Yesterday
              </Button>
              <Button
                className="ml-auto h-7 px-2.5 text-[11px]"
                size="sm"
                shape="pill"
                variant="ghost"
                disabled={required || !value}
                onClick={() => {
                  onValueChange('');
                  setOpen(false);
                }}
              >
                Clear
              </Button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {hint && (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
