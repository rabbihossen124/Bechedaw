import { faLocationDot } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { formatPrice } from '@/lib/format';
import type { IListing } from '@/types';

interface ListingCardProps {
  listing: IListing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const imageSrc = listing.images?.[0] || '';
  const categoryName = listing.category?.name || 'General';

  return (
    <article className="group flex h-full flex-col border border-border bg-surface transition-colors hover:border-border-dark">
      <Link
        href={`/listings/${listing._id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-gray"
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-wider text-muted-light">
            No Image
          </div>
        )}
        <div className="absolute left-3 top-3">
          <ConditionBadge condition={listing.condition} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-muted">
          <span className="truncate">{categoryName}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <FontAwesomeIcon icon={faLocationDot} className="h-2.5 w-2.5 text-brand" />
            <span className="max-w-[110px] truncate normal-case tracking-normal">
              {listing.location}
            </span>
          </span>
        </div>

        <Link href={`/listings/${listing._id}`} className="mt-2">
          <h3 className="line-clamp-1 text-sm font-medium text-ink transition-colors group-hover:text-brand">
            {listing.title}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
          {listing.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-base font-semibold text-ink">{formatPrice(listing.price)}</span>
            <Link
              href={`/listings/${listing._id}`}
              className="text-[11px] font-medium uppercase tracking-wider text-brand transition-colors hover:text-brand-hover"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
