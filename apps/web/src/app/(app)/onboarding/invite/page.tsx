'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { Button } from '@/components/ui/button';
import { InviteForm } from '@/features/onboarding/invite-form';
import { OnboardingStepper } from '@/features/onboarding/onboarding-stepper';

function InviteStepInner() {
  const params = useSearchParams();
  const slug = params.get('slug') ?? '';

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
        <div className="flex justify-center">
          <FlowMateLogo href="/" />
        </div>
        <div className="mt-6">
          <OnboardingStepper currentStep={2} />
        </div>
        <h1 className="mt-8 text-2xl font-bold text-fm-text">Invite your team</h1>
        <p className="mt-1 text-sm text-fm-secondary">
          Optionally invite teammates now. Invitations are bound to each recipient&apos;s verified
          email address.
        </p>
        <div className="mt-6">
          {slug ? <InviteForm workspaceIdOrSlug={slug} /> : null}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <Button variant="secondary" asChild>
            <Link href={`/onboarding/first-workflow?slug=${encodeURIComponent(slug)}`}>
              Skip for now
            </Link>
          </Button>
          <Button asChild>
            <Link href={`/onboarding/first-workflow?slug=${encodeURIComponent(slug)}`}>
              Continue
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OnboardingInvitePage() {
  return (
    <Suspense fallback={null}>
      <InviteStepInner />
    </Suspense>
  );
}
