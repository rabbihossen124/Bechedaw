'use client';

import {
  faArrowRight,
  faBookOpen,
  faCar,
  faCouch,
  faLaptop,
  faPlug,
  faShirt,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageBanner } from '@/components/ui/PageBanner';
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

export default function CategoriesPage() {
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const res = await apiRequest<ICategory[]>('/categories');
        if (active) {
          setCategories(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load categories.');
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
    <div>
      <PageBanner
        title="Categories"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Categories' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-medium tracking-wide text-ink md:text-3xl">
            Browse by Category
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
            Select a category to explore approved pre-owned listings tailored to what you need.
          </p>
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex h-full flex-col border border-border bg-surface">
                <div className="aspect-[16/10] w-full animate-pulse bg-surface-gray" />
                <div className="p-5">
                  <div className="h-5 w-1/2 animate-pulse bg-surface-gray" />
                  <div className="mt-2 h-3.5 w-full animate-pulse bg-surface-gray" />
                  <div className="mt-4 h-3.5 w-24 animate-pulse bg-surface-gray" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Could not load categories"
            description={error}
            actionLabel="Browse All Listings"
            actionHref="/listings"
          />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description="Active product categories created by the admin will appear here."
            actionLabel="Explore Listings"
            actionHref="/listings"
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories
              .filter((category) => !category.parentId)
              .map((category) => {
                const subcats = categories.filter((c) => c.parentId === category._id);
                return (
                  <div
                    key={category._id}
                    className="group flex h-full flex-col border border-border bg-surface transition-colors hover:border-brand"
                  >
                    <Link
                      href={`/categories/${category._id}`}
                      className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-surface-sand/70"
                    >
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-16 w-16 items-center justify-center bg-surface text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                          <FontAwesomeIcon
                            icon={getCategoryIcon(category.name)}
                            className="h-7 w-7"
                          />
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <Link
                        href={`/categories/${category._id}`}
                        className="text-base font-medium text-ink transition-colors hover:text-brand"
                      >
                        {category.name}
                      </Link>
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted">
                        {category.description ||
                          `Browse verified pre-owned items in ${category.name}.`}
                      </p>

                      {subcats.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {subcats.map((sub) => (
                            <Link
                              key={sub._id}
                              href={`/categories/${sub._id}`}
                              className="rounded-[2px] border border-border bg-surface-gray/60 px-2 py-0.5 text-[11px] text-ink-soft transition-colors hover:border-brand hover:text-brand"
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="mt-auto pt-4">
                        <Link
                          href={`/categories/${category._id}`}
                          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-brand"
                        >
                          Explore Category
                          <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>
    </div>
  );
}
