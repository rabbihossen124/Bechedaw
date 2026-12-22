'use client';

import {
  faEye,
  faMagnifyingGlass,
  faRotateLeft,
  faSpinner,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { IOrder, IPaginationMeta } from '@/types';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<IOrder[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<IOrder | null>(null);
  const [refundTarget, setRefundTarget] = useState<IOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (paymentFilter) params.set('paymentStatus', paymentFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await apiRequest<IOrder[]>(`/orders/admin?${params.toString()}`, {
        requireAuth: true,
      });
      setOrders(res.data || []);
      setMeta(res.meta || { page, limit: 10, total: res.data?.length || 0, totalPages: 1 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, paymentFilter, startDate, endDate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleRefund() {
    if (!refundTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/orders/${refundTarget._id}/status`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({ status: 'refunded' }),
      });
      toast.success('Order marked as refunded.');
      setRefundTarget(null);
      await loadOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not refund order.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Orders"
      subtitle="Monitor all marketplace orders, filter by date/status, and process refunds"
    >
      <div className="mb-5 grid gap-3 border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <form
          onSubmit={handleSearch}
          className="flex border border-border focus-within:border-brand lg:col-span-2"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Order ID, buyer, seller, or listing..."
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
          <option value="">All Order Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => {
            setPaymentFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
        >
          <option value="">All Payment Status</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Start date"
            className="h-9 min-w-0 flex-1 rounded-[2px] border border-border px-2 text-[11px] text-ink outline-none focus:border-brand"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="End date"
            className="h-9 min-w-0 flex-1 rounded-[2px] border border-border px-2 text-[11px] text-ink outline-none focus:border-brand"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="Try adjusting the search or filters." />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-surface-gray/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">
                        {order.listing?.title || 'Marketplace Listing'}
                      </p>
                      <p className="text-[11px] text-muted">
                        #{order._id.slice(-8)} • {formatDate(order.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      <p>{order.buyer?.name || 'Buyer'}</p>
                      <p className="text-[11px] text-muted">{order.buyer?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {order.seller?.businessName || order.seller?.name || 'Seller'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex h-8 w-8 items-center justify-center border border-border text-ink hover:border-brand hover:text-brand"
                          title="View order details"
                        >
                          <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                        </button>
                        {order.paymentStatus === 'paid' &&
                          order.status !== 'refunded' &&
                          order.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => setRefundTarget(order)}
                              className="inline-flex items-center gap-1 border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 hover:bg-amber-600 hover:text-white"
                            >
                              <FontAwesomeIcon icon={faRotateLeft} className="h-3 w-3" />
                              Refund
                            </button>
                          )}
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

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-medium text-ink">Order Details</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setSelectedOrder(null)}
                className="text-muted hover:text-ink"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Order ID</dt>
                <dd className="font-medium text-ink">{selectedOrder._id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Listing</dt>
                <dd className="text-right font-medium text-ink">
                  {selectedOrder.listing?.title || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Buyer</dt>
                <dd className="text-right text-ink-soft">
                  {selectedOrder.buyer?.name} ({selectedOrder.buyer?.email})
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Seller</dt>
                <dd className="text-right text-ink-soft">
                  {selectedOrder.seller?.businessName || selectedOrder.seller?.name}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Shipping Address</dt>
                <dd className="max-w-xs text-right text-ink-soft">
                  {selectedOrder.shippingAddress}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Amount</dt>
                <dd className="font-semibold text-brand">{formatPrice(selectedOrder.amount)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Status</dt>
                <dd className="flex gap-2">
                  <StatusBadge status={selectedOrder.paymentStatus} />
                  <StatusBadge status={selectedOrder.status} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(refundTarget)}
        loading={busy}
        title="Process Order Refund"
        description={`Mark order #${refundTarget?._id.slice(-8)} (${formatPrice(refundTarget?.amount || 0)}) as refunded?`}
        confirmLabel="Confirm Refund"
        onConfirm={handleRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </DashboardShell>
  );
}
