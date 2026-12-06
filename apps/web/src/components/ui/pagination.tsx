'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from './button';
export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  const total = Math.max(0, Math.floor(totalItems));
  const size = Math.max(1, Math.floor(pageSize));
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(pages, Math.max(1, Math.floor(page)));
  const start = total ? (current - 1) * size + 1 : 0;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted"
    >
      <span className="font-mono tabular-nums">
        {start}–{Math.min(total, current * size)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <IconButton
          label="Previous page"
          disabled={current === 1}
          onClick={() => onPageChange(current - 1)}
        >
          <ChevronLeft />
        </IconButton>
        <span>
          Page {current} of {pages}
        </span>
        <IconButton
          label="Next page"
          disabled={current === pages}
          onClick={() => onPageChange(current + 1)}
        >
          <ChevronRight />
        </IconButton>
      </div>
    </nav>
  );
}
