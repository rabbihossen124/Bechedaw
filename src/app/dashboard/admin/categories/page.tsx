'use client';

import {
  faImage,
  faPenToSquare,
  faPlus,
  faSpinner,
  faTrash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/StatusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { apiRequest } from '@/lib/api';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import type { ICategory } from '@/types';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<ICategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<ICategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [parentId, setParentId] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ICategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<ICategory[]>('/categories/all', { requireAuth: true });
      setCategories(res.data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  function resetForm() {
    setEditing(null);
    setName('');
    setDescription('');
    setParentId('');
    setIsActive(true);
    setImageFile(null);
    setImagePreview('');
  }

  function startEdit(category: ICategory) {
    setEditing(category);
    setName(category.name);
    setDescription(category.description || '');
    setParentId(category.parentId || '');
    setIsActive(category.isActive);
    setImageFile(null);
    setImagePreview(category.image || '');
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      let imageUrl = editing?.image || '';
      if (imageFile) {
        imageUrl = await uploadImageToImgBB(imageFile);
      }

      const payload = {
        name: trimmedName,
        description: description.trim(),
        image: imageUrl,
        parentId: parentId || null,
        isActive,
      };

      if (editing) {
        await apiRequest(`/categories/${editing._id}`, {
          method: 'PATCH',
          requireAuth: true,
          body: JSON.stringify(payload),
        });
        toast.success('Category updated successfully.');
      } else {
        await apiRequest('/categories', {
          method: 'POST',
          requireAuth: true,
          body: JSON.stringify(payload),
        });
        toast.success('Category created successfully.');
      }

      resetForm();
      await loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/categories/${deleteTarget._id}`, {
        method: 'DELETE',
        requireAuth: true,
      });
      toast.success('Category deleted.');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete category.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Manage Categories"
      subtitle="Create, update, activate/deactivate, or remove product categories"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <form onSubmit={handleSubmit} className="space-y-4 border border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">
                {editing ? 'Edit Category' : 'Add Category'}
              </h2>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-muted hover:text-ink"
                >
                  <FontAwesomeIcon icon={faXmark} className="mr-1 h-3 w-3" />
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Electronics, Phone, Shirt"
                className="h-10 w-full rounded-[2px] border border-border px-3 text-sm text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                Parent Category (Optional)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="h-10 w-full rounded-[2px] border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-brand"
              >
                <option value="">None (Main Category)</option>
                {categories
                  .filter((cat) => !cat.parentId && cat._id !== editing?._id)
                  .map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
              </select>
              <p className="mt-1 text-[11px] text-muted">
                Leave as None to create a main category, or pick a parent to add a subcategory.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short category description..."
                className="w-full rounded-[2px] border border-border p-3 text-sm text-ink outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                Category Image
              </label>
              <div className="flex items-center gap-3 border border-border bg-surface-gray/50 p-3">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Category preview"
                    className="h-14 w-14 shrink-0 border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-border bg-surface text-muted">
                    <FontAwesomeIcon icon={faImage} className="h-4 w-4" />
                  </div>
                )}
                <label className="cursor-pointer rounded-[2px] border border-border-dark bg-surface px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand">
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              Active (visible on marketplace)
            </label>

            <Button type="submit" disabled={saving} className="w-full">
              {saving ? (
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" />
              )}
              {saving ? 'Saving...' : editing ? 'Update Category' : 'Create Category'}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="flex h-56 items-center justify-center border border-border bg-surface">
              <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            </div>
          ) : categories.length === 0 ? (
            <EmptyState
              title="No categories yet"
              description="Create your first category using the form on the left."
            />
          ) : (
            <div className="overflow-x-auto border border-border bg-surface">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-border bg-surface-gray/70 text-[11px] uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Listings</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {categories.map((cat) => {
                    const childCount = categories.filter((c) => c.parentId === cat._id).length;
                    const deleteBlocked = (cat.listingCount ?? 0) > 0 || childCount > 0;
                    return (
                    <tr key={cat._id} className="hover:bg-surface-gray/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-border bg-surface-gray text-muted">
                            {cat.image ? (
                              <img
                                src={cat.image}
                                alt={cat.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <FontAwesomeIcon icon={faImage} className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-ink">
                              {cat.parentId ? `↳ ${cat.name}` : cat.name}
                            </p>
                            <p className="max-w-[260px] truncate text-[11px] text-muted">
                              {cat.description || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {cat.parentId ? (
                          <span className="inline-flex rounded-[2px] border border-brand/25 bg-brand-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-brand">
                            Sub of {cat.parentName || 'Main'}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-[2px] border border-border bg-surface-gray px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-ink-soft">
                            Main{childCount > 0 ? ` (${childCount})` : ''}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">{cat.listingCount ?? 0}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={cat.isActive ? 'active' : 'rejected'} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            className="inline-flex h-8 w-8 items-center justify-center border border-border text-ink hover:border-brand hover:text-brand"
                            title="Edit category"
                          >
                            <FontAwesomeIcon icon={faPenToSquare} className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={deleteBlocked}
                            onClick={() => setDeleteTarget(cat)}
                            title={
                              childCount > 0
                                ? 'Delete subcategories first'
                                : (cat.listingCount ?? 0) > 0
                                  ? 'Cannot delete category with attached listings'
                                  : 'Delete category'
                            }
                            className="inline-flex h-8 w-8 items-center justify-center border border-border text-muted hover:border-red-500 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        loading={deleting}
        title="Delete Category"
        description={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
