'use client';
import { useId, type ComponentProps } from 'react';
import { Select as Primitive } from 'radix-ui';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/utils/cn';
import { Label } from './input';
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
export function Select({
  label,
  options,
  placeholder = 'Choose an option',
  className,
  id,
  triggerProps,
  ...props
}: ComponentProps<typeof Primitive.Root> & {
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  className?: string;
  id?: string;
  triggerProps?: Omit<ComponentProps<typeof Primitive.Trigger>, 'id' | 'children' | 'disabled'>;
}) {
  const generated = useId();
  const fieldId = id ?? generated;
  const { portalContainer } = useTheme();
  return (
    <div className={className}>
      {label && <Label htmlFor={fieldId}>{label}</Label>}
      <Primitive.Root {...props}>
        <Primitive.Trigger
          {...triggerProps}
          id={fieldId}
          className={cn(
            'cv-control flex h-control w-full items-center justify-between gap-3 rounded-control border border-border bg-surface px-3 text-left text-sm data-[placeholder]:text-muted aria-invalid:border-danger disabled:opacity-45',
            triggerProps?.className,
          )}
        >
          <Primitive.Value placeholder={placeholder} />
          <Primitive.Icon>
            <ChevronDown className="size-4 text-muted" />
          </Primitive.Icon>
        </Primitive.Trigger>
        <Primitive.Portal container={portalContainer ?? undefined}>
          <Primitive.Content
            position="popper"
            sideOffset={6}
            className="cv-popover min-w-(--radix-select-trigger-width) max-h-(--radix-select-content-available-height) overflow-hidden rounded-panel border border-border bg-surface p-1 text-foreground shadow-popover"
          >
            <Primitive.ScrollUpButton className="flex justify-center">
              <ChevronUp className="size-4" />
            </Primitive.ScrollUpButton>
            <Primitive.Viewport>
              {options.map((option) => (
                <Primitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className={cn(
                    'relative flex cursor-default items-center rounded-small py-2 pr-8 pl-3 text-sm outline-none data-[highlighted]:bg-accent-soft data-[highlighted]:text-accent-foreground data-[disabled]:opacity-40',
                  )}
                >
                  <Primitive.ItemText>{option.label}</Primitive.ItemText>
                  <Primitive.ItemIndicator className="absolute right-2">
                    <Check className="size-4" />
                  </Primitive.ItemIndicator>
                </Primitive.Item>
              ))}
            </Primitive.Viewport>
            <Primitive.ScrollDownButton className="flex justify-center">
              <ChevronDown className="size-4" />
            </Primitive.ScrollDownButton>
          </Primitive.Content>
        </Primitive.Portal>
      </Primitive.Root>
    </div>
  );
}
