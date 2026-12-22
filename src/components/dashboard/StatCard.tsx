import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: IconDefinition;
  hint?: string;
}

export function StatCard({ label, value, icon, hint }: StatCardProps) {
  return (
    <div className="flex items-start justify-between gap-4 border border-border bg-surface p-5">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
        <p className="mt-2 text-2xl font-semibold text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center bg-surface-sand text-brand">
        <FontAwesomeIcon icon={icon} className="h-4 w-4" />
      </div>
    </div>
  );
}
