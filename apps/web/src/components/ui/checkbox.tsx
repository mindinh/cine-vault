'use client';
import { useId, type ComponentProps } from 'react';
import { Checkbox as Primitive } from 'radix-ui';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/utils/cn';
export function Checkbox({
  label,
  id,
  className,
  ...props
}: ComponentProps<typeof Primitive.Root> & { label: string }) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <div className="flex items-center gap-2">
      <Primitive.Root
        {...props}
        id={fieldId}
        className={cn(
          'cv-control group flex size-4 shrink-0 items-center justify-center rounded-small border border-border-strong bg-surface data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground disabled:opacity-45',
          className,
        )}
      >
        <Primitive.Indicator>
          <Check className="size-3 group-data-[state=indeterminate]:hidden" />
          <Minus className="hidden size-3 group-data-[state=indeterminate]:block" />
        </Primitive.Indicator>
      </Primitive.Root>
      <label htmlFor={fieldId} className="text-sm">
        {label}
      </label>
    </div>
  );
}
