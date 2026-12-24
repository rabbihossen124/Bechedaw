import { getConditionLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ListingCondition } from '@/types';

const CONDITION_STYLES: Record<ListingCondition, string> = {
  new: 'bg-ink text-surface',
  'like-new': 'bg-brand text-white',
  used: 'bg-surface-gray text-ink-soft border border-border',
  refurbished: 'bg-brand-soft text-brand border border-brand/25',
};

interface ConditionBadgeProps {
  condition: ListingCondition;
  className?: string;
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[2px] px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider',
        CONDITION_STYLES[condition] || CONDITION_STYLES.used,
        className,
      )}
    >
      {getConditionLabel(condition)}
    </span>
  );
}
