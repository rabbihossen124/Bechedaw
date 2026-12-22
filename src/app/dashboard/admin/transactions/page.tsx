'use client';

import {
  faMagnifyingGlass,
  faRotateLeft,
  faSpinner,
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
import type { IPaginationMeta, IPayment } from '@/types';

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<IPayment[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [refundTarget, setRefundTarget] = useState<IPayment | null>(null);
  const [busy, setBusy] = useState(false);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest<IPayment[]>(`/payments/admin?${params.toString()}`, {
        requireAuth: true,
      });
      setTransactions(res.data || []);
      setMeta(res.meta || { page, limit: 10, total: res.data?.length || 0, totalPages: 1 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function handleRefund() {
    if (!refundTarget) return;
    setBusy(true);
    try {
      await apiRequest(`/payments/${refundTarget._id}/refund`, {
        method: 'PATCH',
        requireAuth: true,
      });
      toast.success('Payment refunded successfully.');
      setRefundTarget(null);
      await loadTransactions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not refund payment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Transactions"
      subtitle="Monitor every Stripe transaction, revenue status, and refund actions"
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
            placeholder="Transaction ID, order ID, buyer, or seller..."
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
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          title="No transactions found"
          description="Payment transactions will appear here after checkout."
        />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-surface-gray/40">
                    <td className="px-4 py-3">
                      <p className="max-w-[160px] truncate font-medium text-ink">
                        {tx.transactionId}
                      </p>
                      <p className="text-[11px] text-muted">{formatDate(tx.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-muted">#{tx.orderId.slice(-8)}</td>
                    <td className="px-4 py-3 text-ink-soft">{tx.buyer?.name || 'Buyer'}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {tx.seller?.businessName || tx.seller?.name || 'Seller'}
                    </td>
                    <td className="px-4 py-3 uppercase text-muted">{tx.method}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{formatPrice(tx.amount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {tx.status === 'paid' ? (
                        <button
                          type="button"
                          onClick={() => setRefundTarget(tx)}
                          className="inline-flex items-center gap-1 border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 hover:bg-amber-600 hover:text-white"
                        >
                          <FontAwesomeIcon icon={faRotateLeft} className="h-3 w-3" />
                          Refund
                        </button>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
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
        open={Boolean(refundTarget)}
        loading={busy}
        title="Refund Transaction"
        description={`Issue a Stripe refund for ${formatPrice(refundTarget?.amount || 0)} (${refundTarget?.transactionId})?`}
        confirmLabel="Refund"
        onConfirm={handleRefund}
        onCancel={() => setRefundTarget(null)}
      />
    </DashboardShell>
  );
}
