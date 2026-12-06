'use client';

import { useId, useRef, useState, type DragEvent } from 'react';
import { FileSpreadsheet, UploadCloud, X } from 'lucide-react';
import { cn } from '@/utils/cn';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FileDropzone({
  label,
  prompt,
  hint,
  accept = '.xlsx',
  fileName,
  fileSizeBytes,
  disabled = false,
  onFileSelected,
  onClear,
}: {
  label?: string;
  prompt: string;
  hint?: string;
  accept?: string;
  fileName?: string;
  fileSizeBytes?: number;
  disabled?: boolean;
  onFileSelected: (file: File) => void;
  onClear?: () => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      onFileSelected(dropped);
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        aria-label={label ?? prompt}
        disabled={disabled}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onFileSelected(picked);
        }}
        className="sr-only"
      />

      {fileName ? (
        <div className="flex items-center justify-between gap-3 rounded-panel border border-accent-border bg-accent-soft/40 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-accent-foreground shadow-control">
              <FileSpreadsheet className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{fileName}</p>
              {fileSizeBytes !== undefined && (
                <p className="font-mono text-xs text-muted">{formatBytes(fileSizeBytes)}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-warm"
            >
              Replace
            </button>
            {onClear && (
              <button
                type="button"
                disabled={disabled}
                aria-label="Remove file"
                onClick={() => {
                  if (inputRef.current) inputRef.current.value = '';
                  onClear();
                }}
                className="flex size-7 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-danger"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center rounded-panel border-2 border-dashed px-5 py-9 text-center transition-all outline-none focus-visible:border-primary',
            dragging
              ? 'border-accent bg-accent-soft/50'
              : 'border-border-strong bg-warm/45 hover:border-foreground/40 hover:bg-warm/70',
            disabled && 'pointer-events-none opacity-50',
          )}
        >
          <div className="mb-3 flex size-11 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-control">
            <UploadCloud className="size-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">{prompt}</p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
      )}
    </div>
  );
}
