'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import type { WorkspaceSummaryDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Button } from '@/components/ui/button';
import { OnboardingStepper } from '@/features/onboarding/onboarding-stepper';

export default function OnboardingWelcomePage() {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceSummaryDto[] }>('/workspaces');
      return res.data;
    },
  });

  useEffect(() => {
    if (data && data.length > 0 && data[0]?.onboardingCompletedAt) {
      router.replace(`/w/${data[0].slug}/dashboard`);
    }
  }, [data, router]);

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-fm-border bg-fm-surface p-8 text-center shadow-xl">
        <div className="flex justify-center">
          <FlowMateLogo href="/" />
        </div>
        <div className="mt-6">
          <OnboardingStepper currentStep={0} />
        </div>
        <h1 className="mt-8 text-2xl font-bold text-fm-text">Welcome to FlowMate</h1>
        <p className="mt-2 text-sm text-fm-secondary">
          Let&apos;s set up your isolated workspace so you can build, run, and monitor deterministic
          automations.
        </p>
        <div className="mt-8 flex justify-center">
          <Button asChild size="lg">
            <Link href="/onboarding/workspace">Create Your Workspace</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
