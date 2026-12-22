'use client';

import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { IOrder, IPaginationMeta } from '@/types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'refunded', label: 'Refunded' },
];

const PAYMENT_OPTIONS = [
  { value: '', label: 'All Payments' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

export default function UserOrdersPage() {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (status) params.set('status', status);
      if (paymentStatus) params.set('paymentStatus', paymentStatus);

      const res = await apiRequest<IOrder[]>(`/orders/my-orders?${params.toString()}`, {
        requireAuth: true,
      });
      setOrders(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [page, status, paymentStatus]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <DashboardShell
      role="user"
      title="My Orders"
      subtitle="View order status, complete pending payments, and track deliveries"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {meta.total} order{meta.total === 1 ? '' : 's'} found
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by order status"
              className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
            >
              {PAYMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            <p className="text-xs uppercase tracking-wider text-muted">Loading orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description={
              status || paymentStatus
                ? 'No orders match the selected filters.'
                : 'You have not placed any orders yet.'
            }
            actionLabel="Browse Listings"
            actionHref="/listings"
          />
        ) : (
          <div className="border border-border bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-gray/50 text-[11px] uppercase tracking-wider text-muted">
                    <th className="px-4 py-3 font-medium">Listing</th>
                    <th className="px-4 py-3 font-medium">Seller</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Payment</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => (
                    <tr key={order._id} className="hover:bg-surface-gray/25">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {order.listing?.images?.[0] ? (
                            <img
                              src={order.listing.images[0]}
                              alt={order.listing.title || 'Listing'}
                              className="h-11 w-11 shrink-0 border border-border object-cover"
                            />
                          ) : (
                            <div className="h-11 w-11 shrink-0 border border-border bg-surface-gray" />
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[200px] truncate text-xs font-medium text-ink">
                              {order.listing?.title || 'Listing'}
                            </p>
                            <p className="font-mono text-[10px] text-muted">
                              #{order._id.slice(-8).toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-soft">
                        {order.seller?.businessName || order.seller?.name || 'Seller'}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-ink">
                        {formatPrice(order.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/dashboard/user/orders/${order._id}`}
                          className="inline-flex items-center rounded-[2px] border border-border-dark px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3">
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
      </div>
    </DashboardShell>
  );
}
