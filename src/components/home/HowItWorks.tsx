'use client';

import {
  faBoxOpen,
  faShieldHalved,
  faStar,
  faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { motion } from 'motion/react';

const STEPS = [
  {
    number: '01',
    title: 'Create Your Account',
    description: 'Sign up as a Buyer or apply as a Seller in just a minute.',
    icon: faUserPlus,
  },
  {
    number: '02',
    title: 'List or Browse Items',
    description: 'Post pre-owned products for approval or search verified listings.',
    icon: faBoxOpen,
  },
  {
    number: '03',
    title: 'Complete Secure Payment',
    description: 'Pay online through Stripe with full server-side verification.',
    icon: faShieldHalved,
  },
  {
    number: '04',
    title: 'Receive & Review',
    description: 'Confirm delivery and leave a rating to help the community.',
    icon: faStar,
  },
];

export function HowItWorks() {
  return (
    <section className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-12 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand">
            Simple Process
          </p>
          <h2 className="mt-2 text-2xl font-medium tracking-wide text-ink md:text-3xl">
            How Bechedaw.com Works
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: index * 0.06 }}
              className="relative flex h-full flex-col border border-border bg-surface p-6"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center bg-surface-sand text-brand">
                  <FontAwesomeIcon icon={step.icon} className="h-4 w-4" />
                </div>
                <span className="text-2xl font-semibold text-border-dark">{step.number}</span>
              </div>
              <h3 className="text-base font-medium text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
