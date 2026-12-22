'use client';

import {
  faBoxOpen,
  faCheckCircle,
  faClock,
  faMoneyBillWave,
  faRotateRight,
  faSpinner,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatCard } from '@/components/dashboard/StatCard';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { SellerApprovalGate } from '@/components/seller/SellerApprovalGate';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { OrderStatus, PaymentStatus } from '@/types';

interface SellerAnalytics {
  listings: {
    total: number;
    active: number;
    pending: number;
    sold: number;
    rejected: number;
  };
  totalOrdersReceived: number;
  totalSalesRevenue: number;
  pendingShipments: number;
  deliveredOrders: number;
  averageRating: number;
  reviewCount: number;
  listingStatusDistribution: { status: string; count: number }[];
  monthlyRevenueTrends: { month: string; orders: number; revenue: number }[];
  recentOrders: {
    _id: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    createdAt: string;
    listing?: { _id?: string; title?: string; images?: string[] };
    buyer?: { _id?: string; name?: string; email?: string };
  }[];
}

function SellerOverviewContent() {
  const [data, setData] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<SellerAnalytics>('/analytics/seller', {
        requireAuth: true,
      });
      if (res.data) {
        setData(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load seller analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const maxRevenue = Math.max(
    1,
    ...(data?.monthlyRevenueTrends.map((row) => row.revenue) || [1]),
  );

  if (loading) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 border border-border bg-surface">
        <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        <p className="text-xs uppercase tracking-wider text-muted">Loading seller overview...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Could not load overview"
          description={error || 'Something went wrong while fetching seller stats.'}
        />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadAnalytics}
            className="inline-flex items-center gap-2 rounded-[2px] border border-border-dark bg-surface px-4 py-2 text-xs font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand"
          >
            <FontAwesomeIcon icon={faRotateRight} className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Listings"
          value={data.listings.total}
          icon={faBoxOpen}
          hint={`${data.listings.pending} pending · ${data.listings.sold} sold`}
        />
        <StatCard
          label="Active Listings"
          value={data.listings.active}
          icon={faCheckCircle}
        />
        <StatCard
          label="Pending Shipments"
          value={data.pendingShipments}
          icon={faClock}
        />
        <StatCard
          label="Total Revenue"
          value={formatPrice(data.totalSalesRevenue)}
          icon={faMoneyBillWave}
          hint={`${data.totalOrdersReceived} orders received`}
        />
        <StatCard
          label="Seller Rating"
          value={data.reviewCount > 0 ? data.averageRating : '—'}
          icon={faStar}
          hint={`${data.reviewCount} review${data.reviewCount === 1 ? '' : 's'}`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="border border-border bg-surface p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
              Monthly Sales Revenue
            </h2>
            <span className="text-[11px] uppercase tracking-wider text-muted">Paid Orders</span>
          </div>

          {data.monthlyRevenueTrends.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">
              No sales recorded yet. Create a listing to start selling.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {data.monthlyRevenueTrends.map((row) => {
                const widthPct = Math.max(4, Math.round((row.revenue / maxRevenue) * 100));
                return (
                  <div key={row.month} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{row.month}</span>
                      <span className="text-muted">
                        {row.orders} order{row.orders === 1 ? '' : 's'} ·{' '}
                        <span className="font-medium text-ink">{formatPrice(row.revenue)}</span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-surface-gray">
                      <div
                        className="h-full bg-brand transition-all"
                        style={{ width: `${row.revenue > 0 ? widthPct : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border border-border bg-surface p-5 sm:p-6">
          <div className="border-b border-border pb-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
              Listing Breakdown
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted">Approved / Active</span>
              <span className="font-semibold text-green-700">{data.listings.active}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted">Pending Approval</span>
              <span className="font-semibold text-brand">{data.listings.pending}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted">Sold</span>
              <span className="font-semibold text-ink">{data.listings.sold}</span>
            </div>
            <div className="flex items-center justify-between pb-2">
              <span className="text-muted">Rejected</span>
              <span className="font-semibold text-red-600">{data.listings.rejected}</span>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <Link
              href="/dashboard/seller/listings/create"
              className="flex items-center justify-center rounded-[2px] bg-brand px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
            >
              + Create Listing
            </Link>
            <Link
              href="/dashboard/seller/sales"
              className="flex items-center justify-center rounded-[2px] border border-border-dark px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
            >
              Manage Sales
            </Link>
          </div>
        </div>
      </div>

      <div className="border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
            Recent Orders Received
          </h2>
          <Link
            href="/dashboard/seller/sales"
            className="text-xs font-medium uppercase tracking-wider text-brand hover:text-brand-hover"
          >
            View All
          </Link>
        </div>

        {data.recentOrders.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            You haven&apos;t received any orders yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                  <th className="py-2.5 pr-4 font-medium">Listing</th>
                  <th className="py-2.5 pr-4 font-medium">Buyer</th>
                  <th className="py-2.5 pr-4 font-medium">Amount</th>
                  <th className="py-2.5 pr-4 font-medium">Payment</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        {order.listing?.images?.[0] ? (
                          <img
                            src={order.listing.images[0]}
                            alt={order.listing.title || 'Order item'}
                            className="h-10 w-10 shrink-0 border border-border object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 shrink-0 border border-border bg-surface-gray" />
                        )}
                        <p className="max-w-[200px] truncate text-xs font-medium text-ink">
                          {order.listing?.title || 'Listing'}
                        </p>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-ink-soft">
                      {order.buyer?.name || order.buyer?.email || 'Buyer'}
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium text-ink">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3 text-right text-xs text-muted">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SellerDashboardOverviewPage() {
  return (
    <DashboardShell
      role="seller"
      title="Overview"
      subtitle="Monitor your listings, revenue, shipments, and buyer ratings"
    >
      <SellerApprovalGate>
        <SellerOverviewContent />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
