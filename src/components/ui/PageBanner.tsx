import Link from 'next/link';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageBannerProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
}

export function PageBanner({ title, breadcrumbs }: PageBannerProps) {
  return (
    <section className="w-full border-b border-border bg-surface-sand py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-medium tracking-wide text-ink md:text-3xl">{title}</h1>
        <nav aria-label="Breadcrumb" className="mt-2.5 flex items-center justify-center gap-2 text-sm text-muted">
          {breadcrumbs.map((item, idx) => (
            <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-2">
              {idx > 0 && <span className="text-muted-light">/</span>}
              {item.href ? (
                <Link href={item.href} className="transition-colors hover:text-brand">
                  {item.label}
                </Link>
              ) : (
                <span className="text-brand">{item.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>
    </section>
  );
}
