'use client';

import { faArrowLeft, faImage, faSpinner, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/seller/SellerApprovalGate';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import type { ICategory, IListing, ListingCondition } from '@/types';

const CONDITION_OPTIONS: { value: ListingCondition; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
];

interface EditableImage {
  url: string;
  file?: File;
}

function EditListingContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const listingId = params?.id;

  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [title, setTitle] = useState('');
  const [mainCategoryId, setMainCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [condition, setCondition] = useState<ListingCondition>('like-new');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<EditableImage[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let active = true;

    async function loadData() {
      setLoading(true);
      try {
        const [catRes, listRes] = await Promise.all([
          apiRequest<ICategory[]>('/categories'),
          apiRequest<IListing[]>('/listings/my-listings?limit=50', { requireAuth: true }),
        ]);

        if (!active) return;

        if (catRes.data) {
          setCategories(catRes.data);
        }

        const matched = (listRes.data || []).find((item) => item._id === listingId);
        if (!matched) {
          setNotFound(true);
          return;
        }

        setTitle(matched.title || '');
        const matchedCatId = matched.category?._id || matched.categoryId || '';
        const matchedCatDoc = (catRes.data || []).find((c) => c._id === matchedCatId);
        if (matchedCatDoc?.parentId) {
          setMainCategoryId(matchedCatDoc.parentId);
          setSubcategoryId(matchedCatDoc._id);
        } else {
          setMainCategoryId(matchedCatId);
          setSubcategoryId('');
        }
        setPrice(String(matched.price ?? ''));
        setStock(String(matched.stock ?? 1));
        setCondition(matched.condition || 'used');
        setLocation(matched.location || '');
        setDescription(matched.description || '');
        setImages((matched.images || []).map((url) => ({ url })));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load listing.');
        setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [listingId]);

  function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(event.target.files || []);
    event.target.value = '';
    if (fileList.length === 0) return;

    const remaining = 8 - images.length;
    if (remaining <= 0) {
      toast.error('Maximum 8 images allowed per listing.');
      return;
    }

    const valid: EditableImage[] = [];
    for (const file of fileList.slice(0, remaining)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }
      valid.push({ file, url: URL.createObjectURL(file) });
    }

    if (valid.length > 0) {
      setImages((prev) => [...prev, ...valid]);
    }
  }

  function handleRemoveImage(index: number) {
    setImages((prev) => {
      const target = prev[index];
      if (target?.file) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!listingId) return;

    const numericPrice = Number(price);
    const numericStock = Math.max(0, Math.floor(Number(stock) || 0));
    const categoryId = subcategoryId || mainCategoryId;
    if (title.trim().length < 3) {
      toast.error('Title must be at least 3 characters.');
      return;
    }
    if (!categoryId) {
      toast.error('Please select a category.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error('Price must be greater than 0.');
      return;
    }
    if (location.trim().length < 2) {
      toast.error('Please enter the item location.');
      return;
    }
    if (description.trim().length < 10) {
      toast.error('Description must be at least 10 characters.');
      return;
    }
    if (images.length === 0) {
      toast.error('Please keep or upload at least one image.');
      return;
    }

    setSubmitting(true);
    try {
      setUploading(true);
      let finalUrls: string[] = [];
      try {
        finalUrls = await Promise.all(
          images.map((item) => (item.file ? uploadImageToImgBB(item.file) : Promise.resolve(item.url))),
        );
      } finally {
        setUploading(false);
      }

      await apiRequest(`/listings/${listingId}`, {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          price: numericPrice,
          stock: numericStock,
          condition,
          location: location.trim(),
          description: description.trim(),
          images: finalUrls,
        }),
      });

      images.forEach((item) => {
        if (item.file) URL.revokeObjectURL(item.url);
      });
      toast.success('Listing updated successfully.');
      router.push('/dashboard/seller/listings');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update listing.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 border border-border bg-surface">
        <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
        <p className="text-xs uppercase tracking-wider text-muted">Loading listing...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <EmptyState
        title="Listing not found"
        description="This listing does not exist or does not belong to your seller account."
        actionLabel="My Listings"
        actionHref="/dashboard/seller/listings"
      />
    );
  }

  return (
    <div className="max-w-3xl space-y-5">
      <Link
        href="/dashboard/seller/listings"
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted hover:text-brand"
      >
        <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
        Back to My Listings
      </Link>

      <div className="border border-border bg-surface p-6 sm:p-8">
        <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
          Update Listing
        </h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="edit-title"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
            >
              Product Title
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-category"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Main Category
              </label>
              <select
                id="edit-category"
                required
                value={mainCategoryId}
                onChange={(e) => {
                  setMainCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="h-11 w-full rounded-[2px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand"
              >
                {categories
                  .filter((cat) => !cat.parentId)
                  .map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
              </select>
            </div>

            {categories.some((cat) => cat.parentId === mainCategoryId) && (
              <div>
                <label
                  htmlFor="edit-subcategory"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Subcategory (Optional)
                </label>
                <select
                  id="edit-subcategory"
                  value={subcategoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="h-11 w-full rounded-[2px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand"
                >
                  <option value="">General ({categories.find((c) => c._id === mainCategoryId)?.name})</option>
                  {categories
                    .filter((cat) => cat.parentId === mainCategoryId)
                    .map((sub) => (
                      <option key={sub._id} value={sub._id}>
                        {sub.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="edit-condition"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Condition
              </label>
              <select
                id="edit-condition"
                required
                value={condition}
                onChange={(e) => setCondition(e.target.value as ListingCondition)}
                className="h-11 w-full rounded-[2px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand"
              >
                {CONDITION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="edit-price"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Price (BDT / ৳)
              </label>
              <input
                id="edit-price"
                type="number"
                step="0.01"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="edit-stock"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Stock Quantity <span className="font-normal normal-case text-muted">(Seller Only)</span>
              </label>
              <input
                id="edit-stock"
                type="number"
                min="0"
                max="9999"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
              <p className="mt-1 text-[11px] text-muted">
                Set stock above 0 to restock a Sold listing back to Approved.
              </p>
            </div>

            <div>
              <label
                htmlFor="edit-location"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Location
              </label>
              <input
                id="edit-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-description"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
            >
              Description
            </label>
            <textarea
              id="edit-description"
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[2px] border border-border p-3.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-xs font-medium uppercase tracking-wider text-ink">
                Product Photos ({images.length} / 8)
              </label>
              <label className="cursor-pointer rounded-[2px] border border-border-dark bg-surface px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand">
                <FontAwesomeIcon icon={faImage} className="mr-1.5 h-3 w-3" />
                Add Photos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImagesChange}
                  className="sr-only"
                />
              </label>
            </div>

            {images.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 border border-dashed border-border-dark bg-surface-gray/50 py-10 text-center">
                <FontAwesomeIcon icon={faImage} className="h-6 w-6 text-muted" />
                <p className="text-xs text-muted">At least one product photo is required.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((item, idx) => (
                  <div
                    key={`${item.url}-${idx}`}
                    className="group relative aspect-square overflow-hidden border border-border bg-surface-gray"
                  >
                    <img
                      src={item.url}
                      alt={`Listing image ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute left-1.5 top-1.5 bg-brand px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider text-white">
                        Main
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Remove image"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center bg-black/70 text-white hover:bg-red-600"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" size="lg" disabled={submitting}>
              {(submitting || uploading) && (
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
              )}
              {uploading
                ? 'Uploading photos...'
                : submitting
                  ? 'Saving...'
                  : 'Save Changes'}
            </Button>
            <Link
              href="/dashboard/seller/listings"
              className="text-xs font-medium uppercase tracking-wider text-muted hover:text-ink"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditSellerListingPage() {
  return (
    <DashboardShell
      role="seller"
      title="Edit Listing"
      subtitle="Update pricing, details, and product photos"
    >
      <SellerApprovalGate>
        <EditListingContent />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
