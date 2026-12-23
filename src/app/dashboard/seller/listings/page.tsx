'use client';

import {
  faEye,
  faPenToSquare,
  faPlus,
  faSpinner,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { SellerApprovalGate } from '@/components/seller/SellerApprovalGate';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { IListing, IPaginationMeta } from '@/types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'sold', label: 'Sold' },
  { value: 'rejected', label: 'Rejected' },
];

function SellerListingsContent() {
  const [listings, setListings] = useState<IListing[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<IListing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (status) params.set('status', status);

      const res = await apiRequest<IListing[]>(`/listings/my-listings?${params.toString()}`, {
        requireAuth: true,
      });
      setListings(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load listings.');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/listings/${deleteTarget._id}`, {
        method: 'DELETE',
        requireAuth: true,
      });
      toast.success('Listing deleted successfully.');
      setDeleteTarget(null);
      await loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete listing.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {meta.total} listing{meta.total === 1 ? '' : 's'}
          </p>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter listings by status"
            className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <Link
          href="/dashboard/seller/listings/create"
          className="inline-flex items-center gap-2 rounded-[2px] bg-brand px-4 py-2 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
        >
          <FontAwesomeIcon icon={faPlus} className="h-3 w-3" />
          Create Listing
        </Link>
      </div>

      {loading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading listings...</p>
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings found"
          description={
            status
              ? 'No listings match the selected status.'
              : 'Create your first pre-owned listing to start selling.'
          }
          actionLabel="Create Listing"
          actionHref="/dashboard/seller/listings/create"
        />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Views</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {listings.map((item) => {
                  const isLive = item.status === 'approved' || item.status === 'active';
                  return (
                    <tr key={item._id} className="hover:bg-surface-gray/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {item.images?.[0] ? (
                            <img
                              src={item.images[0]}
                              alt={item.title}
                              className="h-11 w-11 shrink-0 border border-border object-cover"
                            />
                          ) : (
                            <div className="h-11 w-11 shrink-0 border border-border bg-surface-gray" />
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[200px] truncate font-medium text-ink">
                              {item.title}
                            </p>
                            <p className="capitalize text-[11px] text-muted">
                              {item.condition.replace('-', ' ')} · {item.location}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {item.category?.name || 'Uncategorized'}
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">
                        {formatPrice(item.price)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink">
                        {item.stock ?? (item.status === 'sold' ? 0 : 1)}
                      </td>
                      <td className="px-4 py-3 text-muted">{item.views || 0}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-muted">{formatDate(item.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {isLive && (
                            <Link
                              href={`/listings/${item._id}`}
                              className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-brand hover:text-brand"
                            >
                              <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                              View
                            </Link>
                          )}
                          <Link
                            href={`/dashboard/seller/listings/${item._id}/edit`}
                            className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-brand hover:text-brand"
                          >
                            <FontAwesomeIcon icon={faPenToSquare} className="h-3 w-3" />
                            {item.status === 'sold' ? 'Restock' : 'Edit'}
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-red-500 hover:text-red-600"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
              <span className="text-muted">
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-[2px] border border-border px-3 py-1.5 font-medium text-ink hover:border-brand disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="rounded-[2px] border border-border px-3 py-1.5 font-medium text-ink hover:border-brand disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Delete Listing"
        description={`Delete "${deleteTarget?.title || 'this listing'}"? Listings with existing orders will be archived safely.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function SellerListingsPage() {
  return (
    <DashboardShell
      role="seller"
      title="My Listings"
      subtitle="Manage, edit, and track the approval status of your products"
    >
      <SellerApprovalGate>
        <SellerListingsContent />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
