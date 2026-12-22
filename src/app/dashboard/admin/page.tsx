'use client';

import {
  faBoxOpen,
  faClock,
  faMoneyBillWave,
  faRotateRight,
  faShoppingBag,
  faSpinner,
  faStore,
  faUsers,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatCard } from '@/components/dashboard/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatPrice } from '@/lib/format';

interface AdminAnalytics {
  totalUsers: number;
  sellers: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  listings: {
    total: number;
    active: number;
    pending: number;
    sold: number;
    rejected: number;
  };
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  listingStatusDistribution: { status: string; count: number }[];
  popularCategories: { categoryId: string; name: string; listingCount: number }[];
  monthlyOrderTrends: { month: string; orders: number; revenue: number }[];
  monthlyListingTrends: { month: string; listings: number }[];
  sellerApplications: {
    pending: number;
    approved: number;
    rejected: number;
    approvalTrends: { month: string; pending: number; approved: number; rejected: number }[];
  };
  topSellersByRevenue: {
    sellerId: string;
    name?: string;
    businessName?: string;
    totalOrders: number;
    totalRevenue: number;
  }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<AdminAnalytics>('/analytics/admin', {
        requireAuth: true,
      });
      if (res.data) {
        setData(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const maxOrderCount = Math.max(
    1,
    ...(data?.monthlyOrderTrends.map((m) => m.orders) || [1]),
  );
  const maxListingTrend = Math.max(
    1,
    ...(data?.monthlyListingTrends.map((m) => m.listings) || [1]),
  );
  const maxCategoryCount = Math.max(
    1,
    ...(data?.popularCategories.map((c) => c.listingCount) || [1]),
  );
  const totalStatusCount = Math.max(1, data?.listings.total || 1);

  return (
    <DashboardShell
      role="admin"
      title="Admin Overview"
      subtitle="Platform-wide analytics powered by MongoDB aggregation pipelines"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <Link
            href="/dashboard/admin/sellers"
            className="inline-flex items-center gap-1.5 border border-brand/30 bg-brand-soft px-3 py-1.5 font-medium text-brand hover:bg-brand hover:text-white"
          >
            <FontAwesomeIcon icon={faClock} className="h-3 w-3" />
            {data?.sellerApplications.pending ?? 0} Pending Seller Applications
          </Link>
          <Link
            href="/dashboard/admin/listings"
            className="inline-flex items-center gap-1.5 border border-border bg-surface px-3 py-1.5 font-medium text-ink-soft hover:border-brand hover:text-brand"
          >
            <FontAwesomeIcon icon={faBoxOpen} className="h-3 w-3 text-brand" />
            {data?.listings.pending ?? 0} Pending Listings
          </Link>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-[2px] border border-border-dark bg-surface px-3.5 py-2 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-50"
        >
          <FontAwesomeIcon
            icon={loading ? faSpinner : faRotateRight}
            className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
          />
          Refresh
        </button>
      </div>

      {loading && !data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse border border-border bg-surface" />
          ))}
        </div>
      ) : error || !data ? (
        <EmptyState
          title="Could not load dashboard analytics"
          description={error || 'Make sure your account has lowercase "admin" role.'}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Total Users"
              value={data.totalUsers}
              icon={faUsers}
              hint="Registered buyers"
            />
            <StatCard
              label="Total Sellers"
              value={data.sellers.total}
              icon={faStore}
              hint={`${data.sellers.approved} approved • ${data.sellers.pending} pending`}
            />
            <StatCard
              label="Total Listings"
              value={data.listings.total}
              icon={faBoxOpen}
              hint={`${data.listings.active} active • ${data.listings.pending} pending • ${data.listings.sold} sold`}
            />
            <StatCard
              label="Total Orders"
              value={data.totalOrders}
              icon={faShoppingBag}
              hint={`${data.paidOrders} paid orders`}
            />
            <StatCard
              label="Total Revenue"
              value={formatPrice(data.totalRevenue)}
              icon={faMoneyBillWave}
              hint="Verified paid revenue"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Monthly Order &amp; Revenue Trends
              </h2>
              {data.monthlyOrderTrends.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No order trend data yet.</p>
              ) : (
                <div className="mt-6 flex h-52 items-end gap-3 overflow-x-auto pb-2">
                  {data.monthlyOrderTrends.map((row) => {
                    const heightPct = Math.max(8, Math.round((row.orders / maxOrderCount) * 100));
                    return (
                      <div
                        key={row.month}
                        className="flex min-w-[52px] flex-1 flex-col items-center gap-2"
                      >
                        <span className="text-[11px] font-medium text-ink">{row.orders}</span>
                        <div className="flex h-36 w-full items-end bg-surface-gray">
                          <div
                            className="w-full bg-brand transition-all"
                            style={{ height: `${heightPct}%` }}
                            title={`${row.month}: ${row.orders} orders, ${formatPrice(row.revenue)}`}
                          />
                        </div>
                        <span className="text-[10px] text-muted">{row.month}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Monthly Listing Trends
              </h2>
              {data.monthlyListingTrends.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">No listing trend data yet.</p>
              ) : (
                <div className="mt-6 flex h-52 items-end gap-3 overflow-x-auto pb-2">
                  {data.monthlyListingTrends.map((row) => {
                    const heightPct = Math.max(
                      8,
                      Math.round((row.listings / maxListingTrend) * 100),
                    );
                    return (
                      <div
                        key={row.month}
                        className="flex min-w-[52px] flex-1 flex-col items-center gap-2"
                      >
                        <span className="text-[11px] font-medium text-ink">{row.listings}</span>
                        <div className="flex h-36 w-full items-end bg-surface-gray">
                          <div
                            className="w-full bg-ink transition-all"
                            style={{ height: `${heightPct}%` }}
                            title={`${row.month}: ${row.listings} listings`}
                          />
                        </div>
                        <span className="text-[10px] text-muted">{row.month}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Listing Status Distribution
              </h2>
              {data.listingStatusDistribution.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No listings created yet.</p>
              ) : (
                <div className="mt-5 space-y-3.5">
                  {data.listingStatusDistribution.map((row) => {
                    const pct = Math.round((row.count / totalStatusCount) * 100);
                    return (
                      <div key={row.status}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium capitalize text-ink">{row.status}</span>
                          <span className="text-muted">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-surface-gray">
                          <div
                            className="h-full bg-brand"
                            style={{ width: `${Math.max(2, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Popular Categories
              </h2>
              {data.popularCategories.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No category data yet.</p>
              ) : (
                <div className="mt-5 space-y-3.5">
                  {data.popularCategories.map((cat) => {
                    const pct = Math.round((cat.listingCount / maxCategoryCount) * 100);
                    return (
                      <div key={cat.categoryId || cat.name}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{cat.name}</span>
                          <span className="text-muted">{cat.listingCount} listings</span>
                        </div>
                        <div className="h-2.5 w-full bg-surface-gray">
                          <div
                            className="h-full bg-ink"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Seller Application Summary
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="border border-border bg-brand-soft p-3">
                  <p className="text-xl font-semibold text-brand">
                    {data.sellerApplications.pending}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-muted">Pending</p>
                </div>
                <div className="border border-border bg-green-50 p-3">
                  <p className="text-xl font-semibold text-green-700">
                    {data.sellerApplications.approved}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-muted">Approved</p>
                </div>
                <div className="border border-border bg-red-50 p-3">
                  <p className="text-xl font-semibold text-red-700">
                    {data.sellerApplications.rejected}
                  </p>
                  <p className="text-[11px] uppercase tracking-wider text-muted">Rejected</p>
                </div>
              </div>

              {data.sellerApplications.approvalTrends.length > 0 && (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                      <tr>
                        <th className="py-2 pr-3">Month</th>
                        <th className="py-2 pr-3">Pending</th>
                        <th className="py-2 pr-3">Approved</th>
                        <th className="py-2">Rejected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.sellerApplications.approvalTrends.map((trend) => (
                        <tr key={trend.month}>
                          <td className="py-2 pr-3 font-medium text-ink">{trend.month}</td>
                          <td className="py-2 pr-3 text-brand">{trend.pending}</td>
                          <td className="py-2 pr-3 text-green-700">{trend.approved}</td>
                          <td className="py-2 text-red-700">{trend.rejected}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border border-border bg-surface p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Top Sellers by Revenue
              </h2>
              {data.topSellersByRevenue.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">No paid sales recorded yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                      <tr>
                        <th className="py-2 pr-3">Seller</th>
                        <th className="py-2 pr-3">Orders</th>
                        <th className="py-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.topSellersByRevenue.map((seller) => (
                        <tr key={seller.sellerId}>
                          <td className="py-2.5 pr-3 font-medium text-ink">
                            {seller.businessName || seller.name || 'Seller'}
                          </td>
                          <td className="py-2.5 pr-3 text-muted">{seller.totalOrders}</td>
                          <td className="py-2.5 text-right font-semibold text-brand">
                            {formatPrice(seller.totalRevenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
