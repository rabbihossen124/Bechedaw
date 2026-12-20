'use client';

import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import type { IListing } from '@/types';

export function FeaturedListings() {
  const [listings, setListings] = useState<IListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchFeatured() {
      try {
        const res = await apiRequest<IListing[]>('/listings/featured?limit=8');
        if (active) {
          setListings(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load featured listings.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-10 text-center">
        <h2 className="text-2xl font-medium tracking-wide text-ink md:text-3xl">
          Featured Listings
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
          Hand-picked, admin-approved pre-owned items from verified sellers across the community.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <ListingCardSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          title="Could not load featured listings"
          description={error}
          actionLabel="Browse All Listings"
          actionHref="/listings"
        />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No featured listings yet"
          description="Approved featured products will appear here as soon as sellers list them."
          actionLabel="Explore Marketplace"
          actionHref="/listings"
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((listing) => (
              <ListingCard key={listing._id} listing={listing} />
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-widest text-ink transition-colors hover:border-brand hover:text-brand"
            >
              View All Listings
              <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}
