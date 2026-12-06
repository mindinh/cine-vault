'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export function Label({
  className,
  required,
  children,
  ...props
}: ComponentProps<'label'> & { required?: boolean }) {
  return (
    <label className={cn('mb-1.5 block text-xs font-medium text-muted', className)} {...props}>
      {children}
      {required && (
        <span aria-hidden="true" className="ml-0.5 text-danger">
          *
        </span>
      )}
    </label>
  );
}
interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}
export const inputStyles =
  'cv-control w-full h-control rounded-control border border-border bg-surface px-3 text-sm text-foreground placeholder:text-muted/75 transition-all hover:border-border-strong focus:border-foreground/45 focus:outline-none focus:ring-2 focus:ring-foreground/8 aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-warm disabled:opacity-60';
function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FieldProps & { id: string; required?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      {label && (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      )}
      {children}
      {hint && (
        <p id={id + '-hint'} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={id + '-error'} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
function describedBy(id: string, hint?: string, error?: string, external?: string) {
  return (
    [external, hint && id + '-hint', error && id + '-error'].filter(Boolean).join(' ') || undefined
  );
}
export function Input({
  id,
  label,
  hint,
  error,
  wrapperClassName,
  className,
  required,
  'aria-describedby': external,
  ...props
}: ComponentProps<'input'> & FieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Field
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <input
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy(fieldId, hint, error, external)}
        className={cn(inputStyles, className)}
      />
    </Field>
  );
}
export function Textarea({
  id,
  label,
  hint,
  error,
  wrapperClassName,
  className,
  required,
  'aria-describedby': external,
  ...props
}: ComponentProps<'textarea'> & FieldProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Field
      id={fieldId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={wrapperClassName}
    >
      <textarea
        {...props}
        id={fieldId}
        required={required}
        aria-invalid={error ? true : props['aria-invalid']}
        aria-describedby={describedBy(fieldId, hint, error, external)}
        className={cn(inputStyles, 'h-auto min-h-24 py-2', className)}
      />
    </Field>
  );
}
