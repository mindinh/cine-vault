import type { ComponentProps } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

export const buttonVariants = cva(
  'cv-control inline-flex shrink-0 items-center justify-center gap-2 border text-sm font-medium whitespace-nowrap transition-all active:scale-[0.99] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'border-transparent bg-primary text-primary-foreground hover:bg-primary-hover shadow-control',
        secondary:
          'border-border bg-surface text-foreground hover:bg-warm hover:border-border-strong',
        soft: 'border-accent-border bg-accent-soft text-accent-foreground hover:bg-accent-soft-hover',
        ghost: 'border-transparent bg-transparent text-muted hover:bg-warm hover:text-foreground',
        danger: 'border-danger-border bg-danger-soft text-danger hover:bg-danger-hover',
      },
      size: {
        sm: 'h-control-sm px-3 text-xs',
        md: 'h-control px-3.5',
        lg: 'h-10 px-5',
        icon: 'size-control p-0',
      },
      shape: {
        default: 'rounded-control',
        pill: 'rounded-full',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md', shape: 'default' },
  },
);

export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  shape,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size, shape }), className)}
      {...props}
    />
  );
}

export function IconButton({
  label,
  ...props
}: Omit<ButtonProps, 'size' | 'aria-label'> & { label: string }) {
  return <Button size="icon" aria-label={label} {...props} />;
}
