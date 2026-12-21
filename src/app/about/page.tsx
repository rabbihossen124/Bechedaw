import {
  faCheckCircle,
  faComments,
  faLock,
  faUserShield,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { Testimonials } from '@/components/home/Testimonials';
import { PageBanner } from '@/components/ui/PageBanner';

const HIGHLIGHTS = [
  { value: '3', label: 'Dedicated Roles' },
  { value: '100%', label: 'Moderated Listings' },
  { value: 'Stripe', label: 'Verified Payments' },
  { value: '24/7', label: 'AI Assistant' },
];

const PILLARS = [
  {
    icon: faUserShield,
    title: 'Verified Community',
    description: 'Every seller goes through admin verification before publishing a product.',
  },
  {
    icon: faCheckCircle,
    title: 'Quality Moderation',
    description: 'Listings are reviewed before appearing publicly to keep the marketplace clean.',
  },
  {
    icon: faLock,
    title: 'Protected Checkout',
    description: 'Payments are verified on the backend with duplicate-payment protection.',
  },
  {
    icon: faComments,
    title: 'Authentic Reviews',
    description: 'Buyers can review sellers only after receiving a delivered order.',
  },
];

export default function AboutPage() {
  return (
    <div>
      <PageBanner
        title="About Us"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'About Us' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden border border-border bg-surface-sand">
              <img
                src="/images/hero-banner.jpg"
                alt="Minimalist pre-owned living room"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">
              Welcome to Bechedaw.com
            </p>
            <h2 className="mt-2.5 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              A Safer Way to Buy and Sell Pre-Owned Goods
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Bechedaw.com brings structure and accountability to second-hand trading. Instead of
              unverified social media groups and risky manual transfers, every seller is reviewed,
              every listing is moderated, and every online transaction is verified server-side.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Whether you are clearing out items you no longer use or searching for dependable
              pre-owned finds at a fair price, Bechedaw.com connects buyers and sellers in one
              organized space.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/listings"
                className="inline-flex items-center justify-center rounded-[2px] bg-brand px-7 py-3 text-xs font-medium uppercase tracking-widest text-white transition-colors hover:bg-brand-hover"
              >
                Explore Listings
              </Link>
              <Link
                href="/become-seller"
                className="inline-flex items-center justify-center rounded-[2px] border border-border-dark px-7 py-3 text-xs font-medium uppercase tracking-widest text-ink transition-colors hover:border-brand hover:text-brand"
              >
                Start Selling
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-6 border-y border-border py-10 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((item) => (
            <div key={item.label} className="text-center">
              <p className="text-3xl font-semibold text-ink">{item.value}</p>
              <p className="mt-1 text-xs uppercase tracking-wider text-muted">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <div key={pillar.title} className="border border-border bg-surface p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center bg-surface-sand text-brand">
                <FontAwesomeIcon icon={pillar.icon} className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-medium text-ink">{pillar.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">{pillar.description}</p>
            </div>
          ))}
        </div>
      </section>

      <Testimonials />

      <section id="terms" className="border-t border-border bg-surface-gray/50">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-xl font-medium text-ink">Terms &amp; Marketplace Guidelines</h2>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-muted">
            <p>
              1. All seller accounts must complete admin verification before publishing listings.
            </p>
            <p>
              2. Listed products must accurately describe their condition, pricing, and location.
              Misleading or prohibited items may be rejected or removed by platform admins.
            </p>
            <p>
              3. Online payments are processed through Stripe and confirmed server-side. Buyers
              should mark orders as delivered only after receiving their item.
            </p>
            <p>
              4. Reviews are limited to one verified submission per delivered order. Abusive or
              fraudulent reviews may be removed by administrators.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
