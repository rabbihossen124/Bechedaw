'use client';

import {
  faArrowLeft,
  faChevronLeft,
  faChevronRight,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageBanner } from '@/components/ui/PageBanner';
import { SORT_OPTIONS } from '@/constants/site';
import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ICategory, IListing, IPaginationMeta } from '@/types';

const PAGE_LIMIT = 12;

export default function CategoryDetailsPage() {
  const params = useParams();
  const categoryId = String(params?.id || '');

  const [category, setCategory] = useState<ICategory | null>(null);
  const [allCategories, setAllCategories] = useState<ICategory[]>([]);
  const [listings, setListings] = useState<IListing[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!categoryId) return;
    let active = true;

    async function loadCategoryData() {
      setLoading(true);
      setError('');
      try {
        const [catRes, allCatsRes, listRes] = await Promise.all([
          apiRequest<ICategory>(`/categories/${categoryId}`),
          apiRequest<ICategory[]>('/categories'),
          apiRequest<IListing[]>(
            `/listings?categoryId=${encodeURIComponent(categoryId)}&sort=${encodeURIComponent(sort)}&page=${page}&limit=${PAGE_LIMIT}`,
          ),
        ]);

        if (active) {
          setCategory(catRes.data || null);
          setAllCategories(allCatsRes.data || []);
          setListings(listRes.data || []);
          setMeta(
            listRes.meta || {
              page,
              limit: PAGE_LIMIT,
              total: listRes.data?.length || 0,
              totalPages: 1,
            },
          );
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load this category.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCategoryData();
    return () => {
      active = false;
    };
  }, [categoryId, sort, page]);

  const title = category?.name || 'Category';
  const parentId = category?.parentId || category?._id || '';
  const childCategories = parentId
    ? allCategories.filter((c) => c.parentId === parentId)
    : [];

  return (
    <div>
      <PageBanner
        title={title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Categories', href: '/categories' },
          ...(category?.parentId && category?.parentName
            ? [{ label: category.parentName, href: `/categories/${category.parentId}` }]
            : []),
          { label: title },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-border bg-surface-gray/50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:text-brand"
            >
              <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
              All Categories
            </Link>
            <span className="hidden h-4 w-px bg-border sm:inline-block" />
            <p className="text-xs text-muted">
              Showing <span className="font-medium text-ink">{listings.length}</span> of{' '}
              <span className="font-medium text-ink">{meta.total}</span> listings
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="category-sort" className="text-xs uppercase tracking-wider text-muted">
              Sort by:
            </label>
            <select
              id="category-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {category?.description && (
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted">
            {category.description}
          </p>
        )}

        {childCategories.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <Link
              href={`/categories/${parentId}`}
              className={cn(
                'rounded-[2px] border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider transition-colors',
                categoryId === parentId
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
              )}
            >
              All {allCategories.find((c) => c._id === parentId)?.name || 'Items'}
            </Link>
            {childCategories.map((sub) => (
              <Link
                key={sub._id}
                href={`/categories/${sub._id}`}
                className={cn(
                  'rounded-[2px] border px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider transition-colors',
                  categoryId === sub._id
                    ? 'border-brand bg-brand text-white'
                    : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
                )}
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            title="Category not available"
            description={error}
            actionLabel="Back to Categories"
            actionHref="/categories"
          />
        ) : listings.length === 0 ? (
          <EmptyState
            title="No listings in this category yet"
            description="Check back soon or browse listings across all categories."
            actionLabel="Browse All Listings"
            actionHref="/listings"
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {listings.map((listing) => (
                <ListingCard key={listing._id} listing={listing} />
              ))}
            </div>

            {meta.totalPages > 1 && (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-9 w-9 items-center justify-center border border-border text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <FontAwesomeIcon icon={faChevronLeft} className="h-3 w-3" />
                </button>

                {Array.from({ length: meta.totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={cn(
                        'flex h-9 min-w-[36px] items-center justify-center border px-3 text-xs font-medium transition-colors',
                        meta.page === pageNum
                          ? 'border-brand bg-brand text-white'
                          : 'border-border text-ink hover:border-brand hover:text-brand',
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  className="flex h-9 w-9 items-center justify-center border border-border text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
