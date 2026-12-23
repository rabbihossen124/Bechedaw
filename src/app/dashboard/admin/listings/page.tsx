'use client';

import {
  faCheck,
  faEye,
  faMagnifyingGlass,
  faSpinner,
  faStar as faStarSolid,
  faTrash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarOutline } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { CONDITION_OPTIONS } from '@/constants/site';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice, getConditionLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { IListing, IPaginationMeta } from '@/types';

export default function AdminListingsPage() {
  const [listings, setListings] = useState<IListing[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    label: string;
    action: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewListing, setPreviewListing] = useState<IListing | null>(null);
  const [previewImageIdx, setPreviewImageIdx] = useState(0);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        sort,
      });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (conditionFilter) params.set('condition', conditionFilter);

      const res = await apiRequest<IListing[]>(`/listings/admin?${params.toString()}`, {
        requireAuth: true,
      });
      setListings(res.data || []);
      setMeta(res.meta || { page, limit: 10, total: res.data?.length || 0, totalPages: 1 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, statusFilter, conditionFilter]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleToggleFeatured(listing: IListing) {
    try {
      await apiRequest(`/listings/${listing._id}/feature`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ isFeatured: !listing.isFeatured }),
      });
      toast.success(listing.isFeatured ? 'Removed from featured.' : 'Marked as featured.');
      await loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update featured status.');
    }
  }

  async function handleUpdateStatus(listingId: string, status: 'approved' | 'rejected') {
    try {
      await apiRequest(`/listings/${listingId}/status`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status }),
      });
      toast.success(`Listing ${status}.`);
      await loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update listing status.');
    }
  }

  async function executeConfirm() {
    if (!confirmState) return;
    setBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Listings"
      subtitle="Approve or reject listings, feature top items, and remove violations"
    >
      <div className="mb-5 flex flex-wrap items-center gap-3 border border-border bg-surface p-4">
        <form
          onSubmit={handleSearch}
          className="flex w-full max-w-xs border border-border focus-within:border-brand"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search listings..."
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
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="active">Active</option>
          <option value="rejected">Rejected</option>
          <option value="sold">Sold</option>
        </select>

        <select
          value={conditionFilter}
          onChange={(e) => {
            setConditionFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          <option value="">All Conditions</option>
          {CONDITION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="price_asc">Price Low–High</option>
          <option value="price_desc">Price High–Low</option>
          <option value="views">Most Viewed</option>
        </select>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        </div>
      ) : listings.length === 0 ? (
        <EmptyState title="No listings found" description="Try adjusting your filters." />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {listings.map((item) => (
                  <tr key={item._id} className="hover:bg-surface-gray/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden border border-border bg-surface-gray">
                          {item.images?.[0] && (
                            <img
                              src={item.images[0]}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-[200px] truncate font-medium text-ink">{item.title}</p>
                          <p className="text-[11px] text-muted">
                            {item.category?.name || 'General'} • {getConditionLabel(item.condition)} •{' '}
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {item.seller?.businessName || item.seller?.name || 'Seller'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">{formatPrice(item.price)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={item.status !== 'approved' && item.status !== 'active'}
                        onClick={() => handleToggleFeatured(item)}
                        className={cn(
                          'inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-40',
                          item.isFeatured
                            ? 'border-brand bg-brand-soft text-brand'
                            : 'border-border text-muted hover:border-brand hover:text-brand',
                        )}
                      >
                        <FontAwesomeIcon
                          icon={item.isFeatured ? faStarSolid : faStarOutline}
                          className="h-3 w-3"
                        />
                        {item.isFeatured ? 'Featured' : 'Feature'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewListing(item);
                            setPreviewImageIdx(0);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center border border-border text-ink hover:border-brand hover:text-brand"
                          title="Inspect listing details"
                        >
                          <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                        </button>

                        {item.status !== 'approved' && item.status !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(item._id, 'approved')}
                            className="inline-flex h-8 w-8 items-center justify-center border border-green-200 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white"
                            title="Approve listing"
                          >
                            <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
                          </button>
                        )}

                        {item.status !== 'rejected' && item.status !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(item._id, 'rejected')}
                            className="inline-flex h-8 w-8 items-center justify-center border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-600 hover:text-white"
                            title="Reject listing"
                          >
                            <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: 'Remove Listing',
                              description: `Remove "${item.title}"? If orders exist, it will be archived safely to keep order history.`,
                              label: 'Remove',
                              action: async () => {
                                await apiRequest(`/listings/${item._id}`, {
                                  method: 'DELETE',
                                  requireAuth: true,
                                });
                                toast.success('Listing removed.');
                                await loadListings();
                              },
                            })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted hover:border-red-500 hover:text-red-600"
                          title="Remove listing"
                        >
                          <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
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
        open={Boolean(confirmState)}
        loading={busy}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.label || 'Confirm'}
        onConfirm={executeConfirm}
        onCancel={() => setConfirmState(null)}
      />

      {previewListing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-border bg-surface p-6">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
              <div>
                <h3 className="text-base font-medium text-ink">{previewListing.title}</h3>
                <p className="mt-0.5 text-xs text-muted">
                  Seller: {previewListing.seller?.businessName || previewListing.seller?.name || 'Seller'} ·{' '}
                  {formatDate(previewListing.createdAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewListing(null)}
                className="text-muted hover:text-ink"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {previewListing.images && previewListing.images.length > 0 && (
                <div className="space-y-2">
                  <div className="aspect-[16/10] w-full overflow-hidden border border-border bg-surface-gray">
                    <img
                      src={previewListing.images[previewImageIdx] || previewListing.images[0]}
                      alt={previewListing.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  {previewListing.images.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {previewListing.images.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setPreviewImageIdx(idx)}
                          className={cn(
                            'h-14 w-16 overflow-hidden border',
                            previewImageIdx === idx ? 'border-brand ring-1 ring-brand' : 'border-border',
                          )}
                        >
                          <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border border-border bg-surface-gray/40 p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="uppercase text-muted">Price</p>
                  <p className="mt-0.5 font-semibold text-brand">{formatPrice(previewListing.price)}</p>
                </div>
                <div>
                  <p className="uppercase text-muted">Category</p>
                  <p className="mt-0.5 font-medium text-ink">
                    {previewListing.category?.name || 'General'}
                  </p>
                </div>
                <div>
                  <p className="uppercase text-muted">Condition</p>
                  <p className="mt-0.5 font-medium text-ink">
                    {getConditionLabel(previewListing.condition)}
                  </p>
                </div>
                <div>
                  <p className="uppercase text-muted">Status</p>
                  <div className="mt-0.5">
                    <StatusBadge status={previewListing.status} />
                  </div>
                </div>
              </div>

              <div className="text-xs">
                <p className="font-medium uppercase tracking-wider text-muted">Location</p>
                <p className="mt-1 text-sm text-ink">{previewListing.location}</p>
              </div>

              <div className="text-xs">
                <p className="font-medium uppercase tracking-wider text-muted">Description</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                  {previewListing.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {previewListing.status !== 'approved' && previewListing.status !== 'sold' && (
                    <Button
                      size="sm"
                      onClick={async () => {
                        await handleUpdateStatus(previewListing._id, 'approved');
                        setPreviewListing(null);
                      }}
                    >
                      <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
                      Approve
                    </Button>
                  )}
                  {previewListing.status !== 'rejected' && previewListing.status !== 'sold' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await handleUpdateStatus(previewListing._id, 'rejected');
                        setPreviewListing(null);
                      }}
                    >
                      <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                      Reject
                    </Button>
                  )}
                </div>

                {(previewListing.status === 'approved' || previewListing.status === 'active') && (
                  <Link
                    href={`/listings/${previewListing._id}`}
                    className="text-xs font-medium uppercase tracking-wider text-brand hover:underline"
                  >
                    Open Public Page →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
