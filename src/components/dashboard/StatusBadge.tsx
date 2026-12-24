import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  approved: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60',
  active: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60',
  paid: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60',
  delivered: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/60',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  pending: 'bg-brand-soft text-brand border-brand/30',
  unpaid: 'bg-surface-gray text-muted border-border',
  sold: 'bg-ink text-surface border-ink',
  rejected: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  cancelled: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  failed: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  refunded: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  banned: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
};

export function StatusBadge({ status }: { status?: string }) {
  const key = (status || 'pending').toLowerCase();
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[2px] border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider',
        STATUS_STYLES[key] || 'border-border bg-surface-gray text-ink-soft',
      )}
    >
      {status || 'pending'}
    </span>
  );
}
