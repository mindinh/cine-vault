'use client';
import type { ReactElement, ReactNode } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { X } from 'lucide-react';
import { useTheme } from '@/components/theme-provider';
import { cn } from '@/utils/cn';
import { buttonVariants } from './button';
export interface DialogProps {
  trigger?: ReactElement;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}
export function DialogFrame({
  trigger,
  title,
  description,
  children,
  footer,
  open,
  onOpenChange,
  className,
  drawer = false,
}: DialogProps & { drawer?: boolean }) {
  const { portalContainer } = useTheme();
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Primitive.Trigger asChild>{trigger}</Primitive.Trigger>}
      <Primitive.Portal container={portalContainer ?? undefined}>
        <Primitive.Overlay className="cv-overlay fixed inset-0 bg-overlay backdrop-blur-[2px]" />
        <Primitive.Content
          {...(!description ? { 'aria-describedby': undefined } : {})}
          className={cn(
            'cv-dialog fixed flex flex-col overflow-hidden border border-border bg-surface text-foreground shadow-popover outline-none',
            drawer
              ? 'inset-y-0 right-0 w-full max-w-lg border-r-0'
              : 'top-1/2 left-1/2 max-h-[88dvh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-dialog',
            className,
          )}
        >
          <div className="shrink-0 border-b border-border px-5 py-4 pr-16">
            <Primitive.Title className="text-base font-semibold">{title}</Primitive.Title>
            {description && (
              <Primitive.Description className="mt-1 text-sm text-muted">
                {description}
              </Primitive.Description>
            )}
          </div>
          <Primitive.Close
            aria-label="Close dialog"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon' }),
              'absolute top-3 right-3',
            )}
          >
            <X className="size-4" />
          </Primitive.Close>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border bg-canvas px-5 py-3">
              {footer}
            </div>
          )}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
export function Dialog(props: DialogProps) {
  return <DialogFrame {...props} />;
}
