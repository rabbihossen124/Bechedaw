'use client';

import { faCamera, faSpinner, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { SessionUser } from '@/components/auth/ProtectedRoute';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { apiRequest } from '@/lib/api';
import { useSession } from '@/lib/auth-client';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import type { IUser } from '@/types';

export default function SellerProfilePage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as SessionUser | undefined;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');

  useEffect(() => {
    if (sessionUser) {
      setName((prev) => prev || sessionUser.name || '');
      setEmail(sessionUser.email || '');
      setBusinessName((prev) => prev || sessionUser.businessName || '');
      setBusinessDescription((prev) => prev || sessionUser.businessDescription || '');
      const fallbackImg = sessionUser.profileImage || sessionUser.image || '';
      setPhotoPreview((prev) => prev || fallbackImg);
    }
  }, [sessionUser]);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const res = await apiRequest<IUser>('/users/me', { requireAuth: true });
        if (active && res.data) {
          setName(res.data.name || '');
          setEmail(res.data.email || '');
          setPhone(res.data.phone || '');
          setAddress(res.data.address || '');
          setBusinessName(res.data.businessName || '');
          setBusinessDescription(res.data.businessDescription || '');
          setProfileImage(res.data.profileImage || '');
          setPhotoPreview(res.data.profileImage || '');
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load profile.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
    setProfileImage('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      let nextImage = profileImage;
      if (photoFile) {
        nextImage = await uploadImageToImgBB(photoFile);
      }

      const res = await apiRequest<IUser>('/users/me', {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          profileImage: nextImage,
        }),
      });

      if (res.data) {
        setProfileImage(res.data.profileImage || '');
        setPhotoPreview(res.data.profileImage || '');
        setPhotoFile(null);
      }

      toast.success('Seller profile updated successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell
      role="seller"
      title="Profile Settings"
      subtitle="Manage your personal photo and public seller shop information"
    >
      <div className="max-w-3xl border border-border bg-surface p-6 sm:p-8">
        <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
          Seller &amp; Shop Profile
        </h2>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center gap-4 border border-border bg-surface-gray/50 p-4">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Seller profile preview"
                  className="h-16 w-16 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface text-muted">
                  <FontAwesomeIcon icon={faCamera} className="h-5 w-5" />
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer rounded-[2px] border border-border-dark bg-surface px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand">
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-medium uppercase tracking-wider text-muted hover:text-red-600"
                    >
                      <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-muted">
                  Choose an image from your PC or phone gallery (max 5 MB).
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Email Address (Fixed)
                </label>
                <input
                  type="email"
                  readOnly
                  disabled
                  value={email}
                  className="h-11 w-full cursor-not-allowed rounded-[2px] border border-border bg-surface-gray px-3.5 text-sm text-muted outline-none"
                />
                <p className="mt-1 text-[11px] text-muted">
                  Your login email is locked and cannot be changed.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 1700-000000"
                  className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                  Address / City
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="City, Area"
                  className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                  Business / Shop Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your shop name shown on listings"
                  className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                  Business Description
                </label>
                <textarea
                  rows={4}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Tell buyers what kinds of pre-owned goods you specialize in..."
                  className="w-full rounded-[2px] border border-border p-3.5 text-sm text-ink outline-none focus:border-brand"
                />
              </div>
            </div>

            <Button type="submit" size="lg" disabled={saving}>
              {saving && <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />}
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>
        )}
      </div>
    </DashboardShell>
  );
}
