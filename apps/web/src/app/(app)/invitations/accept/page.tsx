'use client';

import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

function AcceptInviteInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const submittedRef = useRef<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'accepted' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState(token ? '' : 'Missing invitation token.');

  useEffect(() => {
    if (!token || submittedRef.current === token) return;
    submittedRef.current = token;

    apiFetch<{ data: { workspaceSlug: string; role: string } }>('/invitations/accept', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        setStatus('accepted');
        router.replace(`/w/${res.data.workspaceSlug}/dashboard`);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof ApiClientError ? err.message : 'Unable to accept invitation.',
        );
      });
  }, [token, router]);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className="rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
        <FlowMateLogo href="/" />
        <h1 className="mt-6 text-2xl font-bold text-fm-text">Workspace Invitation</h1>
        {status === 'loading' && (
          <div className="mt-5 flex items-center gap-2 text-sm text-fm-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-fm-emerald" />
            Accepting invitation...
          </div>
        )}
        {status === 'accepted' && (
          <Alert variant="success" className="mt-5 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Invitation accepted. Opening workspace...
          </Alert>
        )}
        {status === 'error' && (
          <div className="mt-5 space-y-4">
            <Alert variant="error">{message}</Alert>
            <Button variant="secondary" asChild>
              <Link href="/login">Sign in to accept</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={null}>
      <AcceptInviteInner />
    </Suspense>
  );
}
