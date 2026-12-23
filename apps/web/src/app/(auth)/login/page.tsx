'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Eye, EyeOff, Filter, Lock, Mail, Webhook } from 'lucide-react';
import { z } from 'zod';
import { LoginRequest, loginRequestSchema } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/auth-context';
import { OAuthButtons } from '@/features/auth/oauth-buttons';
import { resolvePostAuthRoute } from '@/features/auth/post-auth-redirect';

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading, refetchUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading || !user) return;
    let active = true;
    resolvePostAuthRoute().then((target) => {
      if (active) router.replace(target);
    });
    return () => {
      active = false;
    };
  }, [isLoading, user, router]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof loginRequestSchema>, unknown, LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = async (values: LoginRequest) => {
    setServerError(null);
    setNeedsVerifyEmail(null);
    try {
      await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      await refetchUser();
      const target = await resolvePostAuthRoute();
      router.replace(target);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          setNeedsVerifyEmail(values.email);
        }
      } else {
        setServerError('Unable to sign in right now. Please try again.');
      }
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-fm-border bg-fm-surface shadow-xl lg:grid-cols-2">
      {/* Left Login Form */}
      <div className="p-8 sm:p-10">
        <FlowMateLogo href="/" />

        <h1 className="mt-7 text-2xl font-bold tracking-tight text-fm-text">Welcome back</h1>
        <p className="mt-1 text-sm text-fm-secondary">Sign in to your FlowMate account</p>

        {serverError && (
          <Alert variant="error" className="mt-5">
            <p>{serverError}</p>
            {needsVerifyEmail && (
              <Link
                href={`/verify-email?email=${encodeURIComponent(needsVerifyEmail)}`}
                className="mt-1 inline-block font-semibold underline"
              >
                Resend verification link →
              </Link>
            )}
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-fm-text">
              Email
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                aria-hidden="true"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                className="pl-9"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-xs text-fm-error">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-fm-text">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-fm-secondary"
                aria-hidden="true"
              />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pl-9 pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-2.5 rounded p-1 text-fm-secondary hover:text-fm-text"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-fm-error">{errors.password.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="inline-flex cursor-pointer items-center gap-2 text-fm-text">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-fm-border accent-[#047857]"
                {...register('rememberMe')}
              />
              <span>Remember me</span>
            </label>
            <Link
              href="/forgot-password"
              className="font-medium text-emerald-700 hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-fm-secondary">
          <span className="h-px flex-1 bg-fm-border" />
          <span>Or continue with</span>
          <span className="h-px flex-1 bg-fm-border" />
        </div>

        <OAuthButtons />

        <p className="mt-6 text-center text-sm text-fm-secondary">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-semibold text-emerald-700 hover:underline">
            Sign up
          </Link>
        </p>
      </div>

      {/* Right Visual Showcase matching refimages/login.png */}
      <div className="hidden flex-col justify-center border-l border-fm-border bg-gradient-to-br from-slate-50 via-white to-emerald-50/60 p-10 lg:flex">
        <div className="rounded-2xl border border-fm-border bg-fm-surface p-5 shadow-md">
          <div className="mb-4 flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-fm-bg p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50">
              <Webhook className="h-5 w-5 text-fm-emerald" aria-hidden="true" />
            </span>
            <span className="text-slate-400">→</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50">
              <Filter className="h-5 w-5 text-fm-nodePurple" aria-hidden="true" />
            </span>
            <span className="text-slate-400">→</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50">
              <IntegrationIcon integrationKey="mongodb" className="h-5 w-5" />
            </span>
            <span className="text-slate-400">→</span>
            <div className="flex flex-col gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50">
                <IntegrationIcon integrationKey="gmail" className="h-4 w-4" />
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50">
                <IntegrationIcon integrationKey="slack" className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>

        <h2 className="mt-8 text-xl font-bold text-fm-text">Automate your work, end to end</h2>
        <ul className="mt-4 space-y-2.5 text-sm text-fm-secondary">
          {[
            'Build powerful workflows with a visual editor',
            'Connect verified triggers, databases, and apps',
            'Run, monitor and recover your automations',
          ].map((bullet) => (
            <li key={bullet} className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-fm-emerald" aria-hidden="true" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}