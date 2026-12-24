'use client';

import {
  faArrowRightFromBracket,
  faBars,
  faChevronDown,
  faGaugeHigh,
  faListCheck,
  faMagnifyingGlass,
  faShoppingBag,
  faUser,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { faHeart } from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { LogoutButton } from '@/components/ui/LogoutButton';
import { NAV_LINKS, SITE_CONFIG } from '@/constants/site';
import { clearCachedAuthToken } from '@/lib/api';
import { signOut, useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

function getRolePaths(role?: UserRole) {
  if (role === 'admin') {
    return {
      dashboard: '/dashboard/admin',
      orders: '/dashboard/admin/orders',
      profile: '/dashboard/admin',
    };
  }
  if (role === 'seller') {
    return {
      dashboard: '/dashboard/seller',
      orders: '/dashboard/seller/purchases',
      profile: '/dashboard/seller/profile',
    };
  }
  return {
    dashboard: '/dashboard/user',
    orders: '/dashboard/user/orders',
    profile: '/dashboard/user/profile',
  };
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const user = session?.user as
    | {
        name?: string;
        email?: string;
        image?: string | null;
        profileImage?: string;
        role?: UserRole;
      }
    | undefined;

  const role = user?.role || 'user';
  const rolePaths = getRolePaths(role);
  const avatarSrc = user?.profileImage || user?.image || '';

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      router.push(`/listings?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/listings');
    }
    setMobileOpen(false);
  }

  async function handleLogout() {
    try {
      clearCachedAuthToken();
      await signOut();
      setDropdownOpen(false);
      setMobileOpen(false);
      toast.success('Logged out successfully');
      router.push('/');
    } catch {
      toast.error('Failed to log out. Please try again.');
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-surface">
      <div className="bg-brand text-white">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-center px-4 text-[11px] sm:justify-between sm:px-6 sm:text-[12px] lg:px-8">
          <p className="truncate text-center font-normal tracking-wide sm:text-left">
            {SITE_CONFIG.announcement}
          </p>
          <div className="hidden items-center gap-5 sm:flex">
            <Link
              href={role === 'seller' ? '/dashboard/seller' : '/become-seller'}
              className="transition-opacity hover:opacity-85"
            >
              Start Selling
            </Link>
            <span className="text-white/40">|</span>
            <Link href="/contact" className="transition-opacity hover:opacity-85">
              Need Help?
            </Link>
          </div>
        </div>
      </div>

      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="shrink-0 text-xl font-bold tracking-tight text-ink sm:text-2xl"
          >
            Bechedaw<span className="text-brand">.com</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex xl:gap-7">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'whitespace-nowrap text-[12.5px] font-medium uppercase tracking-wider transition-colors',
                    isActive ? 'text-brand' : 'text-ink hover:text-brand',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden items-center border border-border bg-surface-gray/70 transition-colors focus-within:border-brand md:flex"
            >
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-9 w-36 bg-transparent px-3 text-xs text-ink outline-none placeholder:text-muted-light lg:w-40 xl:w-48"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="flex h-9 w-9 items-center justify-center text-muted transition-colors hover:text-brand"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" />
              </button>
            </form>

            {isPending && !user ? (
              <div className="h-8 w-20 animate-pulse bg-surface-gray" />
            ) : user ? (
              <div className="flex items-center gap-2.5 sm:gap-3">
                <ThemeToggle />

                <Link
                  href="/wishlist"
                  aria-label="Wishlist"
                  className="text-ink transition-colors hover:text-brand"
                >
                  <FontAwesomeIcon icon={faHeart} className="h-4 w-4" />
                </Link>

                <div ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    aria-expanded={dropdownOpen}
                    className="flex items-center gap-2 border border-border px-2 py-1 text-xs font-medium text-ink transition-colors hover:border-brand"
                  >
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={user.name || 'User'}
                        className="h-7 w-7 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-sand text-[11px] font-semibold uppercase text-brand">
                        {(user.name || user.email || 'U').charAt(0)}
                      </span>
                    )}
                    <span className="hidden max-w-[90px] truncate sm:inline">
                      {user.name || 'Account'}
                    </span>
                    <FontAwesomeIcon icon={faChevronDown} className="h-2.5 w-2.5 text-muted" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 border border-border bg-surface py-1.5 shadow-sm">
                      <div className="border-b border-border px-4 py-2.5">
                        <p className="truncate text-sm font-medium text-ink">
                          {user.name || 'Member'}
                        </p>
                        <p className="truncate text-xs text-muted">{user.email}</p>
                        <span className="mt-1 inline-block bg-brand-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-brand">
                          {role}
                        </span>
                      </div>

                      <div className="py-1">
                        <Link
                          href={rolePaths.dashboard}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
                        >
                          <FontAwesomeIcon icon={faGaugeHigh} className="h-3.5 w-4 text-muted" />
                          Dashboard
                        </Link>

                        {role === 'seller' && (
                          <Link
                            href="/dashboard/seller/listings"
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
                          >
                            <FontAwesomeIcon icon={faListCheck} className="h-3.5 w-4 text-muted" />
                            My Listings
                          </Link>
                        )}

                        <Link
                          href={rolePaths.orders}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
                        >
                          <FontAwesomeIcon icon={faShoppingBag} className="h-3.5 w-4 text-muted" />
                          My Orders
                        </Link>

                        <Link
                          href={rolePaths.profile}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
                        >
                          <FontAwesomeIcon icon={faUser} className="h-3.5 w-4 text-muted" />
                          Profile Settings
                        </Link>
                      </div>

                      <div className="border-t border-border pt-1">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-ink-soft transition-colors hover:bg-surface-gray hover:text-brand"
                        >
                          <FontAwesomeIcon
                            icon={faArrowRightFromBracket}
                            className="h-3.5 w-4 text-muted"
                          />
                          Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="hidden sm:block">
                  <LogoutButton onClick={handleLogout} />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <ThemeToggle />
                <div className="hidden items-center gap-2.5 sm:flex">
                  <Link
                    href="/login"
                    className="px-3 py-2 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:text-brand"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-[2px] bg-brand px-4 py-2 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="flex h-9 w-9 items-center justify-center border border-border text-ink transition-colors hover:border-brand hover:text-brand lg:hidden"
            >
              <FontAwesomeIcon icon={mobileOpen ? faXmark : faBars} className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-border bg-surface lg:hidden">
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-5 sm:px-6">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border border-border bg-surface-gray/70 focus-within:border-brand"
            >
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-10 flex-1 bg-transparent px-3 text-sm text-ink outline-none placeholder:text-muted-light"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="flex h-10 w-10 items-center justify-center bg-brand text-white"
              >
                <FontAwesomeIcon icon={faMagnifyingGlass} className="h-4 w-4" />
              </button>
            </form>

            <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-border/70">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href === '/'
                    ? pathname === '/'
                    : pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      'py-2.5 text-xs font-medium uppercase tracking-wider transition-colors',
                      isActive ? 'text-brand' : 'text-ink hover:text-brand',
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <div className="flex items-center justify-between border-t border-border pt-3 sm:hidden">
                <span className="text-xs font-medium text-muted">Account</span>
                <LogoutButton onClick={handleLogout} />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center rounded-[2px] bg-brand px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
