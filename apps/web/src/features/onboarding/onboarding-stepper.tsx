import { cn } from "@/lib/cn";
import { Check } from "lucide-react";

const STEPS = ['Welcome', 'Workspace', 'Invite Team', 'First Workflow'];

export function OnboardingStepper({currentStep}: {currentStep:number}) {
  return (
    <ol className="flex items-center justify-center gap-3 sm:gap-5">
      {STEPS.map((label, idx) => {
        const done = idx < currentStep;
        const active = idx === currentStep;
        return (
          <li key={label} className="flex items-center gap-2 text-xs font-medium">
            <span
              className={cn(
                'inline-flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold',
                done && 'border-fm-emerald bg-fm-emerald text-white',
                active && 'border-fm-emerald bg-fm-mint text-[#065F46]',
                !done && !active && 'border-fm-border bg-fm-surface text-fm-secondary',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
            </span>
            <span className={cn('hidden sm:inline', active ? 'text-fm-text' : 'text-fm-secondary')}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  )
}