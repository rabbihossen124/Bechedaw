'use client';

import { motion } from 'motion/react';
import Link from 'next/link';

export function SellCtaSection() {
  return (
    <section className="border-t border-border bg-surface-sand">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mx-auto flex max-w-5xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:py-20"
      >
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">
          Turn Unused Items Into Cash
        </p>
        <h2 className="mt-2 max-w-2xl text-2xl font-medium tracking-tight text-ink sm:text-3xl">
          Ready to sell something to your community?
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
          Apply for a verified seller account, post your approved listings for free, and receive
          secure payments through Stripe.
        </p>
        <div className="mt-8 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center sm:gap-3.5">
          <Link
            href="/become-seller"
            className="inline-flex items-center justify-center rounded-[2px] bg-brand px-8 py-3.5 text-xs font-medium uppercase tracking-widest text-white transition-colors hover:bg-brand-hover"
          >
            Start Selling Today
          </Link>
          <Link
            href="/listings"
            className="inline-flex items-center justify-center rounded-[2px] border border-ink px-8 py-3.5 text-xs font-medium uppercase tracking-widest text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            Browse Marketplace
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
