import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const styles = cva(
  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        cream: 'border-border bg-warm text-muted',
        brown: 'border-brand-border bg-brand-soft text-brand',
        blue: 'border-accent-border bg-accent-soft text-accent-foreground',
        success: 'border-success-border bg-success-soft text-success',
        warning: 'border-warning-border bg-warning-soft text-warning',
        danger: 'border-danger-border bg-danger-soft text-danger',
      },
    },
    defaultVariants: { variant: 'cream' },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof styles>) {
  return <span className={cn(styles({ variant }), className)} {...props} />;
}
