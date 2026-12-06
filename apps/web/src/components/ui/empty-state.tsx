import type { ReactNode } from 'react';
import { Film } from 'lucide-react';
export function EmptyState({
  title,
  description,
  action,
  icon = <Film className="size-6" />,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-5 py-10 text-center">
      <div
        aria-hidden="true"
        className="mb-3 rounded-panel bg-accent-soft p-3 text-accent-foreground"
      >
        {icon}
      </div>
      <h3 className="font-semibold">{title}</h3>
      {description && (
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
