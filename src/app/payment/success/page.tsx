'use client';

import {
  faCheckCircle,
  faCircleXmark,
  faSpinner,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PageBanner } from '@/components/ui/PageBanner';
import { apiRequest } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { IOrder, IPayment } from '@/types';

interface VerifyResponse {
  payment: IPayment;
  order: IOrder;
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id') || '';
  const orderIdParam = searchParams.get('order_id') || '';

  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!sessionId) {
      setError('Missing payment session ID.');
      setVerifying(false);
      return;
    }

    let active = true;

    async function verifyPayment() {
      try {
        const res = await apiRequest<VerifyResponse>('/payments/verify-session', {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify({ sessionId }),
        });
        if (active && res.data) {
          setResult(res.data);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to verify payment.');
        }
      } finally {
        if (active) setVerifying(false);
      }
    }

    verifyPayment();
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (verifying) {
    return (
      <div className="border border-border bg-surface p-12 text-center">
        <FontAwesomeIcon icon={faSpinner} className="h-8 w-8 animate-spin text-brand" />
        <h2 className="mt-4 text-xl font-medium text-ink">Verifying your payment...</h2>
        <p className="mt-1.5 text-sm text-muted">
          Please wait while we confirm your transaction with Stripe.
        </p>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="border border-border bg-surface p-10 text-center sm:p-12">
        <FontAwesomeIcon icon={faCircleXmark} className="h-11 w-11 text-red-600" />
        <h2 className="mt-4 text-xl font-medium text-ink">Payment Verification Failed</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          {error || 'We could not confirm this payment yet.'}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {orderIdParam && (
            <Link
              href={`/checkout?orderId=${orderIdParam}`}
              className="inline-flex items-center justify-center rounded-[2px] bg-brand px-6 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
            >
              Retry Payment
            </Link>
          )}
          <Link
            href="/dashboard/user/orders"
            className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-6 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
          >
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-border bg-surface p-8 text-center sm:p-12">
      <FontAwesomeIcon icon={faCheckCircle} className="h-12 w-12 text-green-600" />
      <h2 className="mt-4 text-2xl font-medium text-ink">Payment Successful!</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        Your order has been confirmed and the seller has been notified to ship your item.
      </p>

      <dl className="mx-auto mt-7 max-w-md divide-y divide-border border border-border text-left text-sm">
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Transaction ID</dt>
          <dd className="truncate font-medium text-ink">{result.payment.transactionId}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Order ID</dt>
          <dd className="truncate font-medium text-ink">{result.order._id}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Amount Paid</dt>
          <dd className="font-semibold text-brand">{formatPrice(result.payment.amount)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 px-4 py-3">
          <dt className="text-muted">Order Status</dt>
          <dd className="font-medium capitalize text-ink">{result.order.status}</dd>
        </div>
      </dl>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={`/dashboard/user/orders/${result.order._id}`}
          className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
        >
          View Order Details
        </Link>
        <Link
          href="/listings"
          className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Continue Browsing
        </Link>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div>
      <PageBanner
        title="Payment Confirmation"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Payment Success' }]}
      />
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:py-20">
        <ProtectedRoute>
          <Suspense
            fallback={
              <div className="h-64 animate-pulse border border-border bg-surface-gray" />
            }
          >
            <PaymentSuccessContent />
          </Suspense>
        </ProtectedRoute>
      </section>
    </div>
  );
}
