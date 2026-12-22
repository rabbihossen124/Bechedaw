'use client';

import {
  faArrowLeft,
  faCheckCircle,
  faCreditCard,
  faPrint,
  faSpinner,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IOrder, OrderStatus } from '@/types';

const TIMELINE_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export default function UserOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;

  const [order, setOrder] = useState<IOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [paying, setPaying] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'cancel' | 'deliver' | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<IOrder>(`/orders/${orderId}`, {
        requireAuth: true,
      });
      if (res.data) {
        setOrder(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  async function handlePayNow() {
    if (!order) return;
    setPaying(true);
    try {
      const res = await apiRequest<{ url?: string; sessionId: string }>(
        '/payments/create-checkout-session',
        {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify({ orderId: order._id }),
        },
      );
      if (!res.data?.url) {
        throw new Error('Stripe checkout URL was not returned.');
      }
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not initiate payment.');
      setPaying(false);
    }
  }

  async function handleConfirmStatusChange() {
    if (!order || !confirmAction) return;
    const nextStatus = confirmAction === 'cancel' ? 'cancelled' : 'delivered';
    setUpdatingStatus(true);
    try {
      await apiRequest(`/orders/${order._id}/status`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(
        nextStatus === 'cancelled'
          ? 'Order cancelled successfully.'
          : 'Order marked as delivered.',
      );
      setConfirmAction(null);
      await loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update order status.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleSubmitReview(event: FormEvent) {
    event.preventDefault();
    if (!order) return;
    if (comment.trim().length < 3) {
      toast.error('Review comment must be at least 3 characters.');
      return;
    }

    setSubmittingReview(true);
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          orderId: order._id,
          rating,
          comment: comment.trim(),
        }),
      });
      toast.success('Thank you! Your review has been submitted.');
      setComment('');
      await loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  }

  const currentStepIndex = order
    ? TIMELINE_STEPS.findIndex((step) => step.key === order.status)
    : -1;
  const isTerminalNegative = order?.status === 'cancelled' || order?.status === 'refunded';
  const canPay =
    order?.status === 'pending' &&
    (order.paymentStatus === 'unpaid' || order.paymentStatus === 'failed');
  const canCancel = order?.status === 'pending' && order.paymentStatus !== 'paid';
  const canMarkDelivered = order?.status === 'shipped';
  const canReview = order?.status === 'delivered' && !order.hasReview;

  return (
    <DashboardShell
      role="user"
      title="Order Details"
      subtitle={order ? `Order #${order._id.slice(-8).toUpperCase()}` : 'View order progress'}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/dashboard/user/orders"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted hover:text-brand"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
          Back to My Orders
        </Link>
        {order && (
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <FontAwesomeIcon icon={faPrint} className="h-3.5 w-3.5" />
            Print Receipt
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading order details...</p>
        </div>
      ) : error || !order ? (
        <EmptyState
          title="Order not found"
          description={error || 'Unable to load this order.'}
          actionLabel="My Orders"
          actionHref="/dashboard/user/orders"
        />
      ) : (
        <div className="space-y-6">
          <div className="border border-border bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted">Bechedaw.com Receipt</p>
                <h2 className="mt-1 font-mono text-base font-semibold text-ink">
                  #{order._id.toUpperCase()}
                </h2>
                <p className="mt-0.5 text-xs text-muted">Placed on {formatDate(order.createdAt)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={order.paymentStatus} />
                <StatusBadge status={order.status} />
              </div>
            </div>

            {isTerminalNegative ? (
              <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                This order has been <strong className="uppercase">{order.status}</strong>.
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {TIMELINE_STEPS.map((step, index) => {
                  const completed = currentStepIndex >= index;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold',
                          completed
                            ? 'border-brand bg-brand text-white'
                            : 'border-border bg-surface-gray text-muted',
                        )}
                      >
                        {completed ? (
                          <FontAwesomeIcon icon={faCheckCircle} className="h-4 w-4" />
                        ) : (
                          index + 1
                        )}
                      </div>
                      <p
                        className={cn(
                          'mt-2 text-xs font-medium',
                          completed ? 'text-ink' : 'text-muted',
                        )}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {(canPay || canCancel || canMarkDelivered) && (
              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5 print:hidden">
                {canPay && (
                  <Button type="button" onClick={handlePayNow} disabled={paying}>
                    {paying ? (
                      <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FontAwesomeIcon icon={faCreditCard} className="h-3.5 w-3.5" />
                    )}
                    {paying ? 'Redirecting...' : 'Pay Now'}
                  </Button>
                )}
                {canMarkDelivered && (
                  <Button type="button" onClick={() => setConfirmAction('deliver')}>
                    <FontAwesomeIcon icon={faCheckCircle} className="h-3.5 w-3.5" />
                    Mark as Delivered
                  </Button>
                )}
                {canCancel && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmAction('cancel')}
                  >
                    Cancel Order
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="border border-border bg-surface p-6 lg:col-span-2">
              <h3 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
                Ordered Item
              </h3>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                {order.listing?.images?.[0] ? (
                  <img
                    src={order.listing.images[0]}
                    alt={order.listing.title || 'Ordered listing'}
                    className="h-24 w-28 shrink-0 border border-border object-cover"
                  />
                ) : (
                  <div className="h-24 w-28 shrink-0 border border-border bg-surface-gray" />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-base font-medium text-ink">
                    {order.listing?.title || 'Listing'}
                  </p>
                  {order.listing?.condition && (
                    <p className="text-xs capitalize text-muted">
                      Condition: {order.listing.condition.replace('-', ' ')}
                    </p>
                  )}
                  {order.listing?.location && (
                    <p className="text-xs text-muted">Location: {order.listing.location}</p>
                  )}
                  {order.listing?._id && (
                    <Link
                      href={`/listings/${order.listing._id}`}
                      className="inline-block pt-1 text-xs font-medium uppercase tracking-wider text-brand hover:text-brand-hover print:hidden"
                    >
                      View Listing →
                    </Link>
                  )}
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-[11px] uppercase tracking-wider text-muted">Total</p>
                  <p className="text-lg font-semibold text-ink">{formatPrice(order.amount)}</p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Shipping Address
                  </p>
                  <p className="mt-1 text-sm text-ink">{order.shippingAddress}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    Seller Information
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {order.seller?.businessName || order.seller?.name || 'Seller'}
                  </p>
                  {order.seller?.email && (
                    <p className="text-xs text-muted">{order.seller.email}</p>
                  )}
                  {order.seller?.phone && (
                    <p className="text-xs text-muted">{order.seller.phone}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="border border-border bg-surface p-6">
              <h3 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
                Payment Summary
              </h3>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Order Amount</dt>
                  <dd className="font-medium text-ink">{formatPrice(order.amount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Payment Status</dt>
                  <dd>
                    <StatusBadge status={order.paymentStatus} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted">Method</dt>
                  <dd className="capitalize text-ink">{order.payment?.method || 'Stripe'}</dd>
                </div>
                {order.payment?.transactionId && (
                  <div className="border-t border-border pt-3">
                    <dt className="text-muted">Transaction ID</dt>
                    <dd className="mt-1 break-all font-mono text-[11px] text-ink">
                      {order.payment.transactionId}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {canReview && (
            <div className="border border-border bg-surface p-6 print:hidden">
              <h3 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
                Leave a Review
              </h3>
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink">
                    Rating
                  </p>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Rate ${value} star${value === 1 ? '' : 's'}`}
                        onClick={() => setRating(value)}
                        className="p-1"
                      >
                        <FontAwesomeIcon
                          icon={faStar}
                          className={cn(
                            'h-5 w-5 transition-colors',
                            value <= rating ? 'text-brand' : 'text-border-dark',
                          )}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-medium text-muted">{rating} / 5</span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="review-comment"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                  >
                    Your Comment
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with the product and seller..."
                    className="w-full rounded-[2px] border border-border p-3 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
                <Button type="submit" disabled={submittingReview}>
                  {submittingReview && (
                    <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </Button>
              </form>
            </div>
          )}

          {order.hasReview && (
            <div className="border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-700 print:hidden">
              You have already submitted a review for this order.{' '}
              <Link href="/dashboard/user/reviews" className="font-medium underline">
                View My Reviews
              </Link>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'cancel' ? 'Cancel Order?' : 'Confirm Delivery?'}
        description={
          confirmAction === 'cancel'
            ? 'Are you sure you want to cancel this unpaid order?'
            : 'Confirm that you have received this item in good condition. You will be able to leave a review afterward.'
        }
        confirmLabel={confirmAction === 'cancel' ? 'Cancel Order' : 'Mark Delivered'}
        loading={updatingStatus}
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setConfirmAction(null)}
      />
    </DashboardShell>
  );
}
