'use client';

import {
  faCheckCircle,
  faClock,
  faShieldHalved,
  faSpinner,
  faStore,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { SessionUser } from '@/components/auth/ProtectedRoute';
import { Button } from '@/components/ui/Button';
import { PageBanner } from '@/components/ui/PageBanner';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { formatDate } from '@/lib/format';
import type { ISellerApplication, SellerStatus, UserRole } from '@/types';

interface ApplicationStatusResponse {
  role: UserRole;
  sellerStatus?: SellerStatus;
  application: ISellerApplication | null;
}

export default function BecomeSellerPage() {
  const { data: session, isPending: sessionPending } = useSession();
  const user = session?.user as SessionUser | undefined;

  const [statusData, setStatusData] = useState<ApplicationStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadApplicationStatus = useCallback(async () => {
    if (!user) return;
    setLoadingStatus(true);
    try {
      const res = await apiRequest<ApplicationStatusResponse>('/seller-applications/me', {
        requireAuth: true,
      });
      if (res.data) {
        setStatusData(res.data);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load application status.';
      toast.error(message);
    } finally {
      setLoadingStatus(false);
    }
  }, [user]);

  useEffect(() => {
    if (!sessionPending && user) {
      loadApplicationStatus();
    }
  }, [sessionPending, user, loadApplicationStatus]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg('');

    const trimmedName = businessName.trim();
    const trimmedDesc = businessDescription.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Business name must be at least 2 characters.');
      return;
    }
    if (trimmedDesc.length < 10) {
      setErrorMsg('Business description must be at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiRequest<ISellerApplication>('/seller-applications', {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          businessName: trimmedName,
          businessDescription: trimmedDesc,
        }),
      });

      toast.success('Seller application submitted for admin review!');
      setBusinessName('');
      setBusinessDescription('');
      await loadApplicationStatus();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to submit seller application.';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const currentRole = statusData?.role || user?.role || 'user';
  const currentSellerStatus = statusData?.sellerStatus || user?.sellerStatus;
  const application = statusData?.application;

  return (
    <div>
      <PageBanner
        title="Become a Seller"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Become a Seller' }]}
      />

      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10 grid gap-6 border border-border bg-surface-gray/50 p-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <FontAwesomeIcon icon={faStore} className="mt-1 h-4 w-4 text-brand" />
            <div>
              <h3 className="text-sm font-medium text-ink">Free Listings</h3>
              <p className="mt-1 text-xs text-muted">
                Submit your pre-owned items with zero upfront listing fees.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FontAwesomeIcon icon={faShieldHalved} className="mt-1 h-4 w-4 text-brand" />
            <div>
              <h3 className="text-sm font-medium text-ink">Verified Badge</h3>
              <p className="mt-1 text-xs text-muted">
                Admin review builds buyer trust and protects the community.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FontAwesomeIcon icon={faCheckCircle} className="mt-1 h-4 w-4 text-brand" />
            <div>
              <h3 className="text-sm font-medium text-ink">Secure Payments</h3>
              <p className="mt-1 text-xs text-muted">
                Track every paid order cleanly inside your seller dashboard.
              </p>
            </div>
          </div>
        </div>

        {sessionPending || (user && loadingStatus && !statusData) ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 border border-border bg-surface">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            <p className="text-xs uppercase tracking-wider text-muted">Loading status...</p>
          </div>
        ) : !user ? (
          <div className="border border-border bg-surface p-8 text-center sm:p-12">
            <h2 className="text-xl font-medium text-ink">Sign in to start selling</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Already have a buyer account? Sign in to submit your seller verification. New here?
              Register and select &ldquo;Sell&rdquo;.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login?callbackUrl=/become-seller"
                className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
              >
                Sign In to Apply
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
              >
                Create Seller Account
              </Link>
            </div>
          </div>
        ) : currentRole === 'admin' ? (
          <div className="border border-border bg-surface p-8 text-center sm:p-12">
            <h2 className="text-xl font-medium text-ink">Admin Account</h2>
            <p className="mt-2 text-sm text-muted">
              Admin accounts manage seller applications rather than applying as sellers.
            </p>
            <Link
              href="/dashboard/admin"
              className="mt-6 inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
            >
              Open Admin Dashboard
            </Link>
          </div>
        ) : currentRole === 'seller' && currentSellerStatus === 'approved' ? (
          <div className="border border-border bg-surface p-8 text-center sm:p-12">
            <FontAwesomeIcon icon={faCheckCircle} className="h-10 w-10 text-green-600" />
            <h2 className="mt-4 text-xl font-medium text-ink">You&apos;re an Approved Seller</h2>
            <p className="mt-2 text-sm text-muted">
              Your seller account is verified. Start listing your products and managing sales.
            </p>
            <Link
              href="/dashboard/seller"
              className="mt-6 inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
            >
              Go to Seller Dashboard
            </Link>
          </div>
        ) : application?.status === 'pending' ? (
          <div className="border border-border bg-surface p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <FontAwesomeIcon icon={faClock} className="h-5 w-5 text-brand" />
                <h2 className="text-lg font-medium text-ink">Application Under Review</h2>
              </div>
              <span className="bg-brand-soft px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-brand">
                Pending
              </span>
            </div>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Business Name</dt>
                <dd className="mt-1 font-medium text-ink">{application.businessName}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">Submitted On</dt>
                <dd className="mt-1 text-ink-soft">{formatDate(application.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wider text-muted">Description</dt>
                <dd className="mt-1 text-muted">{application.businessDescription}</dd>
              </div>
            </dl>
            <p className="mt-6 text-xs text-muted">
              Our admin team is reviewing your documents. Once approved, you will unlock listing
              creation and your full seller dashboard.
            </p>
          </div>
        ) : (
          <div className="border border-border bg-surface p-6 sm:p-10">
            {application?.status === 'rejected' && (
              <div className="mb-6 flex items-start gap-3 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <p>
                  Your previous seller application was rejected. Please review your business details
                  and submit an updated application.
                </p>
              </div>
            )}

            <div className="mb-6">
              <h2 className="text-xl font-medium text-ink">Seller Application Form</h2>
              <p className="mt-1 text-sm text-muted">
                Provide your business details to apply as a seller on Bechedaw.com.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="business-name"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Business / Shop Name
                </label>
                <input
                  id="business-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Dhaka Pre-Owned Electronics"
                  className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                />
              </div>

              <div>
                <label
                  htmlFor="business-description"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Business Description
                </label>
                <textarea
                  id="business-description"
                  required
                  rows={4}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Tell buyers what kinds of pre-owned products you sell..."
                  className="w-full rounded-[2px] border border-border bg-surface p-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                />
              </div>

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
                {isSubmitting && (
                  <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                )}
                {isSubmitting ? 'Submitting...' : 'Submit Application'}
              </Button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
