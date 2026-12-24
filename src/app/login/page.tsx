'use client';

import { faGoogle } from '@fortawesome/free-brands-svg-icons';
import { faEye, faEyeSlash, faSpinner } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { PageBanner } from '@/components/ui/PageBanner';
import { signIn } from '@/lib/auth-client';

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = getSafeRedirectPath(searchParams.get('callbackUrl'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg('');

    const rawEmail = email.trim();
    if (!rawEmail || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }
    if (/[A-Z]/.test(rawEmail)) {
      setErrorMsg('Please enter your email in lowercase letters only.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await signIn.email({
        email: rawEmail,
        password,
      });

      if (error) {
        const message = error.message || 'Invalid email or password.';
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      toast.success('Welcome back!');
      router.push(redirectPath);
    } catch {
      const message = 'Unable to sign in right now. Please try again.';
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
        callbackURL: redirectPath,
      });
    } catch {
      setIsGoogleLoading(false);
      toast.error('Google sign-in failed. Please try again.');
    }
  }

  return (
    <div className="border border-border bg-surface p-6 sm:p-10">
      <div className="mb-7 text-center">
        <h2 className="text-xl font-medium text-ink">Welcome Back</h2>
        <p className="mt-1.5 text-sm text-muted">
          Sign in to manage your orders, listings, and wishlist.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
          >
            Email Address
          </label>
          <input
            id="login-email"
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
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-ink"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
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
          {isSubmitting ? 'Signing in...' : 'Sign In'}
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
        New to Bechedaw.com?{' '}
        <Link href="/register" className="font-medium text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div>
      <PageBanner
        title="Sign In"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Login' }]}
      />
      <section className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <Suspense
          fallback={
            <div className="h-96 animate-pulse border border-border bg-surface-gray" />
          }
        >
          <LoginForm />
        </Suspense>
      </section>
    </div>
  );
}
