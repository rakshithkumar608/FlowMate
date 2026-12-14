'use client';

import { useState } from 'react';
import { Play, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

const TOUR_STEPS = [
  {
    title: '1. Signed Webhook Trigger',
    detail:
      'FlowMate verifies the HMAC signature, replay window, and event ID before queuing the run.',
  },
  {
    title: '2. Deterministic Validation & MongoDB Write',
    detail:
      'Schema validation checks required fields, then writes the enquiry once with durable checkpointing.',
  },
  {
    title: '3. Safe Failure Recovery',
    detail:
      'If Slack fails due to a credential issue, resume from the failed step without duplicating MongoDB writes.',
  },
];

export function DemoTourModal() {
  const [stepIdx, setStepIdx] = useState(0);
  const current = TOUR_STEPS[stepIdx] ?? TOUR_STEPS[0]!;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="lg" className="shadow-sm">
          <Play className="h-4 w-4 text-fm-emerald" aria-hidden="true" />
          Watch Demo (2 min)
        </Button>
      </DialogTrigger>
      <DialogContent>
        <div className="flex items-center gap-2">
          <Badge variant="emerald" className="text-emerald-900">
            Interactive Demo Walkthrough
          </Badge>
        </div>
        <DialogTitle className="mt-3">Inspectable Execution &amp; Recovery</DialogTitle>
        <DialogDescription>
          Step through the Client Enquiry Automation scenario (illustrative sample, no workspace
          required).
        </DialogDescription>

        <div className="mt-5 rounded-card border border-fm-border bg-fm-bg p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-fm-text">
            <ShieldCheck className="h-4 w-4 text-fm-emerald" aria-hidden="true" />
            {current.title}
          </div>
          <p className="mt-2 text-sm leading-6 text-fm-secondary">{current.detail}</p>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div className="flex gap-1.5">
            {TOUR_STEPS.map((step, idx) => (
              <button
                key={step.title}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`h-2 w-6 rounded-full transition-colors ${
                  idx === stepIdx ? 'bg-fm-emerald' : 'bg-slate-300'
                }`}
                aria-label={`Step ${idx + 1}`}
              />
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setStepIdx((prev) => (prev + 1) % TOUR_STEPS.length)}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Next Step
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
