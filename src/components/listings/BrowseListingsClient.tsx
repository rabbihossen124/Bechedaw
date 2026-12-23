'use client';

import {
  faChevronLeft,
  faChevronRight,
  faMagnifyingGlass,
  faSliders,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/listings/ListingCardSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { CONDITION_OPTIONS, SORT_OPTIONS } from '@/constants/site';
import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { ICategory, IListing, IPaginationMeta } from '@/types';

const PAGE_LIMIT = 9;

export function BrowseListingsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const urlCategoryId = searchParams.get('categoryId') || '';
  const urlCondition = searchParams.get('condition') || '';
  const urlLocation = searchParams.get('location') || '';
  const urlMinPrice = searchParams.get('minPrice') || '';
  const urlMaxPrice = searchParams.get('maxPrice') || '';
  const urlSort = searchParams.get('sort') || 'newest';
  const urlPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [searchCategoryId, setSearchCategoryId] = useState(urlCategoryId);
  const [locationInput, setLocationInput] = useState(urlLocation);
  const [minPriceInput, setMinPriceInput] = useState(urlMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(urlMaxPrice);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<ICategory[]>([]);
  const [listings, setListings] = useState<IListing[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta>({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(urlSearch);
    setSearchCategoryId(urlCategoryId);
    setLocationInput(urlLocation);
    setMinPriceInput(urlMinPrice);
    setMaxPriceInput(urlMaxPrice);
  }, [urlSearch, urlCategoryId, urlLocation, urlMinPrice, urlMaxPrice]);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await apiRequest<ICategory[]>('/categories');
        if (active) setCategories(res.data || []);
      } catch {
        if (active) setCategories([]);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  const updateQuery = useCallback(
    (updates: Record<string, string | number | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === '' || value === undefined) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      }
      if (resetPage) {
        next.delete('page');
      }
      const queryString = next.toString();
      router.push(queryString ? `/listings?${queryString}` : '/listings');
    },
    [router, searchParams],
  );

  useEffect(() => {
    let active = true;

    async function loadListings() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (urlSearch) params.set('search', urlSearch);
        if (urlCategoryId) params.set('categoryId', urlCategoryId);
        if (urlCondition) params.set('condition', urlCondition);
        if (urlLocation) params.set('location', urlLocation);
        if (urlMinPrice) params.set('minPrice', urlMinPrice);
        if (urlMaxPrice) params.set('maxPrice', urlMaxPrice);
        if (urlSort) params.set('sort', urlSort);
        params.set('page', String(urlPage));
        params.set('limit', String(PAGE_LIMIT));

        const res = await apiRequest<IListing[]>(`/listings?${params.toString()}`);
        if (active) {
          setListings(res.data || []);
          setMeta(
            res.meta || {
              page: urlPage,
              limit: PAGE_LIMIT,
              total: res.data?.length || 0,
              totalPages: 1,
            },
          );
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load listings.');
          setListings([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadListings();
    return () => {
      active = false;
    };
  }, [urlSearch, urlCategoryId, urlCondition, urlLocation, urlMinPrice, urlMaxPrice, urlSort, urlPage]);

  function handleSearchBarSubmit(event: FormEvent) {
    event.preventDefault();
    updateQuery({
      search: searchInput.trim() || null,
      categoryId: searchCategoryId || null,
    });
    setMobileFiltersOpen(false);
  }

  function handlePriceSubmit(event: FormEvent) {
    event.preventDefault();
    updateQuery({
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
    setMobileFiltersOpen(false);
  }

  function handleLocationSubmit(event: FormEvent) {
    event.preventDefault();
    updateQuery({ location: locationInput.trim() || null });
    setMobileFiltersOpen(false);
  }

  function handleClearAll() {
    setSearchInput('');
    setSearchCategoryId('');
    setLocationInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    router.push('/listings');
    setMobileFiltersOpen(false);
  }

  const hasActiveFilters = Boolean(
    urlSearch || urlCategoryId || urlCondition || urlLocation || urlMinPrice || urlMaxPrice,
  );

  const mainCategories = categories.filter((c) => !c.parentId);
  const selectedCategory = categories.find((c) => c._id === urlCategoryId);
  const activeParentId = selectedCategory
    ? selectedCategory.parentId || selectedCategory._id
    : '';
  const activeParentCategory = categories.find((c) => c._id === activeParentId);
  const activeSubcategories = activeParentId
    ? categories.filter((c) => c.parentId === activeParentId)
    : [];

  const filterSidebarContent = (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 border-b border-border pb-2 text-xs font-semibold uppercase tracking-widest text-ink">
          Categories
        </h3>
        <ul className="space-y-1.5 text-sm">
          <li>
            <button
              type="button"
              onClick={() => {
                updateQuery({ categoryId: null });
                setMobileFiltersOpen(false);
              }}
              className={cn(
                'w-full py-1 text-left transition-colors',
                !urlCategoryId ? 'font-medium text-brand' : 'text-muted hover:text-brand',
              )}
            >
              All Categories
            </button>
          </li>
          {mainCategories.map((category) => {
            const subcats = categories.filter((c) => c.parentId === category._id);
            const isMainActive = urlCategoryId === category._id;
            const isExpanded = isMainActive || subcats.some((s) => s._id === urlCategoryId);
            return (
              <li key={category._id}>
                <button
                  type="button"
                  onClick={() => {
                    updateQuery({ categoryId: category._id });
                    setMobileFiltersOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between py-1 text-left transition-colors',
                    isMainActive ? 'font-medium text-brand' : 'text-muted hover:text-brand',
                  )}
                >
                  <span>{category.name}</span>
                  {subcats.length > 0 && (
                    <span className="text-[11px] text-muted-light">{subcats.length}</span>
                  )}
                </button>
                {subcats.length > 0 && isExpanded && (
                  <ul className="ml-3 mt-1 space-y-1 border-l border-border pl-3 text-xs">
                    {subcats.map((sub) => (
                      <li key={sub._id}>
                        <button
                          type="button"
                          onClick={() => {
                            updateQuery({ categoryId: sub._id });
                            setMobileFiltersOpen(false);
                          }}
                          className={cn(
                            'w-full py-0.5 text-left transition-colors',
                            urlCategoryId === sub._id
                              ? 'font-medium text-brand'
                              : 'text-muted hover:text-brand',
                          )}
                        >
                          {sub.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h3 className="mb-3 border-b border-border pb-2 text-xs font-semibold uppercase tracking-widest text-ink">
          Condition <span className="font-normal normal-case text-muted">(Optional)</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              updateQuery({ condition: null });
              setMobileFiltersOpen(false);
            }}
            className={cn(
              'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
              !urlCondition
                ? 'border-brand bg-brand text-white'
                : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
            )}
          >
            All
          </button>
          {CONDITION_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                updateQuery({ condition: option.value });
                setMobileFiltersOpen(false);
              }}
              className={cn(
                'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
                urlCondition === option.value
                  ? 'border-brand bg-brand text-white'
                  : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 border-b border-border pb-2 text-xs font-semibold uppercase tracking-widest text-ink">
          Price (৳) <span className="font-normal normal-case text-muted">(Optional)</span>
        </h3>
        <form onSubmit={handlePriceSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              placeholder="Min"
              className="h-9 w-full rounded-[2px] border border-border px-2.5 text-xs text-ink outline-none focus:border-brand"
            />
            <input
              type="number"
              min={0}
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              placeholder="Max"
              className="h-9 w-full rounded-[2px] border border-border px-2.5 text-xs text-ink outline-none focus:border-brand"
            />
          </div>
          <Button type="submit" size="sm" className="w-full">
            Apply Price
          </Button>
        </form>
      </div>

      <div>
        <h3 className="mb-3 border-b border-border pb-2 text-xs font-semibold uppercase tracking-widest text-ink">
          Location <span className="font-normal normal-case text-muted">(Optional)</span>
        </h3>
        <form onSubmit={handleLocationSubmit} className="space-y-2.5">
          <input
            type="text"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="e.g. Dhaka, Chattogram"
            className="h-9 w-full rounded-[2px] border border-border px-3 text-xs text-ink outline-none focus:border-brand"
          />
          <Button type="submit" variant="outline" size="sm" className="w-full">
            Apply Location
          </Button>
        </form>
      </div>

      {hasActiveFilters && (
        <Button type="button" variant="dark" size="sm" onClick={handleClearAll} className="w-full">
          Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">{filterSidebarContent}</aside>

        <div className="min-w-0 lg:col-span-9">
          <form
            onSubmit={handleSearchBarSubmit}
            className="mb-6 flex flex-col gap-2.5 border border-border bg-surface p-3 sm:flex-row sm:items-center"
          >
            <select
              aria-label="Select category to search"
              value={searchCategoryId}
              onChange={(e) => setSearchCategoryId(e.target.value)}
              className="h-10 w-full shrink-0 rounded-[2px] border border-border bg-surface px-3 text-xs text-ink outline-none focus:border-brand sm:w-48"
            >
              <option value="">All Categories</option>
              {mainCategories.map((main) => {
                const subcats = categories.filter((c) => c.parentId === main._id);
                return (
                  <optgroup key={main._id} label={main.name}>
                    <option value={main._id}>All {main.name}</option>
                    {subcats.map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>

            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by product name (e.g. Mobile, Laptop, Pant, Shirt)..."
              className="h-10 min-w-0 flex-1 rounded-[2px] border border-border bg-surface px-3.5 text-xs text-ink outline-none placeholder:text-muted-light focus:border-brand"
            />

            <Button type="submit" size="sm" className="h-10 shrink-0 px-5">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" />
              Search
            </Button>
          </form>

          {mainCategories.length > 0 && (
            <div className="mb-4 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateQuery({ categoryId: null })}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
                    !urlCategoryId
                      ? 'border-brand bg-brand text-white'
                      : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
                  )}
                >
                  All Products
                </button>
                {mainCategories.map((category) => {
                  const isActive =
                    urlCategoryId === category._id || activeParentId === category._id;
                  return (
                    <button
                      key={category._id}
                      type="button"
                      onClick={() => updateQuery({ categoryId: category._id })}
                      className={cn(
                        'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
                        isActive
                          ? 'border-brand bg-brand text-white'
                          : 'border-border bg-surface text-ink-soft hover:border-brand hover:text-brand',
                      )}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>

              {activeSubcategories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 rounded-[2px] bg-surface-sand/55 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => updateQuery({ categoryId: activeParentId })}
                    className={cn(
                      'rounded-full border px-3.5 py-1 text-[11px] font-medium transition-colors',
                      urlCategoryId === activeParentId
                        ? 'border-ink bg-ink text-white'
                        : 'border-border-dark bg-surface text-ink-soft hover:border-brand hover:text-brand',
                    )}
                  >
                    All {activeParentCategory?.name || ''}
                  </button>
                  {activeSubcategories.map((sub) => (
                    <button
                      key={sub._id}
                      type="button"
                      onClick={() => updateQuery({ categoryId: sub._id })}
                      className={cn(
                        'rounded-full border px-3.5 py-1 text-[11px] font-medium transition-colors',
                        urlCategoryId === sub._id
                          ? 'border-ink bg-ink text-white'
                          : 'border-border-dark bg-surface text-ink-soft hover:border-brand hover:text-brand',
                      )}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-surface-gray/50 px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-2 border border-border-dark bg-surface px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-ink lg:hidden"
              >
                <FontAwesomeIcon icon={faSliders} className="h-3 w-3 text-brand" />
                Filters
              </button>
              <p className="text-xs text-muted">
                Showing <span className="font-medium text-ink">{listings.length}</span> of{' '}
                <span className="font-medium text-ink">{meta.total}</span> listings
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <label htmlFor="sort-listings" className="text-xs uppercase tracking-wider text-muted">
                Sort by:
              </label>
              <select
                id="sort-listings"
                value={urlSort}
                onChange={(e) => updateQuery({ sort: e.target.value })}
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

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ListingCardSkeleton key={idx} />
              ))}
            </div>
          ) : error ? (
            <EmptyState title="Could not load listings" description={error} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="No matching listings found"
              description="Try adjusting your category, search keywords, or optional filters."
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'Start Selling'}
              actionHref={hasActiveFilters ? '/listings' : '/become-seller'}
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <ListingCard key={listing._id} listing={listing} />
                ))}
              </div>

              {meta.totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <button
                    type="button"
                    disabled={meta.page <= 1}
                    onClick={() => updateQuery({ page: meta.page - 1 }, false)}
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
                        onClick={() => updateQuery({ page: pageNum }, false)}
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
                    onClick={() => updateQuery({ page: meta.page + 1 }, false)}
                    className="flex h-9 w-9 items-center justify-center border border-border text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next page"
                  >
                    <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close filters backdrop"
            onClick={() => setMobileFiltersOpen(false)}
            className="flex-1 bg-black/40"
          />
          <div className="h-full w-80 max-w-[85vw] overflow-y-auto bg-surface p-6">
            <div className="mb-6 flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Optional Filters
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex h-8 w-8 items-center justify-center text-ink hover:text-brand"
              >
                <FontAwesomeIcon icon={faXmark} className="h-4 w-4" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}
    </section>
  );
}
