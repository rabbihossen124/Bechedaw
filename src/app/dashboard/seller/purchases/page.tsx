'use client';

import { faCheckCircle, faCreditCard, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { IOrder, IPaginationMeta } from '@/types';

export default function SellerPurchasesPage() {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [payingId, setPayingId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    order: IOrder;
    nextStatus: 'cancelled' | 'delivered';
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<IOrder[]>(`/orders/my-orders?page=${page}&limit=10`, {
        requireAuth: true,
      });
      setOrders(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load purchases.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadPurchases();
  }, [loadPurchases]);

  async function handlePayNow(orderId: string) {
    setPayingId(orderId);
    try {
      const res = await apiRequest<{ url?: string; sessionId: string }>(
        '/payments/create-checkout-session',
        {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify({ orderId }),
        },
      );
      if (!res.data?.url) {
        throw new Error('Stripe checkout URL was not returned.');
      }
      window.location.href = res.data.url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not initiate payment.');
      setPayingId(null);
    }
  }

  async function handleConfirmStatus() {
    if (!confirmState) return;
    setUpdating(true);
    try {
      await apiRequest(`/orders/${confirmState.order._id}/status`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status: confirmState.nextStatus }),
      });
      toast.success(
        confirmState.nextStatus === 'cancelled'
          ? 'Order cancelled.'
          : 'Order marked as delivered.',
      );
      setConfirmState(null);
      await loadPurchases();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update order status.');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <DashboardShell
      role="seller"
      title="My Purchases"
      subtitle="Track items you have bought from other sellers"
    >
      {loading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading purchases...</p>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No purchases yet"
          description="Items you buy from other sellers on Bechedaw.com will appear here."
          actionLabel="Browse Listings"
          actionHref="/listings"
        />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => {
                  const canPay =
                    order.status === 'pending' &&
                    (order.paymentStatus === 'unpaid' || order.paymentStatus === 'failed');
                  const canCancel = order.status === 'pending' && order.paymentStatus !== 'paid';
                  const canDeliver = order.status === 'shipped';

                  return (
                    <tr key={order._id} className="hover:bg-surface-gray/30">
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
                            {order.listing?._id ? (
                              <Link
                                href={`/listings/${order.listing._id}`}
                                className="max-w-[190px] truncate font-medium text-ink hover:text-brand"
                              >
                                {order.listing.title || 'Listing'}
                              </Link>
                            ) : (
                              <p className="max-w-[190px] truncate font-medium text-ink">
                                {order.listing?.title || 'Listing'}
                              </p>
                            )}
                            <p className="font-mono text-[10px] text-muted">
                              #{order._id.slice(-8).toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-ink-soft">
                        {order.seller?.businessName || order.seller?.name || 'Seller'}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-ink">
                        {formatPrice(order.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3.5 text-muted">{formatDate(order.createdAt)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {canPay && (
                            <button
                              type="button"
                              disabled={payingId === order._id}
                              onClick={() => handlePayNow(order._id)}
                              className="inline-flex items-center gap-1 rounded-[2px] bg-brand px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-brand-hover disabled:opacity-50"
                            >
                              {payingId === order._id ? (
                                <FontAwesomeIcon icon={faSpinner} className="h-3 w-3 animate-spin" />
                              ) : (
                                <FontAwesomeIcon icon={faCreditCard} className="h-3 w-3" />
                              )}
                              Pay
                            </button>
                          )}
                          {canDeliver && (
                            <button
                              type="button"
                              onClick={() => setConfirmState({ order, nextStatus: 'delivered' })}
                              className="inline-flex items-center gap-1 rounded-[2px] border border-brand px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-brand hover:bg-brand hover:text-white"
                            >
                              <FontAwesomeIcon icon={faCheckCircle} className="h-3 w-3" />
                              Delivered
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setConfirmState({ order, nextStatus: 'cancelled' })}
                              className="rounded-[2px] border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-red-500 hover:text-red-600"
                            >
                              Cancel
                            </button>
                          )}
                          {!canPay && !canCancel && !canDeliver && (
                            <span className="text-[11px] text-muted">—</span>
                          )}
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
        open={Boolean(confirmState)}
        loading={updating}
        title={confirmState?.nextStatus === 'cancelled' ? 'Cancel Order?' : 'Confirm Delivery?'}
        description={
          confirmState?.nextStatus === 'cancelled'
            ? 'Cancel this unpaid pending order?'
            : 'Confirm that you have received this item in good condition.'
        }
        confirmLabel={confirmState?.nextStatus === 'cancelled' ? 'Cancel Order' : 'Mark Delivered'}
        onConfirm={handleConfirmStatus}
        onCancel={() => setConfirmState(null)}
      />
    </DashboardShell>
  );
}
