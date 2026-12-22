'use client';

import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import {
  faEye,
  faEyeSlash,
  faFileImage,
  faShieldHalved,
  faSpinner,
  faStore,
  faTrash,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { PageBanner } from '@/components/ui/PageBanner';
import { apiRequest } from '@/lib/api';
import { signIn, signUp } from '@/lib/auth-client';
import { uploadImageToImgBB } from '@/lib/uploadImage';
import { cn } from '@/lib/utils';

type RegisterIntent = 'user' | 'seller';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<RegisterIntent>('user');

  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreview, setDocPreview] = useState('');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    return () => {
      if (docPreview) {
        URL.revokeObjectURL(docPreview);
      }
    };
  }, [docPreview]);

  function handleDocChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file of your NID or verification document.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Document image must be 5 MB or smaller.');
      return;
    }

    if (docPreview) {
      URL.revokeObjectURL(docPreview);
    }

    setDocFile(file);
    setDocPreview(URL.createObjectURL(file));
  }

  function handleRemoveDoc() {
    if (docPreview) {
      URL.revokeObjectURL(docPreview);
    }
    setDocFile(null);
    setDocPreview('');
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();
    const trimmedBusinessName = businessName.trim();
    const trimmedBusinessDesc = businessDescription.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!PASSWORD_PATTERN.test(password)) {
      setErrorMsg(
        'Password must be at least 6 characters and include both uppercase and lowercase letters.',
      );
      return;
    }

    if (role === 'seller') {
      if (trimmedPhone.length < 8) {
        setErrorMsg('Please enter a valid phone number for seller verification.');
        return;
      }
      if (trimmedAddress.length < 5) {
        setErrorMsg('Please enter your business address or pickup location.');
        return;
      }
      if (trimmedBusinessName.length < 2) {
        setErrorMsg('Please enter your shop or business name.');
        return;
      }
      if (trimmedBusinessDesc.length < 10) {
        setErrorMsg('Business description must be at least 10 characters.');
        return;
      }
      if (!docFile) {
        setErrorMsg(
          'Please upload a clear photo of your NID or verification document to prevent scams.',
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let uploadedDocUrl = '';
      if (role === 'seller' && docFile) {
        setIsUploadingDoc(true);
        try {
          uploadedDocUrl = await uploadImageToImgBB(docFile);
        } finally {
          setIsUploadingDoc(false);
        }
      }

      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        profileImage: '',
        role,
        sellerStatus: 'pending',
        ...(role === 'seller'
          ? {
              phone: trimmedPhone,
              address: trimmedAddress,
              businessName: trimmedBusinessName,
              businessDescription: trimmedBusinessDesc,
            }
          : {}),
      };

      const { error } = await signUp.email(payload as Parameters<typeof signUp.email>[0]);

      if (error) {
        const message = error.message || 'Registration failed. Please try again.';
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      if (role === 'seller') {
        try {
          await apiRequest('/seller-applications', {
            method: 'POST',
            requireAuth: true,
            body: JSON.stringify({
              businessName: trimmedBusinessName,
              businessDescription: trimmedBusinessDesc,
              nidOrDocument: uploadedDocUrl,
            }),
          });
          toast.success(
            'Seller account & verification submitted! Waiting for admin approval.',
          );
          router.push('/dashboard/seller');
        } catch {
          toast.warning(
            'Account created, but verification submission needs retry. Please submit your document.',
          );
          router.push('/become-seller');
        }
        return;
      }

      toast.success('Account created successfully!');
      router.push('/dashboard/user');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong during sign up.';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setErrorMsg('');
    setIsGoogleLoading(true);
    try {
      await signIn.social({
        provider: 'google',
        callbackURL: '/',
      });
    } catch {
      setIsGoogleLoading(false);
      toast.error('Google sign-in failed. Please try again.');
    }
  }

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  return (
    <div>
      <PageBanner
        title="Create Account"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Register' }]}
      />

      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="border border-border bg-surface p-6 sm:p-10">
          <div className="mb-7 text-center">
            <h2 className="text-xl font-medium text-ink">Join Bechedaw.com</h2>
            <p className="mt-1.5 text-sm text-muted">
              Choose whether you want to buy or register as a verified seller.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-ink">
                Account Type
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setRole('user');
                    setErrorMsg('');
                  }}
                  className={cn(
                    'flex items-center justify-center gap-2.5 border px-4 py-3 text-xs font-medium uppercase tracking-wider transition-colors',
                    role === 'user'
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-border bg-surface text-ink-soft hover:border-border-dark',
                  )}
                >
                  <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5" />
                  Buyer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('seller');
                    setErrorMsg('');
                  }}
                  className={cn(
                    'flex items-center justify-center gap-2.5 border px-4 py-3 text-xs font-medium uppercase tracking-wider transition-colors',
                    role === 'seller'
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-border bg-surface text-ink-soft hover:border-border-dark',
                  )}
                >
                  <FontAwesomeIcon icon={faStore} className="h-3.5 w-3.5" />
                  Seller
                </button>
              </div>
              {role === 'seller' ? (
                <div className="mt-3 flex items-start gap-2.5 border border-brand/25 bg-surface-sand/60 px-3.5 py-2.5 text-xs text-ink-soft">
                  <FontAwesomeIcon
                    icon={faShieldHalved}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand"
                  />
                  <p>
                    To keep buyers safe from scams, seller accounts require valid business details
                    and NID/document verification. You can list items once an admin approves your
                    application.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  Buyers can apply to become a verified seller anytime later from their dashboard.
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className={role === 'user' ? 'sm:col-span-2' : ''}>
                <label
                  htmlFor="register-name"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                >
                  Full Name
                </label>
                <input
                  id="register-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                />
              </div>

              {role === 'seller' && (
                <div>
                  <label
                    htmlFor="register-phone"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                  >
                    Phone Number
                  </label>
                  <input
                    id="register-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+880 1700-000000"
                    className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                  />
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Email Address
              </label>
              <input
                id="register-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 pr-11 text-sm text-ink outline-none transition-colors focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted hover:text-brand"
                >
                  <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                <span className={hasMinLen ? 'text-green-700' : 'text-muted'}>
                  • At least 6 characters
                </span>
                <span className={hasUpper ? 'text-green-700' : 'text-muted'}>
                  • One uppercase letter
                </span>
                <span className={hasLower ? 'text-green-700' : 'text-muted'}>
                  • One lowercase letter
                </span>
              </div>
            </div>

            {role === 'seller' && (
              <div className="space-y-4 border-t border-border pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Seller Verification Details
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="register-business-name"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                    >
                      Business / Shop Name
                    </label>
                    <input
                      id="register-business-name"
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Dhaka Pre-Owned Gear"
                      className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="register-address"
                      className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                    >
                      Business Address / City
                    </label>
                    <input
                      id="register-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. Mirpur 10, Dhaka"
                      className="h-11 w-full rounded-[2px] border border-border bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="register-business-desc"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
                  >
                    Business Description
                  </label>
                  <textarea
                    id="register-business-desc"
                    rows={3}
                    required
                    value={businessDescription}
                    onChange={(e) => setBusinessDescription(e.target.value)}
                    placeholder="Briefly describe what types of items you sell..."
                    className="w-full rounded-[2px] border border-border bg-surface p-3.5 text-sm text-ink outline-none transition-colors focus:border-brand"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-ink">
                    NID / Verification Document Photo
                  </label>
                  <div className="flex flex-col gap-4 border border-dashed border-border-dark bg-surface-gray/50 p-4 sm:flex-row sm:items-center">
                    {docPreview ? (
                      <img
                        src={docPreview}
                        alt="Verification document preview"
                        className="h-24 w-36 shrink-0 border border-border object-cover"
                      />
                    ) : (
                      <div className="flex h-24 w-36 shrink-0 items-center justify-center border border-border bg-surface text-muted">
                        <FontAwesomeIcon icon={faFileImage} className="h-6 w-6" />
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-border-dark bg-surface px-4 py-2 text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-brand hover:text-brand">
                          <FontAwesomeIcon icon={faFileImage} className="h-3.5 w-3.5" />
                          {docPreview ? 'Change Document' : 'Upload from Device'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleDocChange}
                            className="sr-only"
                          />
                        </label>
                        {docPreview && (
                          <button
                            type="button"
                            onClick={handleRemoveDoc}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium uppercase tracking-wider text-muted transition-colors hover:text-red-600"
                          >
                            <FontAwesomeIcon icon={faTrash} className="h-3 w-3" />
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-muted">
                        Clear photo of your NID, trade license, or student/business ID (max 5 MB).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full"
            >
              {(isSubmitting || isUploadingDoc) && (
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
              )}
              {isUploadingDoc
                ? 'Uploading document...'
                : isSubmitting
                  ? 'Creating account...'
                  : role === 'seller'
                    ? 'Submit Seller Registration'
                    : 'Create Buyer Account'}
            </Button>
          </form>

          {role === 'user' ? (
            <>
              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] uppercase tracking-wider text-muted">
                  Or continue with
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isSubmitting || isGoogleLoading}
                onClick={handleGoogleSignIn}
                className="w-full"
              >
                {isGoogleLoading ? (
                  <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FontAwesomeIcon icon={faGoogle} className="h-3.5 w-3.5" />
                )}
                Continue with Google
              </Button>
            </>
          ) : (
            <p className="mt-5 text-center text-xs text-muted">
              Want to sign up with Google instead? Register as a{' '}
              <button
                type="button"
                onClick={() => setRole('user')}
                className="font-medium text-brand hover:underline"
              >
                Buyer
              </button>{' '}
              first, then apply for seller verification from your dashboard.
            </p>
          )}

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-brand hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
