'use client';

import { faSpinner, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { IListing } from '@/types';

export default function UserWishlistPage() {
  const [items, setItems] = useState<IListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<IListing[]>('/users/me/wishlist', {
        requireAuth: true,
      });
      setItems(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load wishlist.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function handleRemove(listingId: string) {
    setRemovingId(listingId);
    try {
      await apiRequest(`/users/me/wishlist/${listingId}`, {
        method: 'POST',
        requireAuth: true,
      });
      setItems((prev) => prev.filter((item) => item._id !== listingId));
      toast.success('Removed from wishlist.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove item.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <DashboardShell
      role="user"
      title="Wishlist"
      subtitle="Saved pre-owned listings you want to revisit"
    >
      {loading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading wishlist...</p>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save listings you like while browsing so you can compare and purchase them later."
          actionLabel="Browse Listings"
          actionHref="/listings"
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div
              key={item._id}
              className="flex flex-col border border-border bg-surface transition-colors hover:border-border-dark"
            >
              <Link
                href={`/listings/${item._id}`}
                className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-gray"
              >
                {item.images?.[0] ? (
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                    No Image
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <ConditionBadge condition={item.condition} />
                  <span className="truncate text-[11px] text-muted">{item.location}</span>
                </div>

                <Link
                  href={`/listings/${item._id}`}
                  className="line-clamp-2 text-sm font-medium text-ink hover:text-brand"
                >
                  {item.title}
                </Link>

                <p className="mt-2 text-base font-semibold text-brand">
                  {formatPrice(item.price)}
                </p>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                  <Link
                    href={`/listings/${item._id}`}
                    className="text-xs font-medium uppercase tracking-wider text-ink hover:text-brand"
                  >
                    View Details
                  </Link>
                  <button
                    type="button"
                    disabled={removingId === item._id}
                    onClick={() => handleRemove(item._id)}
                    aria-label="Remove from wishlist"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-red-600 disabled:opacity-50"
                  >
                    {removingId === item._id ? (
                      <FontAwesomeIcon icon={faSpinner} className="h-3 w-3 animate-spin" />
                    ) : (
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                    )}
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
