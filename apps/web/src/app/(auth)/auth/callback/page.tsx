
'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/auth-context';

function OAuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const errorCode = params.get('error');
  const { refetchUser } = useAuth();

  useEffect(() => {
    if (errorCode) return;
    refetchUser()
      .then(() => router.replace('/onboarding/welcome'))
      .catch(() => router.replace('/login'));
  }, [errorCode, refetchUser, router]);

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-fm-border bg-fm-surface p-8 text-center shadow-xl">
      <div className="flex justify-center">
        <FlowMateLogo href="/" />
      </div>
      {errorCode ? (
        <div className="mt-6 space-y-4">
          <Alert variant="error">OAuth sign-in failed ({errorCode}).</Alert>
          <Button asChild>
            <Link href="/login">Return to Sign in</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-fm-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-fm-emerald" />
          Completing sign-in...
        </div>
      )}
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <OAuthCallbackInner />
    </Suspense>
  );
}