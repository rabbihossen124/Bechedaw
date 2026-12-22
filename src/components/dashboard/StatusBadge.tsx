import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  approved: 'bg-green-50 text-green-700 border-green-200',
  active: 'bg-green-50 text-green-700 border-green-200',
  paid: 'bg-green-50 text-green-700 border-green-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  pending: 'bg-brand-soft text-brand border-brand/30',
  unpaid: 'bg-surface-gray text-muted border-border',
  sold: 'bg-ink text-white border-ink',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-amber-50 text-amber-800 border-amber-200',
  banned: 'bg-red-50 text-red-700 border-red-200',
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
