'use client';

import {
  faBoxOpen,
  faCheckCircle,
  faHeart,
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
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';
import type { OrderStatus, PaymentStatus } from '@/types';

interface UserAnalytics {
  totalOrders: number;
  totalAmountSpent: number;
  deliveredOrders: number;
  wishlistCount: number;
  recentOrders: {
    _id: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    createdAt: string;
    listing?: {
      _id?: string;
      title?: string;
      images?: string[];
    };
  }[];
  recentReviews: {
    _id: string;
    rating: number;
    comment: string;
    createdAt: string;
    listing?: {
      _id?: string;
      title?: string;
    };
  }[];
  monthlySpendingTrends: {
    month: string;
    orders: number;
    spent: number;
  }[];
}

export default function UserDashboardOverviewPage() {
  const [data, setData] = useState<UserAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<UserAnalytics>('/analytics/user', {
        requireAuth: true,
      });
      if (res.data) {
        setData(res.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const maxSpent = Math.max(
    1,
    ...(data?.monthlySpendingTrends.map((row) => row.spent) || [1]),
  );

  return (
    <DashboardShell
      role="user"
      title="Overview"
      subtitle="Track your purchases, spending, wishlist, and reviews"
    >
      {loading ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Loading overview...</p>
        </div>
      ) : error || !data ? (
        <div className="space-y-4">
          <EmptyState
            title="Could not load overview"
            description={error || 'Something went wrong while fetching your stats.'}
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
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Orders" value={data.totalOrders} icon={faBoxOpen} />
            <StatCard
              label="Total Spent"
              value={formatPrice(data.totalAmountSpent)}
              icon={faMoneyBillWave}
              hint="Paid orders only"
            />
            <StatCard
              label="Delivered Orders"
              value={data.deliveredOrders}
              icon={faCheckCircle}
            />
            <StatCard label="Wishlist Items" value={data.wishlistCount} icon={faHeart} />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="border border-border bg-surface p-5 sm:p-6 xl:col-span-2">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                  Monthly Spending
                </h2>
                <span className="text-[11px] uppercase tracking-wider text-muted">
                  Paid Amounts
                </span>
              </div>

              {data.monthlySpendingTrends.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  No spending history yet. Browse listings to place your first order.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {data.monthlySpendingTrends.map((row) => {
                    const widthPct = Math.max(4, Math.round((row.spent / maxSpent) * 100));
                    return (
                      <div key={row.month} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-ink">{row.month}</span>
                          <span className="text-muted">
                            {row.orders} order{row.orders === 1 ? '' : 's'} ·{' '}
                            <span className="font-medium text-ink">{formatPrice(row.spent)}</span>
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-surface-gray">
                          <div
                            className="h-full bg-brand transition-all"
                            style={{ width: `${row.spent > 0 ? widthPct : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                  Quick Links
                </h2>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href="/listings"
                  className="flex items-center justify-between rounded-[2px] border border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  Browse Listings
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/dashboard/user/orders"
                  className="flex items-center justify-between rounded-[2px] border border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  Manage Orders
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/dashboard/user/wishlist"
                  className="flex items-center justify-between rounded-[2px] border border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  View Wishlist
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/dashboard/user/become-seller"
                  className="flex items-center justify-between rounded-[2px] bg-surface-sand/70 px-4 py-3 text-xs font-medium uppercase tracking-wider text-brand transition-colors hover:bg-surface-sand"
                >
                  Become a Seller
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="border border-border bg-surface p-5 sm:p-6 xl:col-span-2">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                  Recent Orders
                </h2>
                <Link
                  href="/dashboard/user/orders"
                  className="text-xs font-medium uppercase tracking-wider text-brand hover:text-brand-hover"
                >
                  View All
                </Link>
              </div>

              {data.recentOrders.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  You haven&apos;t placed any orders yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                        <th className="py-2.5 pr-4 font-medium">Item</th>
                        <th className="py-2.5 pr-4 font-medium">Amount</th>
                        <th className="py-2.5 pr-4 font-medium">Payment</th>
                        <th className="py-2.5 pr-4 font-medium">Status</th>
                        <th className="py-2.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.recentOrders.map((order) => (
                        <tr key={order._id} className="transition-colors hover:bg-surface-gray/60">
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
                              <div className="min-w-0">
                                <p className="max-w-[200px] truncate text-xs font-medium text-ink">
                                  {order.listing?.title || 'Listing'}
                                </p>
                                <p className="text-[11px] text-muted">
                                  {formatDate(order.createdAt)}
                                </p>
                              </div>
                            </div>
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
                          <td className="py-3 text-right">
                            <Link
                              href={`/dashboard/user/orders/${order._id}`}
                              className="text-xs font-medium uppercase tracking-wider text-brand hover:text-brand-hover"
                            >
                              Details
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="border border-border bg-surface p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                  Recent Reviews
                </h2>
                <Link
                  href="/dashboard/user/reviews"
                  className="text-xs font-medium uppercase tracking-wider text-brand hover:text-brand-hover"
                >
                  View All
                </Link>
              </div>

              {data.recentReviews.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted">
                  No reviews submitted yet.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {data.recentReviews.map((review) => (
                    <li key={review._id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-ink">
                          {review.listing?.title || 'Listing'}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand">
                          <FontAwesomeIcon icon={faStar} className="h-3 w-3" />
                          {review.rating}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">{review.comment}</p>
                      <p className="mt-1 text-[11px] text-muted">{formatDate(review.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
