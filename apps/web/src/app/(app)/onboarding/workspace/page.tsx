import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { OnboardingStepper } from '@/features/onboarding/onboarding-stepper';
import { WorkspaceForm } from '@/features/onboarding/workspace-form';

export default function OnboardingWorkspacePage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-fm-border bg-fm-surface p-8 shadow-xl">
        <div className="flex justify-center">
          <FlowMateLogo href="/" />
        </div>
        <div className="mt-6">
          <OnboardingStepper currentStep={1} />
        </div>
        <h1 className="mt-8 text-2xl font-bold text-fm-text">Create your workspace</h1>
        <p className="mt-1 text-sm text-fm-secondary">
          Every workflow, execution, credential, and team member is strictly isolated to your
          workspace.
        </p>
        <div className="mt-6">
          <WorkspaceForm redirectOnSuccess="/onboarding/invite" />
        </div>
      </div>
    </div>
  );
}
