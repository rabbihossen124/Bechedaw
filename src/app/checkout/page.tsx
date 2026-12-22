'use client';

import {
  faArrowLeft,
  faLock,
  faShieldHalved,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ProtectedRoute, type SessionUser } from '@/components/auth/ProtectedRoute';
import { Button } from '@/components/ui/Button';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageBanner } from '@/components/ui/PageBanner';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { formatPrice } from '@/lib/format';
import type { IListing, IOrder, IUser } from '@/types';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listingId') || '';
  const orderId = searchParams.get('orderId') || '';
  const { data: session } = useSession();
  const currentUser = session?.user as SessionUser | undefined;

  const [listing, setListing] = useState<IListing | null>(null);
  const [existingOrder, setExistingOrder] = useState<IOrder | null>(null);
  const [shippingAddress, setShippingAddress] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCheckoutData() {
      if (!listingId && !orderId) {
        setError('No listing or order selected for checkout.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        if (orderId) {
          const orderRes = await apiRequest<IOrder>(`/orders/${orderId}`, { requireAuth: true });
          if (!active) return;
          if (!orderRes.data) {
            setError('Order not found.');
            return;
          }
          setExistingOrder(orderRes.data);
          setShippingAddress(orderRes.data.shippingAddress || '');
        } else if (listingId) {
          const [listingRes, profileRes] = await Promise.all([
            apiRequest<IListing>(`/listings/${listingId}`),
            apiRequest<IUser>('/users/me', { requireAuth: true }).catch(() => null),
          ]);
          if (!active) return;
          if (!listingRes.data) {
            setError('Listing not found.');
            return;
          }
          setListing(listingRes.data);
          if (profileRes?.data?.address) {
            setShippingAddress(profileRes.data.address);
          }
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load checkout details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCheckoutData();
    return () => {
      active = false;
    };
  }, [listingId, orderId]);

  async function handleCheckoutSubmit(event: FormEvent) {
    event.preventDefault();

    const trimmedAddress = shippingAddress.trim();
    if (!existingOrder && trimmedAddress.length < 5) {
      toast.error('Please enter a complete shipping address (at least 5 characters).');
      return;
    }

    setSubmitting(true);
    try {
      let targetOrderId = existingOrder?._id || '';

      if (!targetOrderId) {
        if (!listing) {
          throw new Error('Listing information is missing.');
        }
        const orderRes = await apiRequest<IOrder>('/orders', {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify({
            listingId: listing._id,
            shippingAddress: trimmedAddress,
          }),
        });
        if (!orderRes.data?._id) {
          throw new Error('Could not create order.');
        }
        targetOrderId = orderRes.data._id;
      }

      const paymentRes = await apiRequest<{ url?: string; sessionId: string }>(
        '/payments/create-checkout-session',
        {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify({ orderId: targetOrderId }),
        },
      );

      if (!paymentRes.data?.url) {
        throw new Error('Stripe checkout URL was not returned.');
      }

      window.location.href = paymentRes.data.url;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to start payment session.';
      toast.error(message);
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 border border-border bg-surface">
        <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        <p className="text-xs uppercase tracking-wider text-muted">Preparing checkout...</p>
      </div>
    );
  }

  if (error || (!listing && !existingOrder)) {
    return (
      <EmptyState
        title="Checkout unavailable"
        description={error || 'Please select a valid listing to purchase.'}
        actionLabel="Browse Listings"
        actionHref="/listings"
      />
    );
  }

  const isListingOwner = Boolean(
    listing && currentUser && listing.sellerId === currentUser.id,
  );
  const isSold = Boolean(listing && listing.status === 'sold');
  const isOrderAlreadyPaid = Boolean(existingOrder && existingOrder.paymentStatus === 'paid');
  const isOrderCancelled = Boolean(
    existingOrder &&
      (existingOrder.status === 'cancelled' || existingOrder.status === 'refunded'),
  );

  if (isListingOwner || isSold || isOrderAlreadyPaid || isOrderCancelled) {
    return (
      <EmptyState
        title={
          isListingOwner
            ? 'You cannot buy your own listing'
            : isSold
              ? 'This item has already been sold'
              : isOrderAlreadyPaid
                ? 'This order is already paid'
                : 'This order cannot be paid'
        }
        description="Please browse other available listings on the marketplace."
        actionLabel="Browse Listings"
        actionHref="/listings"
      />
    );
  }

  const summaryTitle = listing?.title || existingOrder?.listing?.title || 'Marketplace Order';
  const summaryImage = listing?.images?.[0] || existingOrder?.listing?.images?.[0] || '';
  const summaryCondition = listing?.condition || existingOrder?.listing?.condition;
  const summaryAmount = listing?.price ?? existingOrder?.amount ?? 0;
  const summarySeller =
    listing?.seller?.businessName ||
    listing?.seller?.name ||
    existingOrder?.seller?.businessName ||
    existingOrder?.seller?.name ||
    'Verified Seller';

  return (
    <form onSubmit={handleCheckoutSubmit} className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="border border-border bg-surface p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
            <h2 className="text-lg font-medium text-ink">Shipping Details</h2>
            <Link
              href={listing ? `/listings/${listing._id}` : '/dashboard/user/orders'}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted transition-colors hover:text-brand"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
              Back
            </Link>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Buyer Name
                </label>
                <input
                  type="text"
                  readOnly
                  value={currentUser?.name || ''}
                  className="h-11 w-full rounded-[2px] border border-border bg-surface-gray/70 px-3.5 text-sm text-ink-soft outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Email Address
                </label>
                <input
                  type="email"
                  readOnly
                  value={currentUser?.email || ''}
                  className="h-11 w-full rounded-[2px] border border-border bg-surface-gray/70 px-3.5 text-sm text-ink-soft outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="shipping-address"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Full Shipping Address *
              </label>
              <textarea
                id="shipping-address"
                rows={4}
                required
                readOnly={Boolean(existingOrder)}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="House, Road, Area, City, Phone number for delivery..."
                className="w-full rounded-[2px] border border-border bg-surface p-3.5 text-sm text-ink outline-none transition-colors focus:border-brand read-only:bg-surface-gray/70"
              />
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 border border-border bg-surface-gray/50 p-4 text-xs text-muted">
          <FontAwesomeIcon icon={faShieldHalved} className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          <p>
            The final price is always verified from our database on the server. After completing
            your payment on Stripe&apos;s secure checkout page, you will be redirected back for
            instant verification.
          </p>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="border border-border bg-surface p-6 sm:p-8">
          <h2 className="border-b border-border pb-4 text-lg font-medium text-ink">
            Order Summary
          </h2>

          <div className="mt-5 flex gap-4 border-b border-border pb-5">
            <div className="h-20 w-24 shrink-0 overflow-hidden border border-border bg-surface-gray">
              {summaryImage ? (
                <img
                  src={summaryImage}
                  alt={summaryTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[10px] uppercase text-muted-light">
                  No Image
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 text-sm font-medium text-ink">{summaryTitle}</h3>
              <p className="mt-1 text-xs text-muted">Seller: {summarySeller}</p>
              {summaryCondition && (
                <div className="mt-2">
                  <ConditionBadge condition={summaryCondition} />
                </div>
              )}
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-muted">
              <dt>Item Price</dt>
              <dd className="text-ink">{formatPrice(summaryAmount)}</dd>
            </div>
            <div className="flex items-center justify-between text-muted">
              <dt>Payment Method</dt>
              <dd className="text-ink">Stripe (Card)</dd>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-base font-semibold text-ink">
              <dt>Total Payable</dt>
              <dd className="text-brand">{formatPrice(summaryAmount)}</dd>
            </div>
          </dl>

          <Button type="submit" size="lg" disabled={submitting} className="mt-6 w-full">
            {submitting ? (
              <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FontAwesomeIcon icon={faLock} className="h-3.5 w-3.5" />
            )}
            {submitting ? 'Redirecting to Stripe...' : 'Proceed to Payment'}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  return (
    <div>
      <PageBanner
        title="Checkout"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Checkout' }]}
      />
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <ProtectedRoute>
          <Suspense
            fallback={
              <div className="h-72 animate-pulse border border-border bg-surface-gray" />
            }
          >
            <CheckoutContent />
          </Suspense>
        </ProtectedRoute>
      </section>
    </div>
  );
}
