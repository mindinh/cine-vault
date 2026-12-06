'use client';

import type { ReactElement, ReactNode } from 'react';
import { DropdownMenu as Primitive } from 'radix-ui';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/utils/cn';

export interface MenuItem {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
}

export function DropdownMenu({
  trigger,
  items,
  label,
}: {
  trigger: ReactElement;
  items: readonly MenuItem[];
  label?: string;
}) {
  const { portalContainer } = useTheme();
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>
      <Primitive.Portal container={portalContainer ?? undefined}>
        <Primitive.Content
          align="end"
          sideOffset={6}
          className="cv-popover min-w-48 rounded-panel border border-border bg-surface p-1.5 text-foreground shadow-popover"
        >
          {label && (
            <Primitive.Label className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">
              {label}
            </Primitive.Label>
          )}
          {items.map((item) => (
            <Primitive.Item
              key={item.id}
              disabled={item.disabled}
              onSelect={item.onSelect}
              className={cn(
                'flex cursor-default items-center gap-2 rounded-small px-3 py-2 text-sm outline-none data-[highlighted]:bg-warm data-[disabled]:opacity-40',
                item.destructive && 'text-danger data-[highlighted]:bg-danger-soft',
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </Primitive.Item>
          ))}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
