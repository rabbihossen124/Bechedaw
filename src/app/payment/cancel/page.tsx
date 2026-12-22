'use client';

import { faCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PageBanner } from '@/components/ui/PageBanner';

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id') || '';

  return (
    <div className="border border-border bg-surface p-8 text-center sm:p-12">
      <FontAwesomeIcon icon={faCircleXmark} className="h-12 w-12 text-brand" />
      <h2 className="mt-4 text-2xl font-medium text-ink">Payment Cancelled</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        No charges were made. You can retry completing your payment anytime while the order stays
        pending.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {orderId && (
          <Link
            href={`/checkout?orderId=${orderId}`}
            className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
          >
            Retry Payment
          </Link>
        )}
        <Link
          href="/listings"
          className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Browse Listings
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <div>
      <PageBanner
        title="Payment Cancelled"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Payment Cancelled' }]}
      />
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:py-20">
        <Suspense
          fallback={<div className="h-56 animate-pulse border border-border bg-surface-gray" />}
        >
          <PaymentCancelContent />
        </Suspense>
      </section>
    </div>
  );
}
