'use client';

import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import type { SellerStatus, UserRole } from '@/types';

export interface SessionUser {
  id: string;
  name?: string;
  email?: string;
  image?: string | null;
  profileImage?: string;
  role?: UserRole;
  sellerStatus?: SellerStatus;
  businessName?: string;
  businessDescription?: string;
}

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  fallback?: ReactNode;
}

export function ProtectedRoute({ children, allowedRoles, fallback }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  const user = session?.user as SessionUser | undefined;
  const userRole: UserRole = user?.role || 'user';
  const isRoleAllowed = !allowedRoles || allowedRoles.includes(userRole);

  useEffect(() => {
    if (isPending) return;

    if (!user) {
      const callbackUrl = encodeURIComponent(pathname || '/');
      router.replace(`/login?callbackUrl=${callbackUrl}`);
      return;
    }

    if (!isRoleAllowed) {
      router.replace('/unauthorized');
    }
  }, [isPending, user, isRoleAllowed, pathname, router]);

  if (isPending) {
    return (
      fallback ?? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 py-16">
          <FontAwesomeIcon icon={faSpinner} className="h-6 w-6 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Verifying session...</p>
        </div>
      )
    );
  }

  if (!user || !isRoleAllowed) {
    return (
      fallback ?? (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 py-16">
          <FontAwesomeIcon icon={faSpinner} className="h-6 w-6 animate-spin text-brand" />
          <p className="text-xs uppercase tracking-wider text-muted">Redirecting...</p>
        </div>
      )
    );
  }

  return <>{children}</>;
}
