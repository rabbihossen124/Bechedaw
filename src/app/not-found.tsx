import { faCompass } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { PageBanner } from '@/components/ui/PageBanner';

export default function NotFound() {
  return (
    <div>
      <PageBanner
        title="Page Not Found"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: '404' }]}
      />
      <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <div className="mb-5 flex h-14 w-14 items-center justify-center border border-border bg-surface-gray text-brand">
          <FontAwesomeIcon icon={faCompass} className="h-6 w-6" />
        </div>
        <p className="text-6xl font-bold tracking-tight text-ink sm:text-7xl">404</p>
        <h2 className="mt-4 text-xl font-medium text-ink">
          We couldn&apos;t find the page you&apos;re looking for.
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted">
          The page may have been moved, deleted, or the link you followed might be incorrect.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
          >
            Back to Home
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
          >
            Browse Listings
          </Link>
        </div>
      </section>
    </div>
  );
}
