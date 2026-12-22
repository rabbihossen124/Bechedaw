'use client';

import {
  faBan,
  faCheck,
  faEye,
  faMagnifyingGlass,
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
import { cn } from '@/lib/utils';
import type { IListing, IOrder, ISellerApplication, IUser } from '@/types';

type SellerTab = 'applications' | 'sellers';

interface SellerDetailsData {
  seller: IUser;
  application: ISellerApplication | null;
  listings: IListing[];
  sales: IOrder[];
}

export default function AdminSellersPage() {
  const [activeTab, setActiveTab] = useState<SellerTab>('applications');

  const [applications, setApplications] = useState<ISellerApplication[]>([]);
  const [appStatusFilter, setAppStatusFilter] = useState('pending');
  const [appsLoading, setAppsLoading] = useState(true);

  const [sellers, setSellers] = useState<IUser[]>([]);
  const [sellerStatusFilter, setSellerStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sellersLoading, setSellersLoading] = useState(false);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<SellerDetailsData | null>(null);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    label: string;
    action: () => Promise<void>;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadApplications = useCallback(async () => {
    setAppsLoading(true);
    try {
      const query = appStatusFilter ? `?status=${appStatusFilter}&limit=30` : '?limit=30';
      const res = await apiRequest<ISellerApplication[]>(`/seller-applications${query}`, {
        requireAuth: true,
      });
      setApplications(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load applications.');
    } finally {
      setAppsLoading(false);
    }
  }, [appStatusFilter]);

  const loadSellers = useCallback(async () => {
    setSellersLoading(true);
    try {
      const params = new URLSearchParams({ limit: '30' });
      if (sellerStatusFilter) params.set('sellerStatus', sellerStatusFilter);
      if (search) params.set('search', search);
      const res = await apiRequest<IUser[]>(`/sellers?${params.toString()}`, { requireAuth: true });
      setSellers(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sellers.');
    } finally {
      setSellersLoading(false);
    }
  }, [sellerStatusFilter, search]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    if (activeTab === 'sellers') {
      loadSellers();
    }
  }, [activeTab, loadSellers]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  async function openSellerDetails(sellerId: string) {
    setDetailsLoading(true);
    setSelectedSeller(null);
    try {
      const res = await apiRequest<SellerDetailsData>(`/sellers/${sellerId}`, {
        requireAuth: true,
      });
      if (res.data) setSelectedSeller(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load seller details.');
    } finally {
      setDetailsLoading(false);
    }
  }

  async function executeConfirm() {
    if (!confirmState) return;
    setBusy(true);
    try {
      await confirmState.action();
      setConfirmState(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Sellers"
      subtitle="Review seller applications, approve/reject sellers, and inspect seller listings"
    >
      <div className="mb-6 flex flex-wrap gap-6 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('applications')}
          className={cn(
            '-mb-px border-b-2 pb-3 text-xs font-medium uppercase tracking-wider transition-colors',
            activeTab === 'applications'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink',
          )}
        >
          Seller Applications
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('sellers')}
          className={cn(
            '-mb-px border-b-2 pb-3 text-xs font-medium uppercase tracking-wider transition-colors',
            activeTab === 'sellers'
              ? 'border-brand text-brand'
              : 'border-transparent text-muted hover:text-ink',
          )}
        >
          All Sellers
        </button>
      </div>

      {activeTab === 'applications' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border border-border bg-surface p-4">
            {(['pending', 'approved', 'rejected', ''] as const).map((status) => (
              <button
                key={status || 'all'}
                type="button"
                onClick={() => setAppStatusFilter(status)}
                className={cn(
                  'rounded-[2px] border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider transition-colors',
                  appStatusFilter === status
                    ? 'border-brand bg-brand text-white'
                    : 'border-border text-muted hover:border-brand hover:text-brand',
                )}
              >
                {status || 'All'}
              </button>
            ))}
          </div>

          {appsLoading ? (
            <div className="flex h-52 items-center justify-center border border-border bg-surface">
              <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            </div>
          ) : applications.length === 0 ? (
            <EmptyState
              title="No seller applications found"
              description="Applications matching the selected status filter will appear here."
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {applications.map((app) => (
                <div key={app._id} className="border border-border bg-surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-medium text-ink">{app.businessName}</h3>
                      <p className="text-xs text-muted">
                        {app.applicant?.name || 'Applicant'} • {app.applicant?.email || ''}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    {app.businessDescription}
                  </p>
                  <p className="mt-2 text-[11px] text-muted">
                    Submitted: {formatDate(app.createdAt)}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                    {app.nidOrDocument && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(app.nidOrDocument)}
                        className="inline-flex items-center gap-1.5 border border-border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand"
                      >
                        <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                        View Document
                      </button>
                    )}

                    {app.status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            setConfirmState({
                              title: 'Approve Seller Application',
                              description: `Approve ${app.businessName}? They will gain access to the seller dashboard and listing creation.`,
                              label: 'Approve',
                              action: async () => {
                                await apiRequest(`/seller-applications/${app._id}/review`, {
                                  method: 'PATCH',
                                  requireAuth: true,
                                  body: JSON.stringify({ status: 'approved' }),
                                });
                                toast.success('Seller application approved.');
                                await loadApplications();
                              },
                            })
                          }
                        >
                          <FontAwesomeIcon icon={faCheck} className="h-3 w-3" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setConfirmState({
                              title: 'Reject Seller Application',
                              description: `Reject the seller application from ${app.businessName}?`,
                              label: 'Reject',
                              action: async () => {
                                await apiRequest(`/seller-applications/${app._id}/review`, {
                                  method: 'PATCH',
                                  requireAuth: true,
                                  body: JSON.stringify({ status: 'rejected' }),
                                });
                                toast.success('Seller application rejected.');
                                await loadApplications();
                              },
                            })
                          }
                        >
                          <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border border-border bg-surface p-4">
            <form
              onSubmit={handleSearch}
              className="flex w-full max-w-sm border border-border focus-within:border-brand"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search seller or business..."
                className="h-9 min-w-0 flex-1 bg-transparent px-3 text-xs text-ink outline-none"
              />
              <button
                type="submit"
                className="flex h-9 w-9 items-center justify-center bg-brand text-white"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" />
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {(['', 'pending', 'approved', 'rejected'] as const).map((status) => (
                <button
                  key={status || 'all'}
                  type="button"
                  onClick={() => setSellerStatusFilter(status)}
                  className={cn(
                    'rounded-[2px] border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider',
                    sellerStatusFilter === status
                      ? 'border-brand bg-brand text-white'
                      : 'border-border text-muted hover:border-brand hover:text-brand',
                  )}
                >
                  {status || 'All'}
                </button>
              ))}
            </div>
          </div>

          {sellersLoading ? (
            <div className="flex h-52 items-center justify-center border border-border bg-surface">
              <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            </div>
          ) : sellers.length === 0 ? (
            <EmptyState title="No sellers found" description="Try changing the status filter." />
          ) : (
            <div className="overflow-x-auto border border-border bg-surface">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Business</th>
                    <th className="px-4 py-3">Seller Status</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sellers.map((seller) => (
                    <tr key={seller.id} className="hover:bg-surface-gray/40">
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{seller.name}</p>
                        <p className="text-muted">{seller.email}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{seller.businessName || '—'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={seller.sellerStatus || 'pending'} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={seller.isBanned ? 'banned' : 'active'} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openSellerDetails(seller.id)}
                            className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-brand hover:text-brand"
                          >
                            <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                            View
                          </button>
                          {seller.sellerStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: 'Approve Seller',
                                  description: `Approve ${seller.name} as a verified seller?`,
                                  label: 'Approve',
                                  action: async () => {
                                    await apiRequest(`/sellers/${seller.id}/status`, {
                                      method: 'PATCH',
                                      requireAuth: true,
                                      body: JSON.stringify({ sellerStatus: 'approved' }),
                                    });
                                    toast.success('Seller approved.');
                                    await loadSellers();
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 border border-brand/30 bg-brand-soft px-2.5 py-1.5 text-[11px] font-medium text-brand hover:bg-brand hover:text-white"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: seller.isBanned ? 'Restore Seller' : 'Suspend / Ban Seller',
                                description: seller.isBanned
                                  ? `Restore account access for ${seller.name}?`
                                  : `Suspend/ban ${seller.name}? They will lose API access immediately.`,
                                label: seller.isBanned ? 'Restore' : 'Suspend',
                                action: async () => {
                                  await apiRequest(`/sellers/${seller.id}/status`, {
                                    method: 'PATCH',
                                    requireAuth: true,
                                    body: JSON.stringify({ isBanned: !seller.isBanned }),
                                  });
                                  toast.success(
                                    seller.isBanned ? 'Seller restored.' : 'Seller suspended.',
                                  );
                                  await loadSellers();
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-red-500 hover:text-red-600"
                          >
                            <FontAwesomeIcon
                              icon={seller.isBanned ? faCheck : faBan}
                              className="h-3 w-3"
                            />
                            {seller.isBanned ? 'Unban' : 'Ban'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl border border-border bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-ink">Verification Document</h3>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setPreviewDoc(null)}
                className="text-muted hover:text-ink"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewDoc}
              alt="Seller verification document"
              className="max-h-[70vh] w-full object-contain bg-surface-gray"
            />
          </div>
        </div>
      )}

      {(detailsLoading || selectedSeller) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-medium text-ink">Seller Details</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setSelectedSeller(null);
                  setDetailsLoading(false);
                }}
                className="text-muted hover:text-ink"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
            {detailsLoading ? (
              <div className="flex h-40 items-center justify-center">
                <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
              </div>
            ) : (
              selectedSeller && (
                <div className="mt-4 space-y-5 text-sm">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs uppercase text-muted">Seller</p>
                      <p className="font-medium text-ink">{selectedSeller.seller.name}</p>
                      <p className="text-xs text-muted">{selectedSeller.seller.email}</p>
                    </div>
                    <div>
                      <p className="text-xs uppercase text-muted">Business</p>
                      <p className="font-medium text-ink">
                        {selectedSeller.seller.businessName || '—'}
                      </p>
                      <StatusBadge status={selectedSeller.seller.sellerStatus} />
                    </div>
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink">
                      Listings ({selectedSeller.listings.length})
                    </h4>
                    {selectedSeller.listings.length === 0 ? (
                      <p className="text-xs text-muted">No listings created yet.</p>
                    ) : (
                      <div className="divide-y divide-border border border-border text-xs">
                        {selectedSeller.listings.map((item) => (
                          <div
                            key={item._id}
                            className="flex items-center justify-between gap-2 px-3 py-2"
                          >
                            <span className="truncate font-medium text-ink">{item.title}</span>
                            <div className="flex items-center gap-2">
                              <span>{formatPrice(item.price)}</span>
                              <StatusBadge status={item.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink">
                      Sales ({selectedSeller.sales.length})
                    </h4>
                    {selectedSeller.sales.length === 0 ? (
                      <p className="text-xs text-muted">No sales yet.</p>
                    ) : (
                      <div className="divide-y divide-border border border-border text-xs">
                        {selectedSeller.sales.map((sale) => (
                          <div
                            key={sale._id}
                            className="flex items-center justify-between gap-2 px-3 py-2"
                          >
                            <span className="truncate text-ink-soft">#{sale._id}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-ink">
                                {formatPrice(sale.amount)}
                              </span>
                              <StatusBadge status={sale.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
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
    </DashboardShell>
  );
}
