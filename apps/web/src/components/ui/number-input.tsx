'use client';

import { useId, type ComponentProps } from 'react';
import { cn } from '@/utils/cn';
import { Label, inputStyles } from './input';

export interface NumberInputProps extends Omit<
  ComponentProps<'input'>,
  'type' | 'inputMode' | 'onChange'
> {
  label?: string;
  hint?: string;
  error?: string;
  unit?: string;
  allowDecimal?: boolean;
  onValueChange: (value: string) => void;
  wrapperClassName?: string;
}

export function NumberInput({
  id,
  label,
  hint,
  error,
  unit,
  allowDecimal = false,
  value,
  required,
  onValueChange,
  wrapperClassName,
  className,
  'aria-describedby': external,
  ...props
}: NumberInputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  const describedBy =
    [external, hint && `${fieldId}-hint`, error && `${fieldId}-error`].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className={wrapperClassName}>
      {label && (
        <Label htmlFor={fieldId} required={required}>
          {label}
        </Label>
      )}
      <div className="relative flex items-center">
        <input
          {...props}
          id={fieldId}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          required={required}
          value={value}
          aria-invalid={error ? true : props['aria-invalid']}
          aria-describedby={describedBy}
          onChange={(e) => {
            const raw = e.target.value;
            const cleaned = allowDecimal
              ? raw.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
              : raw.replace(/[^0-9]/g, '');
            onValueChange(cleaned);
          }}
          className={cn(inputStyles, 'font-mono tabular-nums', unit && 'pr-14', className)}
        />
        {unit && (
          <span className="pointer-events-none absolute right-2.5 rounded-small bg-warm px-2 py-0.5 font-mono text-[11px] font-medium text-muted">
            {unit}
          </span>
        )}
      </div>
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
