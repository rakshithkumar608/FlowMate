
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ForgotPasswordRequest, forgotPasswordRequestSchema } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordRequest>({
    resolver: zodResolver(forgotPasswordRequestSchema),
  });

  const onSubmit = async (values: ForgotPasswordRequest) => {
    await apiFetch('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(values),
    });
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
      <FlowMateLogo href="/" />
      <h1 className="mt-6 text-2xl font-bold text-fm-text">Reset your password</h1>
      <p className="mt-1 text-sm text-fm-secondary">
        Enter your email and we&apos;ll send a reset link if an account exists.
      </p>

      {submitted ? (
        <Alert variant="success" className="mt-6 text-emerald-900">
          If an account exists, a reset link was sent.
        </Alert>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-medium text-fm-text">
              Email
            </label>
            <Input
              id="forgot-email"
              type="email"
              placeholder="name@company.com"
              className="mt-1.5"
              {...register('email')}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-fm-error">{errors.email.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-fm-secondary">
        <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
          Back to Sign in
        </Link>
      </p>
    </div>
  );
}