'use client';

import {
  faComments,
  faListCheck,
  faLock,
  faRobot,
  faUserCheck,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { motion } from 'motion/react';

const BENEFITS = [
  {
    title: 'Verified Sellers',
    description: 'Every seller account is reviewed and approved by an admin before listing.',
    icon: faUserCheck,
  },
  {
    title: 'Moderated Listings',
    description: 'All product listings go through moderation before appearing publicly.',
    icon: faListCheck,
  },
  {
    title: 'Secure Payments',
    description: 'Online transactions are processed through Stripe and verified server-side.',
    icon: faLock,
  },
  {
    title: 'Community Reviews',
    description: 'Only buyers with delivered orders can leave ratings and honest feedback.',
    icon: faComments,
  },
  {
    title: 'AI Shopping Assistant',
    description: 'Get instant recommendations from real marketplace listings anytime.',
    icon: faRobot,
  },
];

export function WhyChooseUs() {
  return (
    <section className="border-t border-border bg-surface-gray/50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-12 text-center">
          <h2 className="text-2xl font-medium tracking-wide text-ink md:text-3xl">
            Why Choose Bechedaw.com?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
            Built to replace unverified social media buy-and-sell groups with structure and trust.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {BENEFITS.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: index * 0.05 }}
              className="flex h-full flex-col items-center border border-border bg-surface p-6 text-center transition-colors hover:border-brand"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center bg-brand-soft text-brand">
                <FontAwesomeIcon icon={benefit.icon} className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-medium text-ink">{benefit.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">{benefit.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
