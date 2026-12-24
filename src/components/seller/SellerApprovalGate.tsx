'use client';

import {
  faClock,
  faSpinner,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { ReactNode, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import type { IUser, SellerStatus } from '@/types';

interface SellerApprovalGateProps {
  children: ReactNode;
}

export function SellerApprovalGate({ children }: SellerApprovalGateProps) {
  const [status, setStatus] = useState<SellerStatus | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const res = await apiRequest<IUser>('/users/me', { requireAuth: true });
        if (active && res.data) {
          setStatus(res.data.sellerStatus || 'pending');
          setBusinessName(res.data.businessName || '');
        }
      } catch {
        if (active) setStatus('pending');
      } finally {
        if (active) setLoading(false);
      }
    }
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
        <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        <p className="text-xs uppercase tracking-wider text-muted">Checking seller status...</p>
      </div>
    );
  }

  if (status === 'approved') {
    return <>{children}</>;
  }

  const isRejected = status === 'rejected';

  return (
    <div className="mx-auto max-w-2xl border border-border bg-surface p-8 text-center sm:p-10">
      <div
        className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
          isRejected
            ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-300'
            : 'bg-brand-soft text-brand'
        }`}
      >
        <FontAwesomeIcon
          icon={isRejected ? faTriangleExclamation : faClock}
          className="h-5 w-5"
        />
      </div>
      <h2 className="mt-4 text-lg font-medium text-ink">
        {isRejected ? 'Seller Application Rejected' : 'Seller Account Pending Approval'}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        {isRejected
          ? 'Your seller application was not approved. Please review your business details and submit a new application.'
          : `${
              businessName ? `${businessName} is` : 'Your seller account is'
            } currently under review by an admin. Once approved, you can create listings and manage sales here.`}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/become-seller"
          className="inline-flex items-center rounded-[2px] bg-brand px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
        >
          {isRejected ? 'Reapply Now' : 'View Application Status'}
        </Link>
        <Link
          href="/dashboard/seller/profile"
          className="inline-flex items-center rounded-[2px] border border-border-dark px-5 py-2.5 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Profile Settings
        </Link>
      </div>
    </div>
  );
}
