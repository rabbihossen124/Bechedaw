'use client';

import { faSpinner, faStar } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IPaginationMeta, IReview } from '@/types';

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<IReview[]>(`/reviews/my-reviews?page=${page}&limit=10`, {
        requireAuth: true,
      });
      setReviews(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  return (
    <DashboardShell
      role="user"
      title="My Reviews"
      subtitle="Reviews you have posted for delivered orders"
    >
      {loading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading reviews...</p>
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Once an order is marked delivered, you can rate the product and seller from the order details page."
          actionLabel="View My Orders"
          actionHref="/dashboard/user/orders"
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article
              key={review._id}
              className="flex flex-col gap-4 border border-border bg-surface p-5 sm:flex-row sm:items-start"
            >
              {review.listing?.images?.[0] ? (
                <img
                  src={review.listing.images[0]}
                  alt={review.listing.title || 'Reviewed listing'}
                  className="h-20 w-24 shrink-0 border border-border object-cover"
                />
              ) : (
                <div className="h-20 w-24 shrink-0 border border-border bg-surface-gray" />
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    {review.listing?._id ? (
                      <Link
                        href={`/listings/${review.listing._id}`}
                        className="text-sm font-medium text-ink hover:text-brand"
                      >
                        {review.listing.title || 'Listing'}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-ink">
                        {review.listing?.title || 'Listing'}
                      </p>
                    )}
                    <p className="text-xs text-muted">
                      Seller: {review.seller?.businessName || review.seller?.name || 'Seller'}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <FontAwesomeIcon
                          key={star}
                          icon={faStar}
                          className={cn(
                            'h-3.5 w-3.5',
                            star <= review.rating ? 'text-brand' : 'text-border-dark',
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-[11px] text-muted">{formatDate(review.createdAt)}</p>
                  </div>
                </div>

                <p className="text-sm text-ink-soft">{review.comment}</p>

                <div className="pt-1">
                  <Link
                    href={`/dashboard/user/orders/${review.orderId}`}
                    className="text-[11px] font-medium uppercase tracking-wider text-brand hover:text-brand-hover"
                  >
                    View Order →
                  </Link>
                </div>
              </div>
            </article>
          ))}

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border border-border bg-surface px-4 py-3">
              <p className="text-xs text-muted">
                Page {meta.page} of {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-[2px] border border-border px-3 py-1.5 text-xs font-medium text-ink hover:border-brand disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="rounded-[2px] border border-border px-3 py-1.5 text-xs font-medium text-ink hover:border-brand disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
