import { Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PricingGrid } from '@/features/public/pricing-grid';

export default function PricingPage() {
  return (
    <div className="bg-gradient-to-b from-white via-fm-bg to-fm-bg">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="emerald" className="gap-1.5 px-3 py-1 text-emerald-900">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            Pricing
          </Badge>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-fm-text sm:text-5xl">
            Simple, Transparent Pricing{' '}
            <span className="block text-fm-emerald">for Every Workflow</span>
          </h1>
          <p className="mt-4 text-base text-fm-secondary sm:text-lg">
            Choose the plan that fits your automation needs. Upgrade anytime as your team grows.
          </p>
        </div>

        <div className="mt-10">
          <PricingGrid />
        </div>
      </div>
    </div>
  );
}
