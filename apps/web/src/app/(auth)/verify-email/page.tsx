'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import type { UserProfileDto } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resolvePostAuthRoute } from '@/features/auth/post-auth-redirect';

function VerifyEmailInner() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const initialEmail = params.get('email') ?? '';
  const submittedTokenRef = useRef<string | null>(null);

  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>(
    token ? 'verifying' : 'idle',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [email, setEmail] = useState(initialEmail);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (!token || submittedTokenRef.current === token) return;
    submittedTokenRef.current = token;
    setStatus('verifying');
    setErrorMsg(null);

    apiFetch<{ data: { verified: true; user: UserProfileDto } }>('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        queryClient.setQueryData(['auth', 'me'], res.data.user);
        setStatus('verified');
        const target = await resolvePostAuthRoute();
        router.replace(target);
      })
      .catch((err) => {
        setStatus('error');
        setErrorMsg(
          err instanceof ApiClientError
            ? err.message
            : 'Verification link is invalid or expired.',
        );
      });
  }, [token, queryClient, router]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResent(false);
    await apiFetch('/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setResent(true);
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
      <FlowMateLogo href="/" />
      <h1 className="mt-6 text-2xl font-bold text-fm-text">Email Verification</h1>

      {status === 'verifying' && (
        <div className="mt-6 flex items-center gap-2 text-sm text-fm-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-fm-emerald" />
          Verifying your email address...
        </div>
      )}

      {status === 'verified' && (
        <Alert variant="success" className="mt-6 space-y-3 text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            Email verified successfully. Redirecting you to FlowMate...
          </div>
          <Button size="sm" asChild>
            <Link href="/">Go to FlowMate</Link>
          </Button>
        </Alert>
      )}

      {status === 'error' && errorMsg && (
        <Alert variant="error" className="mt-6">
          {errorMsg}
        </Alert>
      )}

      {status !== 'verified' && (
        <form onSubmit={handleResend} className="mt-6 space-y-3">
          <label htmlFor="resend-email" className="block text-sm font-medium text-fm-text">
            Need a new verification link?
          </label>
          <Input
            id="resend-email"
            type="email"
            required
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" variant="secondary" className="w-full">
            <MailCheck className="h-4 w-4" />
            Resend verification link
          </Button>
          {resent && (
            <p className="text-xs text-emerald-800">
              If an unverified account matches that email, a fresh link was issued.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}