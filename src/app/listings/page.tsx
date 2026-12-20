import { Suspense } from 'react';
import { BrowseListingsClient } from '@/components/listings/BrowseListingsClient';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { PageBanner } from '@/components/ui/PageBanner';

export default function ListingsPage() {
  return (
    <div>
      <PageBanner
        title="Browse Listings"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Browse Listings' }]}
      />
      <Suspense
        fallback={
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        }
      >
        <BrowseListingsClient />
      </Suspense>
    </div>
  );
}
