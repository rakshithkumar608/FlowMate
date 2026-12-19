
'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { passwordPolicySchema } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const resetFormSchema = z
  .object({
    newPassword: passwordPolicySchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetFormValues = z.infer<typeof resetFormSchema>;

function ResetPasswordInner() {
  const token = useSearchParams().get('token') ?? '';
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({ resolver: zodResolver(resetFormSchema) });

  const onSubmit = async (values: ResetFormValues) => {
    setErrorMsg(null);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword: values.newPassword }),
      });
      setDone(true);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to reset password right now.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
      <FlowMateLogo href="/" />
      <h1 className="mt-6 text-2xl font-bold text-fm-text">Choose a new password</h1>

      {!token ? (
        <Alert variant="error" className="mt-6">
          Missing password reset token.
        </Alert>
      ) : done ? (
        <Alert variant="success" className="mt-6 space-y-3 text-emerald-900">
          <p>Your password has been updated and all prior sessions were revoked.</p>
          <Button size="sm" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        </Alert>
      ) : (
        <>
          {errorMsg && (
            <Alert variant="error" className="mt-5">
              {errorMsg}
            </Alert>
          )}
          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-fm-text">
                New Password
              </label>
              <Input
                id="newPassword"
                type="password"
                className="mt-1.5"
                placeholder="At least 10 characters"
                {...register('newPassword')}
              />
              {errors.newPassword && (
                <p className="mt-1 text-xs text-fm-error">{errors.newPassword.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="confirmNewPassword" className="block text-sm font-medium text-fm-text">
                Confirm New Password
              </label>
              <Input
                id="confirmNewPassword"
                type="password"
                className="mt-1.5"
                placeholder="Re-enter new password"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-fm-error">{errors.confirmPassword.message}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordInner />
    </Suspense>
  );
}