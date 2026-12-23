'use client';

import {
  faCheckCircle,
  faEye,
  faHeart as faHeartSolid,
  faLocationDot,
  faShareNodes,
  faSpinner,
  faStar,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartOutline } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { SessionUser } from '@/components/auth/ProtectedRoute';
import { Button } from '@/components/ui/Button';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageBanner } from '@/components/ui/PageBanner';
import { apiRequest, clearCachedAuthToken } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { formatDate, formatPrice, getConditionLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IListing, IUser } from '@/types';

type DetailTab = 'description' | 'details' | 'seller' | 'reviews';

export default function ListingDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const listingId = String(params?.id || '');
  const { data: session } = useSession();
  const currentUser = session?.user as SessionUser | undefined;

  const [listing, setListing] = useState<IListing | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [inWishlist, setInWishlist] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let active = true;

    async function loadListing() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<IListing>(`/listings/${listingId}`);
        if (active && res.data) {
          setListing(res.data);
          setSelectedImage(0);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load listing details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadListing();
    return () => {
      active = false;
    };
  }, [listingId]);

  useEffect(() => {
    if (!currentUser || !listingId) {
      setInWishlist(false);
      return;
    }

    let active = true;
    async function checkWishlist() {
      try {
        const res = await apiRequest<IUser>('/users/me', { requireAuth: true });
        if (active && res.data?.wishlist) {
          setInWishlist(res.data.wishlist.includes(listingId));
        }
      } catch {
        // ignore wishlist check errors for public view
      }
    }

    checkWishlist();
    return () => {
      active = false;
    };
  }, [currentUser, listingId]);

  async function handleToggleWishlist() {
    if (!currentUser) {
      router.push(`/login?callbackUrl=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }

    setWishlistBusy(true);
    try {
      const res = await apiRequest<{ added: boolean; wishlist: string[] }>(
        `/users/me/wishlist/${listingId}`,
        {
          method: 'POST',
          requireAuth: true,
        },
      );
      const added = Boolean(res.data?.added);
      setInWishlist(added);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update wishlist';
      if (msg.toLowerCase().includes('authentication') || msg.toLowerCase().includes('token')) {
        clearCachedAuthToken();
        toast.error('Please sign in again to save items to your wishlist.');
        router.push(`/login?callbackUrl=${encodeURIComponent(`/listings/${listingId}`)}`);
        return;
      }
      toast.error(msg);
    } finally {
      setWishlistBusy(false);
    }
  }

  function handleBuyNow() {
    if (!listing) return;
    const checkoutUrl = `/checkout?listingId=${listing._id}`;
    if (!currentUser) {
      router.push(`/login?callbackUrl=${encodeURIComponent(checkoutUrl)}`);
      return;
    }
    router.push(checkoutUrl);
  }

  async function handleShare() {
    try {
      if (navigator.clipboard && window.location.href) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Listing link copied to clipboard');
      }
    } catch {
      toast.error('Could not copy link');
    }
  }

  const isSold = listing?.status === 'sold';
  const isOwner = Boolean(currentUser && listing && currentUser.id === listing.sellerId);
  const images = listing?.images || [];
  const mainImage = images[selectedImage] || images[0] || '';
  const reviews = listing?.reviews || [];
  const sellerRating = listing?.seller?.averageRating ?? 0;
  const sellerReviewCount = listing?.seller?.reviewCount ?? 0;

  return (
    <div>
      <PageBanner
        title="Listing Details"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Browse Listings', href: '/listings' },
          { label: listing?.title || 'Details' },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {loading ? (
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] w-full animate-pulse bg-surface-gray" />
            </div>
            <div className="space-y-4 lg:col-span-6">
              <div className="h-8 w-3/4 animate-pulse bg-surface-gray" />
              <div className="h-5 w-32 animate-pulse bg-surface-gray" />
              <div className="h-6 w-28 animate-pulse bg-surface-gray" />
              <div className="h-24 w-full animate-pulse bg-surface-gray" />
              <div className="h-12 w-48 animate-pulse bg-surface-gray" />
            </div>
          </div>
        ) : error || !listing ? (
          <EmptyState
            title="Listing not found"
            description={error || 'This item may have been removed or is no longer available.'}
            actionLabel="Browse Listings"
            actionHref="/listings"
          />
        ) : (
          <>
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  {images.length > 1 && (
                    <div className="flex gap-2.5 overflow-x-auto sm:w-20 sm:shrink-0 sm:flex-col">
                      {images.map((img, idx) => (
                        <button
                          key={`${img}-${idx}`}
                          type="button"
                          onClick={() => setSelectedImage(idx)}
                          className={cn(
                            'h-20 w-20 shrink-0 overflow-hidden border bg-surface-gray transition-colors',
                            selectedImage === idx
                              ? 'border-brand'
                              : 'border-border hover:border-border-dark',
                          )}
                        >
                          <img
                            src={img}
                            alt={`${listing.title} thumbnail ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="relative aspect-[4/3] w-full overflow-hidden border border-border bg-surface-gray">
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={listing.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-wider text-muted-light">
                        No Image Available
                      </div>
                    )}
                    <div className="absolute left-4 top-4 flex items-center gap-2">
                      <ConditionBadge condition={listing.condition} />
                      {isSold && (
                        <span className="rounded-[2px] bg-red-600 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-white">
                          Sold
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <h1 className="text-2xl font-medium text-ink sm:text-3xl">{listing.title}</h1>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <FontAwesomeIcon
                        key={idx}
                        icon={faStar}
                        className={cn(
                          'h-3 w-3',
                          idx < Math.round(sellerRating) ? 'text-brand' : 'text-border-dark',
                        )}
                      />
                    ))}
                    <span className="ml-1 font-medium text-ink">
                      {sellerRating > 0 ? sellerRating.toFixed(1) : 'New'}
                    </span>
                    <span>({sellerReviewCount} seller reviews)</span>
                  </div>
                  <span className="text-border-dark">|</span>
                  <span className="inline-flex items-center gap-1">
                    <FontAwesomeIcon icon={faEye} className="h-3 w-3 text-muted-light" />
                    {listing.views} views
                  </span>
                </div>

                <p className="mt-5 text-2xl font-semibold text-brand sm:text-3xl">
                  {formatPrice(listing.price)}
                </p>

                <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted">
                  {listing.description}
                </p>

                <dl className="mt-6 space-y-2.5 border-y border-border py-4 text-sm">
                  <div className="flex items-center gap-3">
                    <dt className="flex w-28 items-center gap-2 text-xs uppercase tracking-wider text-muted">
                      <FontAwesomeIcon icon={faTag} className="h-3 w-3 text-brand" />
                      Category
                    </dt>
                    <dd>
                      {listing.category ? (
                        <Link
                          href={`/categories/${listing.category._id}`}
                          className="font-medium text-ink transition-colors hover:text-brand"
                        >
                          {listing.category.name}
                        </Link>
                      ) : (
                        <span className="text-ink">General</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center gap-3">
                    <dt className="flex w-28 items-center gap-2 text-xs uppercase tracking-wider text-muted">
                      <FontAwesomeIcon icon={faCheckCircle} className="h-3 w-3 text-brand" />
                      Condition
                    </dt>
                    <dd className="text-ink">{getConditionLabel(listing.condition)}</dd>
                  </div>
                  <div className="flex items-center gap-3">
                    <dt className="flex w-28 items-center gap-2 text-xs uppercase tracking-wider text-muted">
                      <FontAwesomeIcon icon={faLocationDot} className="h-3 w-3 text-brand" />
                      Location
                    </dt>
                    <dd className="text-ink">{listing.location}</dd>
                  </div>
                </dl>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    disabled={isSold || isOwner}
                    onClick={handleBuyNow}
                    className="min-w-[180px]"
                  >
                    {isSold ? 'Already Sold' : isOwner ? 'Your Listing' : 'Buy Now'}
                  </Button>

                  <button
                    type="button"
                    disabled={wishlistBusy}
                    onClick={handleToggleWishlist}
                    aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                    className={cn(
                      'inline-flex h-[46px] items-center justify-center gap-2 rounded-[2px] border px-5 text-xs font-medium uppercase tracking-wider transition-colors',
                      inWishlist
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-border-dark bg-surface text-ink hover:border-brand hover:text-brand',
                    )}
                  >
                    {wishlistBusy ? (
                      <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FontAwesomeIcon
                        icon={inWishlist ? faHeartSolid : faHeartOutline}
                        className="h-4 w-4"
                      />
                    )}
                    {inWishlist ? 'Saved' : 'Wishlist'}
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share listing"
                    className="flex h-[46px] w-[46px] items-center justify-center rounded-[2px] border border-border-dark text-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    <FontAwesomeIcon icon={faShareNodes} className="h-4 w-4" />
                  </button>
                </div>

                {listing.seller && (
                  <div className="mt-7 flex items-center gap-3.5 border border-border bg-surface-gray/50 p-4">
                    {listing.seller.profileImage ? (
                      <img
                        src={listing.seller.profileImage}
                        alt={listing.seller.name}
                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-sand text-sm font-semibold uppercase text-brand">
                        {(listing.seller.businessName || listing.seller.name || 'S').charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {listing.seller.businessName || listing.seller.name}
                      </p>
                      <p className="text-xs text-muted">
                        Verified Seller
                        {listing.seller.createdAt
                          ? ` • Member since ${formatDate(listing.seller.createdAt)}`
                          : ''}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-16">
              <div className="flex flex-wrap gap-6 border-b border-border">
                {(
                  [
                    { key: 'description', label: 'Description' },
                    { key: 'details', label: 'Details & Condition' },
                    { key: 'seller', label: 'Seller Info' },
                    { key: 'reviews', label: `Reviews (${reviews.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      '-mb-px border-b-2 pb-3 text-xs font-medium uppercase tracking-wider transition-colors',
                      activeTab === tab.key
                        ? 'border-brand text-brand'
                        : 'border-transparent text-muted hover:text-ink',
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="py-8">
                {activeTab === 'description' && (
                  <div className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted">
                    {listing.description}
                  </div>
                )}

                {activeTab === 'details' && (
                  <div className="max-w-xl border border-border">
                    <dl className="divide-y divide-border text-sm">
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Category</dt>
                        <dd className="font-medium text-ink">
                          {listing.category?.name || 'General'}
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Condition</dt>
                        <dd className="font-medium text-ink">
                          {getConditionLabel(listing.condition)}
                        </dd>
                      </div>
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Location</dt>
                        <dd className="font-medium text-ink">{listing.location}</dd>
                      </div>
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Status</dt>
                        <dd className="font-medium capitalize text-ink">{listing.status}</dd>
                      </div>
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Views</dt>
                        <dd className="font-medium text-ink">{listing.views}</dd>
                      </div>
                      <div className="grid grid-cols-2 px-4 py-3">
                        <dt className="text-muted">Listed On</dt>
                        <dd className="font-medium text-ink">{formatDate(listing.createdAt)}</dd>
                      </div>
                    </dl>
                  </div>
                )}

                {activeTab === 'seller' && listing.seller && (
                  <div className="max-w-xl space-y-3 text-sm">
                    <h3 className="text-base font-medium text-ink">
                      {listing.seller.businessName || listing.seller.name}
                    </h3>
                    <p className="text-muted">
                      {listing.seller.businessDescription ||
                        'Approved seller on Bechedaw.com community marketplace.'}
                    </p>
                    <p className="text-xs text-muted">
                      Location: <span className="text-ink">{listing.seller.address || listing.location}</span>
                    </p>
                    <p className="text-xs text-muted">
                      Seller Rating:{' '}
                      <span className="font-medium text-ink">
                        {sellerRating > 0 ? `${sellerRating.toFixed(1)} / 5` : 'No ratings yet'}
                      </span>{' '}
                      ({sellerReviewCount} reviews)
                    </p>
                  </div>
                )}

                {activeTab === 'reviews' && (
                  <div>
                    {reviews.length === 0 ? (
                      <p className="text-sm text-muted">
                        No reviews for this listing yet. Reviews can be submitted after delivery.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <div
                            key={review._id}
                            className="max-w-3xl border border-border bg-surface p-5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-sand text-xs font-semibold uppercase text-brand">
                                  {(review.reviewer?.name || 'B').charAt(0)}
                                </span>
                                <div>
                                  <p className="text-sm font-medium text-ink">
                                    {review.reviewer?.name || 'Verified Buyer'}
                                  </p>
                                  <p className="text-[11px] text-muted">
                                    {formatDate(review.createdAt)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 text-brand">
                                {Array.from({ length: 5 }).map((_, idx) => (
                                  <FontAwesomeIcon
                                    key={idx}
                                    icon={faStar}
                                    className={cn(
                                      'h-3 w-3',
                                      idx < review.rating ? 'text-brand' : 'text-border-dark',
                                    )}
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="mt-3 text-sm leading-relaxed text-muted">
                              {review.comment}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
