import type { ListingCondition } from '@/types';

export function formatPrice(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString('en-BD')}`;
}

export function formatDate(dateInput?: string | Date): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: 'New',
  'like-new': 'Like New',
  used: 'Used',
  refurbished: 'Refurbished',
};

export function getConditionLabel(condition: ListingCondition): string {
  return CONDITION_LABELS[condition] || condition;
}
