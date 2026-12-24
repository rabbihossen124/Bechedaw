'use client';

import {
  faCamera,
  faImage,
  faSpinner,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';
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

interface SiteSettings {
  heroImage: string;
  heroImages?: string[];
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
}

interface BannerItem {
  url: string;
  file?: File;
}

export default function AdminSettingsPage() {
  const { data: session } = useSession();
  const sessionUser = session?.user as SessionUser | undefined;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [bannerItems, setBannerItems] = useState<BannerItem[]>([]);
  const [heroEyebrow, setHeroEyebrow] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroDescription, setHeroDescription] = useState('');
  const [savingBanner, setSavingBanner] = useState(false);

  useEffect(() => {
    if (sessionUser) {
      setName((prev) => prev || sessionUser.name || '');
      setEmail(sessionUser.email || '');
      const fallbackImg = sessionUser.profileImage || sessionUser.image || '';
      setPhotoPreview((prev) => prev || fallbackImg);
    }
  }, [sessionUser]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [profileRes, settingsRes] = await Promise.all([
          apiRequest<IUser>('/users/me', { requireAuth: true }),
          apiRequest<SiteSettings>('/settings'),
        ]);

        if (active && profileRes.data) {
          setName(profileRes.data.name || '');
          setEmail(profileRes.data.email || '');
          setPhone(profileRes.data.phone || '');
          setAddress(profileRes.data.address || '');
          setProfileImage(profileRes.data.profileImage || '');
          setPhotoPreview(profileRes.data.profileImage || '');
        }

        if (active && settingsRes.data) {
          const images =
            settingsRes.data.heroImages && settingsRes.data.heroImages.length > 0
              ? settingsRes.data.heroImages
              : settingsRes.data.heroImage
                ? [settingsRes.data.heroImage]
                : [];
          setBannerItems(images.map((url) => ({ url })));
          setHeroEyebrow(settingsRes.data.heroEyebrow || '');
          setHeroTitle(settingsRes.data.heroTitle || '');
          setHeroDescription(settingsRes.data.heroDescription || '');
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load settings.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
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
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleRemovePhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
    setProfileImage('');
  }

  function handleBannerFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    const remaining = 6 - bannerItems.length;
    if (remaining <= 0) {
      toast.error('You can use up to 6 banner images.');
      return;
    }

    const added: BannerItem[] = [];
    for (const file of files.slice(0, remaining)) {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not a valid image file.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 5 MB limit.`);
        continue;
      }
      added.push({ file, url: URL.createObjectURL(file) });
    }

    if (added.length > 0) {
      setBannerItems((prev) => [...prev, ...added]);
    }
  }

  function handleRemoveBannerItem(index: number) {
    setBannerItems((prev) => {
      const target = prev[index];
      if (target?.file) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== index);
    });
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
          profileImage: nextImage,
        }),
      });

      if (res.data) {
        setProfileImage(res.data.profileImage || '');
        setPhotoPreview(res.data.profileImage || '');
        setPhotoFile(null);
      }

      toast.success('Admin profile updated successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleBannerSubmit(event: FormEvent) {
    event.preventDefault();
    if (bannerItems.length === 0) {
      toast.error('Please keep or upload at least 1 banner image.');
      return;
    }
    if (heroTitle.trim().length < 3) {
      toast.error('Banner heading must be at least 3 characters.');
      return;
    }

    setSavingBanner(true);
    try {
      const finalUrls = await Promise.all(
        bannerItems.map((item) =>
          item.file ? uploadImageToImgBB(item.file) : Promise.resolve(item.url),
        ),
      );

      const res = await apiRequest<SiteSettings>('/settings', {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify({
          heroImages: finalUrls,
          heroImage: finalUrls[0],
          heroEyebrow: heroEyebrow.trim(),
          heroTitle: heroTitle.trim(),
          heroDescription: heroDescription.trim(),
        }),
      });

      if (res.data) {
        const savedImages =
          res.data.heroImages && res.data.heroImages.length > 0
            ? res.data.heroImages
            : [res.data.heroImage];
        bannerItems.forEach((item) => {
          if (item.file) URL.revokeObjectURL(item.url);
        });
        setBannerItems(savedImages.map((url) => ({ url })));
      }

      toast.success('Homepage banner updated live!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update homepage banner.');
    } finally {
      setSavingBanner(false);
    }
  }

  return (
    <DashboardShell
      role="admin"
      title="Settings"
      subtitle="Manage your admin profile and homepage hero banner"
    >
      <div className="grid max-w-4xl gap-6">
        <div className="border border-border bg-surface p-6 sm:p-8">
          <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
            Homepage Hero Banner
          </h2>

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-brand" />
            </div>
          ) : (
            <form onSubmit={handleBannerSubmit} className="mt-6 space-y-5">
              <div className="space-y-3 border border-border bg-surface-gray/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-ink">
                    Banner Images ({bannerItems.length} / 6)
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-border-dark bg-surface px-3.5 py-2 text-[11px] font-medium uppercase tracking-wider text-ink hover:border-brand hover:text-brand">
                    <FontAwesomeIcon icon={faImage} className="h-3.5 w-3.5" />
                    Add Banner Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleBannerFilesChange}
                      className="sr-only"
                    />
                  </label>
                </div>

                {bannerItems.length === 0 ? (
                  <div className="flex h-32 items-center justify-center border border-dashed border-border-dark bg-surface text-xs text-muted">
                    Upload 1 or more landscape banner photos (max 5 MB each).
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {bannerItems.map((item, idx) => (
                      <div
                        key={`${item.url}-${idx}`}
                        className="relative aspect-[16/10] overflow-hidden border border-border bg-surface-sand"
                      >
                        <img
                          src={item.url}
                          alt={`Banner ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-2 top-2 bg-ink/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove banner ${idx + 1}`}
                          onClick={() => handleRemoveBannerItem(idx)}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center bg-black/70 text-white hover:bg-red-600"
                        >
                          <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-[11px] text-muted">
                  Use 1 image for a static banner, or add 2+ images to smoothly slide them on the
                  homepage.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                    Tagline / Eyebrow
                  </label>
                  <input
                    type="text"
                    required
                    value={heroEyebrow}
                    onChange={(e) => setHeroEyebrow(e.target.value)}
                    placeholder="Verified Community Marketplace"
                    className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                    Main Heading
                  </label>
                  <input
                    type="text"
                    required
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    placeholder="Quality Pre-Owned Finds, Trusted Locally."
                    className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={heroDescription}
                    onChange={(e) => setHeroDescription(e.target.value)}
                    className="w-full rounded-[2px] border border-border p-3.5 text-sm text-ink outline-none focus:border-brand"
                  />
                </div>
              </div>

              <Button type="submit" size="lg" disabled={savingBanner}>
                {savingBanner && (
                  <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                )}
                {savingBanner ? 'Saving Banner...' : 'Save Banner'}
              </Button>
            </form>
          )}
        </div>

        <div className="border border-border bg-surface p-6 sm:p-8">
          <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-wider text-ink">
            Admin Profile Settings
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
                    alt="Admin profile preview"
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
                    Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="City, Area"
                    className="h-11 w-full rounded-[2px] border border-border px-3.5 text-sm text-ink outline-none focus:border-brand"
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
      </div>
    </DashboardShell>
  );
}
