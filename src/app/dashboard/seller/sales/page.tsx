'use client';

import { faCheckCircle, faEye, faSpinner, faTruck, faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { SellerApprovalGate } from '@/components/seller/SellerApprovalGate';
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

function SellerSalesContent() {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [confirmState, setConfirmState] = useState<{
    order: IOrder;
    nextStatus: 'shipped' | 'delivered';
  } | null>(null);
  const [updating, setUpdating] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
      });
      if (status) params.set('status', status);

      const res = await apiRequest<IOrder[]>(`/orders/my-sales?${params.toString()}`, {
        requireAuth: true,
      });
      setOrders(res.data || []);
      if (res.meta) setMeta(res.meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sales orders.');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    loadSales();
  }, [loadSales]);

  async function handleConfirmUpdate() {
    if (!confirmState) return;
    setUpdating(true);
    try {
      await apiRequest(`/orders/${confirmState.order._id}/status`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status: confirmState.nextStatus }),
      });
      toast.success(`Order marked as ${confirmState.nextStatus}.`);
      setConfirmState(null);
      await loadSales();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update order status.');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">
          {meta.total} sale{meta.total === 1 ? '' : 's'} found
        </p>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter sales by order status"
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading sales...</p>
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No sales found"
          description={
            status
              ? 'No sales orders match the selected filter.'
              : 'Orders placed on your approved listings will appear here.'
          }
        />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Buyer &amp; Address</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-surface-gray/30">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {order.listing?.images?.[0] ? (
                          <img
                            src={order.listing.images[0]}
                            alt={order.listing.title || 'Item'}
                            className="h-11 w-11 shrink-0 border border-border object-cover"
                          />
                        ) : (
                          <div className="h-11 w-11 shrink-0 border border-border bg-surface-gray" />
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[190px] truncate font-medium text-ink">
                            {order.listing?.title || 'Listing'}
                          </p>
                          <p className="font-mono text-[10px] text-muted">
                            #{order._id.slice(-8).toUpperCase()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{order.buyer?.name || 'Buyer'}</p>
                      <p className="text-[11px] text-muted">{order.buyer?.email || ''}</p>
                      <p className="mt-0.5 max-w-[200px] truncate text-[11px] text-ink-soft">
                        {order.shippingAddress}
                      </p>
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
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 rounded-[2px] border border-border px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand"
                        >
                          <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                          Details
                        </button>
                        {order.status === 'confirmed' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmState({ order, nextStatus: 'shipped' })}
                            className="inline-flex items-center gap-1.5 rounded-[2px] bg-brand px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-white hover:bg-brand-hover"
                          >
                            <FontAwesomeIcon icon={faTruck} className="h-3 w-3" />
                            Mark Shipped
                          </button>
                        ) : order.status === 'shipped' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmState({ order, nextStatus: 'delivered' })}
                            className="inline-flex items-center gap-1.5 rounded-[2px] border border-brand px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-brand hover:bg-brand hover:text-white"
                          >
                            <FontAwesomeIcon icon={faCheckCircle} className="h-3 w-3" />
                            Mark Delivered
                          </button>
                        ) : null}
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
        title={
          confirmState?.nextStatus === 'shipped'
            ? 'Mark Order as Shipped?'
            : 'Mark Order as Delivered?'
        }
        description={
          confirmState?.nextStatus === 'shipped'
            ? 'Confirm that you have dispatched this order to the buyer.'
            : 'Confirm that this order has been delivered to the buyer.'
        }
        confirmLabel={
          confirmState?.nextStatus === 'shipped' ? 'Mark Shipped' : 'Mark Delivered'
        }
        onConfirm={handleConfirmUpdate}
        onCancel={() => setConfirmState(null)}
      />

      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto border border-border bg-surface p-6">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
              <div>
                <h3 className="text-base font-medium text-ink">
                  Order #{selectedOrder._id.slice(-8).toUpperCase()}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  Placed on {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close order details"
                onClick={() => setSelectedOrder(null)}
                className="text-muted hover:text-ink"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex items-center gap-3 border border-border bg-surface-gray/40 p-3">
                {selectedOrder.listing?.images?.[0] ? (
                  <img
                    src={selectedOrder.listing.images[0]}
                    alt={selectedOrder.listing.title || 'Item'}
                    className="h-14 w-16 shrink-0 border border-border object-cover"
                  />
                ) : (
                  <div className="h-14 w-16 shrink-0 border border-border bg-surface-gray" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {selectedOrder.listing?.title || 'Listing'}
                  </p>
                  <p className="mt-0.5 font-semibold text-brand">
                    {formatPrice(selectedOrder.amount)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={selectedOrder.paymentStatus} />
                  <StatusBadge status={selectedOrder.status} />
                </div>
              </div>

              <div className="space-y-2 border border-border p-4">
                <h4 className="font-semibold uppercase tracking-wider text-ink">
                  Buyer &amp; Delivery Details
                </h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <p className="uppercase text-muted">Buyer Name</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">
                      {selectedOrder.buyer?.name || 'Buyer'}
                    </p>
                  </div>
                  <div>
                    <p className="uppercase text-muted">Email</p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {selectedOrder.buyer?.email || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="uppercase text-muted">Phone</p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {selectedOrder.buyer?.phone || 'Not provided'}
                    </p>
                  </div>
                  <div>
                    <p className="uppercase text-muted">Shipping Address</p>
                    <p className="mt-0.5 text-sm font-medium text-ink">
                      {selectedOrder.shippingAddress}
                    </p>
                  </div>
                </div>
              </div>

              {selectedOrder.status === 'pending' && selectedOrder.paymentStatus !== 'paid' && (
                <div className="border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  This order is awaiting buyer payment. Shipping actions unlock once payment is
                  confirmed.
                </div>
              )}

              {(selectedOrder.status === 'confirmed' || selectedOrder.status === 'shipped') && (
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                  {selectedOrder.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedOrder;
                        setSelectedOrder(null);
                        setConfirmState({ order: target, nextStatus: 'shipped' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[2px] bg-brand px-4 py-2 text-xs font-medium uppercase tracking-wider text-white hover:bg-brand-hover"
                    >
                      <FontAwesomeIcon icon={faTruck} className="h-3.5 w-3.5" />
                      Mark Shipped
                    </button>
                  )}
                  {selectedOrder.status === 'shipped' && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedOrder;
                        setSelectedOrder(null);
                        setConfirmState({ order: target, nextStatus: 'delivered' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-[2px] border border-brand px-4 py-2 text-xs font-medium uppercase tracking-wider text-brand hover:bg-brand hover:text-white"
                    >
                      <FontAwesomeIcon icon={faCheckCircle} className="h-3.5 w-3.5" />
                      Mark Delivered
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SellerSalesPage() {
  return (
    <DashboardShell
      role="seller"
      title="My Sales"
      subtitle="Process paid buyer orders and update shipping progress"
    >
      <SellerApprovalGate>
        <SellerSalesContent />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
