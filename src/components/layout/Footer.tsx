'use client';

import {
  faFacebookF,
  faInstagram,
  faLinkedinIn,
  faXTwitter,
} from '@fortawesome/free-brands-svg-icons';
import {
  faEnvelope,
  faLocationDot,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { SITE_CONFIG } from '@/constants/site';

const QUICK_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Browse Listings', href: '/listings' },
  { label: 'Categories', href: '/categories' },
  { label: 'Start Selling', href: '/become-seller' },
];

const INFO_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Terms & Conditions', href: '/about#terms' },
  { label: 'My Account', href: '/dashboard/user' },
];

const SOCIAL_LINKS = [
  { label: 'Facebook', href: 'https://facebook.com', icon: faFacebookF },
  { label: 'X', href: 'https://x.com', icon: faXTwitter },
  { label: 'Instagram', href: 'https://instagram.com', icon: faInstagram },
  { label: 'LinkedIn', href: 'https://linkedin.com', icon: faLinkedinIn },
];

export function Footer() {
  const [email, setEmail] = useState('');

  function handleSubscribe(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error('Please enter your email address.');
      return;
    }
    toast.success('Subscribed to Bechedaw.com updates!');
    setEmail('');
  }

  return (
    <footer className="border-t border-border bg-surface-gray text-ink-soft">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-block text-2xl font-bold tracking-tight text-ink">
              Bechedaw<span className="text-brand">.com</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted">
              A trusted community marketplace where members buy and sell verified pre-owned
              products safely with moderated listings and secure payments.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="flex h-8 w-8 items-center justify-center rounded-[2px] border border-border bg-surface text-ink-soft transition-colors hover:border-brand hover:bg-brand hover:text-white"
                >
                  <FontAwesomeIcon icon={social.icon} className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Information
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {INFO_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink">
              Contact &amp; Newsletter
            </h3>
            <ul className="space-y-2.5 text-sm text-muted">
              <li className="flex items-start gap-2.5">
                <FontAwesomeIcon icon={faLocationDot} className="mt-1 h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{SITE_CONFIG.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faPhone} className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{SITE_CONFIG.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <FontAwesomeIcon icon={faEnvelope} className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{SITE_CONFIG.email}</span>
              </li>
            </ul>

            <form onSubmit={handleSubscribe} className="pt-1">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address for newsletter
              </label>
              <div className="flex">
                <input
                  id="newsletter-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="h-10 min-w-0 flex-1 rounded-l-[2px] border border-r-0 border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
                />
                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-r-[2px] bg-brand px-4 text-[11px] font-medium uppercase tracking-wider text-white transition-colors hover:bg-brand-hover"
                >
                  Subscribe
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} {SITE_CONFIG.name}. All rights reserved.</p>
          <p>Community Buy &amp; Sell Marketplace for Pre-Owned Goods</p>
        </div>
      </div>
    </footer>
  );
}
