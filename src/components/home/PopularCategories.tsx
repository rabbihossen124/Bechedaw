'use client';

import {
  faBookOpen,
  faCar,
  faCouch,
  faLaptop,
  faPlug,
  faShirt,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import type { ICategory } from '@/types';

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('electr') || lower.includes('phone') || lower.includes('laptop')) {
    return faLaptop;
  }
  if (lower.includes('furnit') || lower.includes('chair') || lower.includes('sofa')) {
    return faCouch;
  }
  if (lower.includes('vehic') || lower.includes('car') || lower.includes('bike')) {
    return faCar;
  }
  if (lower.includes('book')) {
    return faBookOpen;
  }
  if (lower.includes('fashion') || lower.includes('cloth')) {
    return faShirt;
  }
  if (lower.includes('appliance') || lower.includes('home')) {
    return faPlug;
  }
  return faTag;
}

export function PopularCategories() {
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const res = await apiRequest<ICategory[]>('/categories');
        if (active) {
          setCategories(res.data || []);
        }
      } catch {
        if (active) {
          setCategories([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="border-t border-border bg-surface-gray/50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-medium tracking-wide text-ink md:text-3xl">
            Popular Categories
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
            Explore organized pre-owned categories from electronics and furniture to books and
            fashion.
          </p>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex h-36 flex-col items-center justify-center border border-border bg-surface p-5"
              >
                <div className="h-10 w-10 animate-pulse bg-surface-gray" />
                <div className="mt-3 h-3.5 w-20 animate-pulse bg-surface-gray" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories available yet"
            description="Categories created by the admin will appear here automatically."
            actionLabel="Browse Listings"
            actionHref="/listings"
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {categories.slice(0, 6).map((category, index) => (
              <motion.div
                key={category._id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.05 }}
              >
                <Link
                  href={`/listings?categoryId=${category._id}`}
                  className="group flex h-full min-h-[156px] flex-col items-center justify-center border border-border bg-surface p-5 text-center transition-colors hover:border-brand"
                >
                  {category.image ? (
                    <div className="mb-3 h-14 w-14 overflow-hidden bg-surface-gray">
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="mb-3 flex h-12 w-12 items-center justify-center bg-surface-sand text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                      <FontAwesomeIcon
                        icon={getCategoryIcon(category.name)}
                        className="h-5 w-5"
                      />
                    </div>
                  )}
                  <h3 className="text-sm font-medium text-ink transition-colors group-hover:text-brand">
                    {category.name}
                  </h3>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
