'use client';

import {
  faMagnifyingGlass,
  faSpinner,
  faStar,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IPaginationMeta, IReview } from '@/types';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<IReview | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search) params.set('search', search);
      if (ratingFilter) params.set('rating', ratingFilter);

      const res = await apiRequest<IReview[]>(`/reviews/admin?${params.toString()}`, {
        requireAuth: true,
      });
      setReviews(res.data || []);
      setMeta(res.meta || { page, limit: 10, total: res.data?.length || 0, totalPages: 1 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [page, search, ratingFilter]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/reviews/${deleteTarget._id}`, {
        method: 'DELETE',
        requireAuth: true,
      });
      toast.success('Review removed successfully.');
      setDeleteTarget(null);
      await loadReviews();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove review.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Reviews"
      subtitle="Moderate buyer reviews and remove abusive or fraudulent feedback"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-4">
        <form
          onSubmit={handleSearch}
          className="flex w-full max-w-md border border-border focus-within:border-brand"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search comment, reviewer, seller, or listing..."
            className="h-9 min-w-0 flex-1 bg-transparent px-3 text-xs text-ink outline-none"
          />
          <button
            type="submit"
            className="flex h-9 w-9 items-center justify-center bg-brand text-white"
          >
            <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" />
          </button>
        </form>

        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((star) => (
            <option key={star} value={String(star)}>
              {star} Star{star > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews found"
          description="Submitted buyer reviews will appear here for moderation."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review._id}
              className="flex flex-wrap items-start justify-between gap-4 border border-border bg-surface p-5"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <FontAwesomeIcon
                        key={idx}
                        icon={faStar}
                        className={cn(
                          'h-3.5 w-3.5',
                          idx < review.rating ? 'text-brand' : 'text-border-dark',
                        )}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-ink">
                    {review.reviewer?.name || 'Buyer'}
                  </span>
                  <span className="text-xs text-muted">→</span>
                  <span className="text-xs text-muted">
                    Seller: {review.seller?.businessName || review.seller?.name || 'Seller'}
                  </span>
                  <span className="text-[11px] text-muted">
                    • {formatDate(review.createdAt)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-ink-soft">{review.comment}</p>
                {review.listing?.title && (
                  <p className="text-xs text-muted">Listing: {review.listing.title}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDeleteTarget(review)}
                className="inline-flex items-center gap-1.5 border border-border px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-red-500 hover:text-red-600"
              >
                <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                Remove
              </button>
            </div>
          ))}

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border border-border bg-surface px-4 py-3 text-xs">
              <span className="text-muted">
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Prev
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Remove Review"
        description="Are you sure you want to permanently remove this review?"
        confirmLabel="Remove Review"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
