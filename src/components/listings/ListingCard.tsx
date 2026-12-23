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

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1.5 text-[10px] uppercase tracking-wider text-muted sm:text-[11px]">
          <span className="truncate">{categoryName}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <FontAwesomeIcon icon={faLocationDot} className="h-2.5 w-2.5 text-brand" />
            <span className="max-w-[72px] truncate normal-case tracking-normal sm:max-w-[110px]">
              {listing.location}
            </span>
          </span>
        </div>

        <Link href={`/listings/${listing._id}`} className="mt-1.5 sm:mt-2">
          <h3 className="line-clamp-1 text-xs font-medium text-ink transition-colors group-hover:text-brand sm:text-sm">
            {listing.title}
          </h3>
        </Link>

        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted sm:text-xs">
          {listing.description}
        </p>

        <div className="mt-auto pt-3 sm:pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5 sm:pt-3">
            <span className="text-sm font-semibold text-ink sm:text-base">
              {formatPrice(listing.price)}
            </span>
            <Link
              href={`/listings/${listing._id}`}
              className="text-[10px] font-medium uppercase tracking-wider text-brand transition-colors hover:text-brand-hover sm:text-[11px]"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
