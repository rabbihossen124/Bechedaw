'use client';

import { faArrowLeft, faImage, faSpinner, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/seller/SellerApprovalGate';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import type { ICategory, ListingCondition } from '@/types';

const CONDITION_OPTIONS: { value: ListingCondition; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
];

interface PendingImage {
  file: File;
  preview: string;
}

function CreateListingContent() {
  const router = useRouter();
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [title, setTitle] = useState('');
  const [mainCategoryId, setMainCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [condition, setCondition] = useState<ListingCondition>('like-new');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<PendingImage[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const res = await apiRequest<ICategory[]>('/categories');
        if (active && res.data) {
          setCategories(res.data);
          const firstMain = res.data.find((cat) => !cat.parentId) || res.data[0];
          if (firstMain) {
            setMainCategoryId(firstMain._id);
          }
        }
      } catch {
        toast.error('Failed to load categories.');
      } finally {
        if (active) setLoadingCategories(false);
      }
    }
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  function handleImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(event.target.files || []);
    event.target.value = '';
    if (fileList.length === 0) return;

    const remaining = 8 - images.length;
    if (remaining <= 0) {
      toast.error('Maximum 8 images allowed per listing.');
      return;
    }

    const valid: PendingImage[] = [];
    for (const file of fileList.slice(0, remaining)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5 MB limit.`);
        continue;
      }
      valid.push({ file, preview: URL.createObjectURL(file) });
    }

    if (valid.length > 0) {
      setImages((prev) => [...prev, ...valid]);
    }
  }

  function handleRemoveImage(index: number) {
    setImages((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const numericPrice = Number(price);
    const numericStock = Math.max(1, Math.floor(Number(stock) || 1));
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
      toast.error('Please upload at least one product image.');
      return;
    }

    setSubmitting(true);
    try {
      setUploading(true);
      let uploadedUrls: string[] = [];
      try {
        uploadedUrls = await Promise.all(images.map((item) => uploadImageToImgBB(item.file)));
      } finally {
        setUploading(false);
      }

      await apiRequest('/listings', {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({
          title: title.trim(),
          categoryId,
          price: numericPrice,
          stock: numericStock,
          condition,
          location: location.trim(),
          description: description.trim(),
          images: uploadedUrls,
        }),
      });

      images.forEach((item) => URL.revokeObjectURL(item.preview));
      toast.success('Listing created and submitted for admin approval.');
      router.push('/dashboard/seller/listings');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create listing.');
    } finally {
      setSubmitting(false);
    }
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
          New Listing Details
        </h2>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="listing-title"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
            >
              Product Title
            </label>
            <input
              id="listing-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Apple MacBook Air M1 (8GB / 256GB)"
              className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="listing-category"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Main Category
              </label>
              <select
                id="listing-category"
                required
                disabled={loadingCategories || categories.length === 0}
                value={mainCategoryId}
                onChange={(e) => {
                  setMainCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="h-11 w-full rounded-[2px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand disabled:opacity-50"
              >
                {categories.filter((cat) => !cat.parentId).length === 0 ? (
                  <option value="">No categories available</option>
                ) : (
                  categories
                    .filter((cat) => !cat.parentId)
                    .map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))
                )}
              </select>
            </div>

            {categories.some((cat) => cat.parentId === mainCategoryId) && (
              <div>
                <label
                  htmlFor="listing-subcategory"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Subcategory (Optional)
                </label>
                <select
                  id="listing-subcategory"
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
                htmlFor="listing-condition"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Condition
              </label>
              <select
                id="listing-condition"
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
                htmlFor="listing-price"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Price (BDT / ৳)
              </label>
              <input
                id="listing-price"
                type="number"
                step="0.01"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 450"
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="listing-stock"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Stock Quantity <span className="font-normal normal-case text-muted">(Seller Only)</span>
              </label>
              <input
                id="listing-stock"
                type="number"
                min="1"
                max="9999"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="e.g. 1"
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
              <p className="mt-1 text-[11px] text-muted">
                Hidden from buyers. Marks Sold automatically when stock hits 0.
              </p>
            </div>

            <div>
              <label
                htmlFor="listing-location"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Location
              </label>
              <input
                id="listing-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Dhanmondi, Dhaka"
                className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="listing-description"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
            >
              Description
            </label>
            <textarea
              id="listing-description"
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include age, condition notes, accessories included, and any defects..."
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
                <p className="text-xs text-muted">
                  Upload 1 to 8 clear photos from your PC or phone gallery (max 5 MB each).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {images.map((item, idx) => (
                  <div
                    key={item.preview}
                    className="group relative aspect-square overflow-hidden border border-border bg-surface-gray"
                  >
                    <img
                      src={item.preview}
                      alt={`Listing preview ${idx + 1}`}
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
            <Button type="submit" size="lg" disabled={submitting || loadingCategories}>
              {(submitting || uploading) && (
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
              )}
              {uploading
                ? 'Uploading photos...'
                : submitting
                  ? 'Publishing...'
                  : 'Submit Listing'}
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

export default function CreateSellerListingPage() {
  return (
    <DashboardShell
      role="seller"
      title="Create Listing"
      subtitle="Post a pre-owned product for admin approval"
    >
      <SellerApprovalGate>
        <CreateListingContent />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
