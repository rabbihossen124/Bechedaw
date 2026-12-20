import { faLock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { PageBanner } from '@/components/ui/PageBanner';

export default function UnauthorizedPage() {
  return (
    <div>
      <PageBanner
        title="Unauthorized Access"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Unauthorized' }]}
      />
      <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <div className="mb-5 flex h-14 w-14 items-center justify-center border border-border bg-brand-soft text-brand">
          <FontAwesomeIcon icon={faLock} className="h-6 w-6" />
        </div>
        <p className="text-5xl font-bold tracking-tight text-ink sm:text-6xl">403</p>
        <h2 className="mt-4 text-xl font-medium text-ink">
          You don&apos;t have permission to access this page.
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted">
          This area is restricted to authorized accounts. Please sign in with the right role or
          return to the homepage.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
          >
            Back to Home
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand"
          >
            Sign In
          </Link>
        </div>
      </section>
    </div>
  );
}
