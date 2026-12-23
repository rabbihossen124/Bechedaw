import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faBoxOpen } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: IconDefinition;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({
  title,
  description,
  icon = faBoxOpen,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full flex-col items-center justify-center border border-border bg-surface-gray/50 px-5 py-12 text-center sm:px-6 sm:py-16">
      <div className="mb-4 flex h-12 w-12 items-center justify-center border border-border bg-surface text-muted">
        <FontAwesomeIcon icon={icon} className="h-5 w-5" />
      </div>
      <h3 className="text-base font-medium text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>}
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 inline-flex items-center justify-center rounded-[2px] bg-brand px-6 py-2.5 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
