'use client';

import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import {
  faEye,
  faEyeSlash,
  faSpinner,
  faStore,
  faUser,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { PageBanner } from '@/components/ui/PageBanner';
import { signIn, signUp } from '@/lib/auth-client';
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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg('');

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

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

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        password,
        profileImage: '',
        role,
        sellerStatus: 'pending',
      };

      const { error } = await signUp.email(payload as Parameters<typeof signUp.email>[0]);

      if (error) {
        const message = error.message || 'Registration failed. Please try again.';
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      toast.success(
        role === 'seller'
          ? 'Account created! Your seller account is pending admin approval.'
          : 'Account created successfully!',
      );
      router.push(role === 'seller' ? '/dashboard/seller' : '/dashboard/user');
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

      <section className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="border border-border bg-surface p-6 sm:p-10">
          <div className="mb-7 text-center">
            <h2 className="text-xl font-medium text-ink">Join Bechedaw.com</h2>
            <p className="mt-1.5 text-sm text-muted">
              Choose whether you want to buy or sell pre-owned goods.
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
                I want to
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('user')}
                  className={cn(
                    'flex items-center justify-center gap-2.5 border px-4 py-3 text-xs font-medium uppercase tracking-wider transition-colors',
                    role === 'user'
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-border bg-surface text-ink-soft hover:border-border-dark',
                  )}
                >
                  <FontAwesomeIcon icon={faUser} className="h-3.5 w-3.5" />
                  Buy
                </button>
                <button
                  type="button"
                  onClick={() => setRole('seller')}
                  className={cn(
                    'flex items-center justify-center gap-2.5 border px-4 py-3 text-xs font-medium uppercase tracking-wider transition-colors',
                    role === 'seller'
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-border bg-surface text-ink-soft hover:border-border-dark',
                  )}
                >
                  <FontAwesomeIcon icon={faStore} className="h-3.5 w-3.5" />
                  Sell
                </button>
              </div>
              {role === 'seller' && (
                <p className="mt-2 text-xs text-muted">
                  Seller accounts start in pending status until approved by an admin before listing
                  items.
                </p>
              )}
            </div>

            <div>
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

            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || isGoogleLoading}
              className="w-full"
            >
              {isSubmitting && (
                <FontAwesomeIcon icon={faSpinner} className="h-3.5 w-3.5 animate-spin" />
              )}
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[11px] uppercase tracking-wider text-muted">Or continue with</span>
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
