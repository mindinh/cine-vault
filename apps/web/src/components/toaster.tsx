'use client';

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useUiStore } from '@/stores/ui-store';
import { cn } from '@/utils/cn';

const TONE_STYLES = {
  success: 'border-success-border bg-surface text-foreground',
  error: 'border-danger-border bg-surface text-foreground',
  info: 'border-border bg-surface text-foreground',
} as const;

const ICON_STYLES = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-accent-foreground',
} as const;

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-70 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? AlertCircle : Info;
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-panel border p-3.5 shadow-popover backdrop-blur-sm transition-all',
              TONE_STYLES[toast.tone],
            )}
          >
            <Icon className={cn('mt-0.5 size-4 shrink-0', ICON_STYLES[toast.tone])} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-small p-1 text-muted hover:bg-warm hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
