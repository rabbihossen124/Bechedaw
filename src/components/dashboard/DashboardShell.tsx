'use client';

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowRightFromBracket,
  faBars,
  faBoxOpen,
  faCreditCard,
  faGaugeHigh,
  faGear,
  faGlobe,
  faHeart,
  faListCheck,
  faPlusCircle,
  faReceipt,
  faShoppingBag,
  faStar,
  faStore,
  faTags,
  faUser,
  faUsers,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ProtectedRoute, type SessionUser } from '@/components/auth/ProtectedRoute';
import { clearCachedAuthToken } from '@/lib/api';
import { signOut, useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: IconDefinition;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  user: [
    { label: 'Overview', href: '/dashboard/user', icon: faGaugeHigh },
    { label: 'My Orders', href: '/dashboard/user/orders', icon: faShoppingBag },
    { label: 'Wishlist', href: '/dashboard/user/wishlist', icon: faHeart },
    { label: 'My Reviews', href: '/dashboard/user/reviews', icon: faStar },
    { label: 'Become a Seller', href: '/dashboard/user/become-seller', icon: faStore },
    { label: 'Profile Settings', href: '/dashboard/user/profile', icon: faGear },
  ],
  seller: [
    { label: 'Overview', href: '/dashboard/seller', icon: faGaugeHigh },
    { label: 'My Listings', href: '/dashboard/seller/listings', icon: faListCheck },
    { label: 'Create Listing', href: '/dashboard/seller/listings/create', icon: faPlusCircle },
    { label: 'My Sales', href: '/dashboard/seller/sales', icon: faReceipt },
    { label: 'My Purchases', href: '/dashboard/seller/purchases', icon: faShoppingBag },
    { label: 'Profile Settings', href: '/dashboard/seller/profile', icon: faGear },
  ],
  admin: [
    { label: 'Overview', href: '/dashboard/admin', icon: faGaugeHigh },
    { label: 'Manage Users', href: '/dashboard/admin/users', icon: faUsers },
    { label: 'Manage Sellers', href: '/dashboard/admin/sellers', icon: faStore },
    { label: 'Manage Listings', href: '/dashboard/admin/listings', icon: faBoxOpen },
    { label: 'Manage Categories', href: '/dashboard/admin/categories', icon: faTags },
    { label: 'Manage Orders', href: '/dashboard/admin/orders', icon: faShoppingBag },
    { label: 'Transactions', href: '/dashboard/admin/transactions', icon: faCreditCard },
    { label: 'Manage Reviews', href: '/dashboard/admin/reviews', icon: faStar },
    { label: 'Settings', href: '/dashboard/admin/settings', icon: faGear },
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Buyer Dashboard',
  seller: 'Seller Dashboard',
  admin: 'Admin Dashboard',
};

interface DashboardShellProps {
  role: UserRole;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function DashboardShell({ role, title, subtitle, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user as SessionUser | undefined;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navItems = ROLE_NAV_ITEMS[role];
  const avatarSrc = user?.profileImage || user?.image || '';

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      clearCachedAuthToken();
      await signOut();
      toast.success('Logged out successfully');
      router.push('/');
    } catch {
      toast.error('Failed to log out. Please try again.');
    }
  }

  function isItemActive(href: string) {
    const baseDashboard = `/dashboard/${role}`;
    if (href === baseDashboard) {
      return pathname === baseDashboard;
    }
    if (href === '/dashboard/seller/listings') {
      return (
        pathname === href ||
        (pathname.startsWith('/dashboard/seller/listings/') &&
          !pathname.startsWith('/dashboard/seller/listings/create'))
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-[70px] items-center justify-between border-b border-border px-5">
        <Link href="/" className="text-xl font-bold tracking-tight text-ink">
          Bechedaw<span className="text-brand">.com</span>
        </Link>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="flex h-8 w-8 items-center justify-center text-muted hover:text-ink lg:hidden"
        >
          <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-border bg-surface-sand/50 px-5 py-3">
        <p className="text-[11px] font-medium uppercase tracking-widest text-brand">
          {ROLE_LABELS[role]}
        </p>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const active = isItemActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-[2px] border-l-2 px-3 py-2.5 text-xs font-medium uppercase tracking-wider transition-all duration-200',
                    active
                      ? 'border-brand bg-brand/10 text-brand'
                      : 'border-transparent text-ink-soft hover:border-brand/40 hover:bg-brand/[0.04] hover:text-brand',
                  )}
                >
                  <FontAwesomeIcon
                    icon={item.icon}
                    className={cn(
                      'h-3.5 w-4 shrink-0 transition-colors',
                      active ? 'text-brand' : 'text-muted',
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="space-y-1 border-t border-border p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-xs font-medium uppercase tracking-wider text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
        >
          <FontAwesomeIcon icon={faGlobe} className="h-3.5 w-4 shrink-0 text-muted" />
          Back to Site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-[2px] px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
        >
          <FontAwesomeIcon
            icon={faArrowRightFromBracket}
            className="h-3.5 w-4 shrink-0 text-muted"
          />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <ProtectedRoute allowedRoles={[role]}>
      <div className="flex min-h-screen w-full bg-surface-gray/40">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border lg:block">
          {sidebarContent}
        </aside>

        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="h-full w-64 max-w-[82vw] border-r border-border shadow-lg">
              {sidebarContent}
            </div>
            <button
              type="button"
              aria-label="Close sidebar overlay"
              onClick={() => setSidebarOpen(false)}
              className="flex-1 bg-black/40"
            />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open sidebar"
                onClick={() => setSidebarOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-border text-ink hover:border-brand hover:text-brand lg:hidden"
              >
                <FontAwesomeIcon icon={faBars} className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-medium text-ink sm:text-lg">{title}</h1>
                {subtitle && <p className="hidden truncate text-xs text-muted sm:block">{subtitle}</p>}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name || 'User'}
                  className="h-9 w-9 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-sand text-xs font-semibold uppercase text-brand">
                  <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5" />
                </span>
              )}
              <div className="hidden text-right sm:block">
                <p className="max-w-[140px] truncate text-xs font-medium text-ink">
                  {user?.name || 'Account'}
                </p>
                <p className="text-[11px] uppercase tracking-wider text-muted">{role}</p>
              </div>
            </div>
          </header>

          <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
