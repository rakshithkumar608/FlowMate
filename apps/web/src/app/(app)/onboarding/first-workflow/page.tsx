'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Button } from '@/components/ui/button';
import { OnboardingStepper } from '@/features/onboarding/onboarding-stepper';

function FirstWorkflowInner() {
  const router = useRouter();
  const params = useSearchParams();
  const slug = params.get('slug') ?? '';
  const [finishing, setFinishing] = useState(false);

  const finishOnboarding = async () => {
    setFinishing(true);
    try {
      if (slug) {
        await apiFetch(`/workspaces/${slug}/settings`, {
          method: 'PATCH',
          body: JSON.stringify({ onboardingCompleted: true }),
        });
      }
    } finally {
      router.replace(slug ? `/w/${slug}/dashboard` : '/');
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-fm-border bg-fm-surface p-8 text-center shadow-xl">
        <div className="flex justify-center">
          <FlowMateLogo href="/" />
        </div>
        <div className="mt-6">
          <OnboardingStepper currentStep={3} />
        </div>
        <h1 className="mt-8 text-2xl font-bold text-fm-text">Your workspace is ready</h1>
        <p className="mt-2 text-sm text-fm-secondary">
          Open your dashboard to inspect quota usage, manage members, and start building workflows.
        </p>
        <div className="mt-8 flex justify-center">
          <Button size="lg" onClick={finishOnboarding} disabled={finishing}>
            {finishing ? 'Opening workspace...' : 'Go to Dashboard'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingFirstWorkflowPage() {
  return (
    <Suspense fallback={null}>
      <FirstWorkflowInner />
    </Suspense>
  );
}
