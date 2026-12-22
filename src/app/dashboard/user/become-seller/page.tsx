'use client';

import {
  faCheckCircle,
  faClock,
  faFileImage,
  faSpinner,
  faTrash,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import type { ISellerApplication, SellerStatus, UserRole } from '@/types';

interface ApplicationStatusResponse {
  role: UserRole;
  sellerStatus?: SellerStatus;
  application: ISellerApplication | null;
}

export default function UserBecomeSellerPage() {
  const router = useRouter();
  const [statusData, setStatusData] = useState<ApplicationStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreview, setDocPreview] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<ApplicationStatusResponse>('/seller-applications/me', {
        requireAuth: true,
      });
      if (res.data) {
        setStatusData(res.data);
        if (res.data.role === 'seller' && res.data.sellerStatus === 'approved') {
          router.replace('/dashboard/seller');
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load application status.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    return () => {
      if (docPreview) URL.revokeObjectURL(docPreview);
    };
  }, [docPreview]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Document image must be 5 MB or smaller.');
      return;
    }
    if (docPreview) URL.revokeObjectURL(docPreview);
    setDocFile(file);
    setDocPreview(URL.createObjectURL(file));
  }

  function handleRemoveFile() {
    if (docPreview) URL.revokeObjectURL(docPreview);
    setDocFile(null);
    setDocPreview('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (businessName.trim().length < 2) {
      toast.error('Business name must be at least 2 characters.');
      return;
    }
    if (businessDescription.trim().length < 10) {
      toast.error('Business description must be at least 10 characters.');
      return;
    }
    if (!docFile) {
      toast.error('Please upload your NID or verification document image.');
      return;
    }

    setIsSubmitting(true);
    try {
      setIsUploading(true);
      let documentUrl = '';
      try {
        documentUrl = await uploadImageToImgBB(docFile);
      } finally {
        setIsUploading(false);
      }

      await apiRequest<ISellerApplication>('/seller-applications', {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          nidOrDocument: documentUrl,
        }),
      });

      toast.success('Seller application submitted for admin review.');
      setBusinessName('');
      setBusinessDescription('');
      handleRemoveFile();
      await loadStatus();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit application.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const application = statusData?.application;
  const isApprovedSeller =
    statusData?.role === 'seller' && statusData?.sellerStatus === 'approved';

  return (
    <DashboardShell
      role="user"
      title="Become a Seller"
      subtitle="Apply to sell pre-owned items on Bechedaw.com"
    >
      <div className="max-w-3xl">
        {loading ? (
          <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 border border-border bg-surface">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            <p className="text-xs uppercase tracking-wider text-muted">Checking status...</p>
          </div>
        ) : isApprovedSeller ? (
          <div className="border border-border bg-surface p-8 text-center">
            <FontAwesomeIcon icon={faCheckCircle} className="h-9 w-9 text-green-600" />
            <h2 className="mt-3 text-lg font-medium text-ink">You&apos;re an Approved Seller</h2>
            <p className="mt-1 text-sm text-muted">Redirecting you to your seller dashboard...</p>
            <Link
              href="/dashboard/seller"
              className="mt-5 inline-flex items-center rounded-[2px] bg-brand px-6 py-2.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-brand-hover"
            >
              Open Seller Dashboard
            </Link>
          </div>
        ) : application?.status === 'pending' ? (
          <div className="border border-border bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faClock} className="h-5 w-5 text-brand" />
                <h2 className="text-base font-medium text-ink">Application Under Review</h2>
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
              Our admin team is reviewing your application. Once approved, your seller dashboard
              will unlock automatically.
            </p>
          </div>
        ) : (
          <div className="border border-border bg-surface p-6 sm:p-8">
            {application?.status === 'rejected' && (
              <div className="mb-6 flex items-start gap-3 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className="mt-0.5 h-4 w-4 shrink-0"
                />
                <p>
                  Your previous application was rejected. Update your details and upload a clear
                  verification document to reapply.
                </p>
              </div>
            )}

            <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
              Seller Verification Form
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="user-business-name"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Business / Shop Name
                </label>
                <input
                  id="user-business-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Dhaka Pre-Owned Electronics"
                  className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>

              <div>
                <label
                  htmlFor="user-business-desc"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Business Description
                </label>
                <textarea
                  id="user-business-desc"
                  rows={4}
                  required
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Tell buyers what kinds of pre-owned products you sell..."
                  className="w-full rounded-[2px] border border-border p-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-ink">
                  NID / Verification Document Photo
                </label>
                <div className="flex flex-col gap-4 border border-dashed border-border-dark bg-surface-gray/50 p-4 sm:flex-row sm:items-center">
                  {docPreview ? (
                    <img
                      src={docPreview}
                      alt="Document preview"
                      className="h-24 w-36 shrink-0 border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-36 shrink-0 items-center justify-center border border-border bg-surface text-muted">
                      <FontAwesomeIcon icon={faFileImage} className="h-6 w-6" />
                    </div>
                  )}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-border-dark bg-surface px-4 py-2 text-xs font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand">
                        <FontAwesomeIcon icon={faFileImage} className="h-3.5 w-3.5" />
                        {docPreview ? 'Change Document' : 'Upload from Device'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="sr-only"
                        />
                      </label>
                      {docPreview && (
                        <button
                          type="button"
                          onClick={handleRemoveFile}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted hover:text-red-600"
                        >
                          <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                          Remove
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-muted">
                      JPG, PNG or WebP from your PC or phone gallery (max 5 MB).
                    </p>
                  </div>
                </div>
              </div>

              <Button type="submit" size="lg" disabled={isSubmitting}>
                {(isSubmitting || isUploading) && (
                  <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                )}
                {isUploading
                  ? 'Uploading document...'
                  : isSubmitting
                    ? 'Submitting...'
                    : 'Submit Application'}
              </Button>
            </form>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
