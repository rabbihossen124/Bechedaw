'use client';

import {
  faBan,
  faCheck,
  faEye,
  faMagnifyingGlass,
  faSpinner,
  faStore,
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
import type { IOrder, IPaginationMeta, IUser } from '@/types';

interface UserDetailsData {
  user: IUser;
  orders: IOrder[];
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<IUser[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedDetails, setSelectedDetails] = useState<UserDetailsData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'ban' | 'unban' | 'promote';
    user: IUser;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        role: 'user',
        page: String(page),
        limit: '10',
      });
      if (search) params.set('search', search);
      const res = await apiRequest<IUser[]>(`/users?${params.toString()}`, { requireAuth: true });
      setUsers(res.data || []);
      setMeta(res.meta || { page, limit: 10, total: res.data?.length || 0, totalPages: 1 });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function openUserDetails(userId: string) {
    setDetailsLoading(true);
    setSelectedDetails(null);
    try {
      const res = await apiRequest<UserDetailsData>(`/users/${userId}`, { requireAuth: true });
      if (res.data) setSelectedDetails(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load user details.');
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction.type === 'promote') {
        await apiRequest(`/users/${confirmAction.user.id}/promote`, {
          method: 'PATCH',
          requireAuth: true,
        });
        toast.success(`${confirmAction.user.name} promoted to approved seller.`);
      } else {
        const isBanned = confirmAction.type === 'ban';
        await apiRequest(`/users/${confirmAction.user.id}/ban`, {
          method: 'PATCH',
          requireAuth: true,
          body: JSON.stringify({ isBanned }),
        });
        toast.success(isBanned ? 'User has been banned.' : 'User has been unbanned.');
      }
      setConfirmAction(null);
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Users"
      subtitle="Search buyer accounts, view order history, ban/unban, or promote to seller"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border border-border bg-surface p-4">
        <form onSubmit={handleSearch} className="flex w-full max-w-md border border-border focus-within:border-brand">
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            className="h-10 min-w-0 flex-1 bg-transparent px-3 text-xs text-ink outline-none placeholder:text-muted-light"
          />
          <button
            type="submit"
            className="flex h-10 w-10 items-center justify-center bg-brand text-white hover:bg-brand-hover"
            aria-label="Search users"
          >
            <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" />
          </button>
        </form>
        <p className="text-xs text-muted">
          Total users: <span className="font-semibold text-ink">{meta.total}</span>
        </p>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center border border-border bg-surface">
          <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        </div>
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try another search query." />
      ) : (
        <div className="border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-gray/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{user.name}</p>
                      <p className="text-muted">{user.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-[2px] border border-brand/25 bg-brand-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-brand">
                        Buyer
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{user.phone || '—'}</td>
                    <td className="px-4 py-3 text-muted">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={user.isBanned ? 'banned' : 'active'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openUserDetails(user.id)}
                          className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-brand hover:text-brand"
                        >
                          <FontAwesomeIcon icon={faEye} className="h-3 w-3" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ type: 'promote', user })}
                          className="inline-flex items-center gap-1 border border-brand/30 bg-brand-soft px-2.5 py-1.5 text-[11px] font-medium text-brand hover:bg-brand hover:text-white"
                        >
                          <FontAwesomeIcon icon={faStore} className="h-3 w-3" />
                          Promote
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              type: user.isBanned ? 'unban' : 'ban',
                              user,
                            })
                          }
                          className="inline-flex items-center gap-1 border border-border px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-red-500 hover:text-red-600"
                        >
                          <FontAwesomeIcon icon={user.isBanned ? faCheck : faBan} className="h-3 w-3" />
                          {user.isBanned ? 'Unban' : 'Ban'}
                        </button>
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

      {(detailsLoading || selectedDetails) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-medium text-ink">User Details &amp; Orders</h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setSelectedDetails(null);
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
              selectedDetails && (
                <div className="mt-4 space-y-5 text-sm">
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs uppercase text-muted">Name</dt>
                      <dd className="font-medium text-ink">{selectedDetails.user.name}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase text-muted">Email</dt>
                      <dd className="text-ink-soft">{selectedDetails.user.email}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase text-muted">Phone</dt>
                      <dd className="text-ink-soft">{selectedDetails.user.phone || '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase text-muted">Address</dt>
                      <dd className="text-ink-soft">{selectedDetails.user.address || '—'}</dd>
                    </div>
                  </dl>

                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink">
                      Orders ({selectedDetails.orders.length})
                    </h4>
                    {selectedDetails.orders.length === 0 ? (
                      <p className="text-xs text-muted">No orders placed by this user.</p>
                    ) : (
                      <div className="divide-y divide-border border border-border text-xs">
                        {selectedDetails.orders.map((order) => (
                          <div
                            key={order._id}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                          >
                            <div>
                              <p className="font-medium text-ink">#{order._id}</p>
                              <p className="text-muted">{formatDate(order.createdAt)}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-ink">
                                {formatPrice(order.amount)}
                              </span>
                              <StatusBadge status={order.paymentStatus} />
                              <StatusBadge status={order.status} />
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
        open={Boolean(confirmAction)}
        loading={actionLoading}
        title={
          confirmAction?.type === 'promote'
            ? 'Promote User to Seller'
            : confirmAction?.type === 'ban'
              ? 'Ban User Account'
              : 'Unban User Account'
        }
        description={
          confirmAction?.type === 'promote'
            ? `Promote ${confirmAction.user.name} to an approved seller?`
            : `Are you sure you want to ${confirmAction?.type} ${confirmAction?.user.name}?`
        }
        confirmLabel={
          confirmAction?.type === 'promote'
            ? 'Promote'
            : confirmAction?.type === 'ban'
              ? 'Ban User'
              : 'Unban User'
        }
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />
    </DashboardShell>
  );
}
