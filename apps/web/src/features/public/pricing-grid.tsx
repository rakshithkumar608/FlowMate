'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CreditCard,
  Gauge,
  Leaf,
  Lock,
  RefreshCw,
  Rocket,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { PlanCatalogDto, formatMinorPrice } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';
import { cn } from '@/lib/cn';

const PLAN_ICONS = {
  free: Leaf,
  pro: Zap,
  team: Users,
} as const;

const PRICING_TRUST_ITEMS = [
  {
    icon: CreditCard,
    title: 'No payment required now',
    body: 'Start on the Free plan with zero credit cards or mock checkouts.',
  },
  {
    icon: TrendingUp,
    title: 'Real quota tiers',
    body: 'Workflow limits and run quotas are served directly from MongoDB.',
  },
  {
    icon: ShieldCheck,
    title: 'Encrypted & reliable',
    body: 'AES-256-GCM secrets and deterministic execution checkpoints.',
  },
  {
    icon: Rocket,
    title: 'Billing integrated last',
    body: 'Real hosted checkout and subscriptions will launch in the final billing phase.',
  },
] as const;

export function PricingGrid() {
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('monthly');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'plans'],
    queryFn: () => apiFetch<{ data: PlanCatalogDto[] }>('/plans'),
  });

  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="p-6">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="mt-4 h-6 w-28" />
            <Skeleton className="mt-3 h-10 w-36" />
            <Skeleton className="mt-6 h-40 w-full" />
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Alert
        variant="error"
        className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-4"
      >
        <span>
          Failed to load pricing catalog:{' '}
          {error instanceof Error ? error.message : 'Unknown error'}
        </span>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      </Alert>
    );
  }

  const plans = data?.data ?? [];
  if (plans.length === 0) {
    return (
      <Alert variant="info" className="mx-auto max-w-2xl text-center">
        No public plans are currently configured. Run database migrations to seed the plan catalog.
      </Alert>
    );
  }

  const hasUnfinalizedPricing = plans.some((p) => !p.isPricingFinalized);

  return (
    <div>
      {hasUnfinalizedPricing && (
        <Alert variant="info" className="mx-auto mb-8 max-w-3xl text-center">
          Plan quotas are live from MongoDB. Paid billing is{' '}
          <strong>not active yet</strong> (no mock payment flow) — real payment integration will be
          enabled in the final phase. Start on the Free tier anytime.
        </Alert>
      )}

      <div className="mb-10 flex flex-wrap items-center justify-center gap-3">
        <Tabs value={interval} onValueChange={(v) => setInterval(v as 'monthly' | 'yearly')}>
          <TabsList className="border border-fm-border bg-fm-surface p-1 shadow-sm">
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
          </TabsList>
          <TabsContent value="monthly" forceMount className="sr-only" />
          <TabsContent value="yearly" forceMount className="sr-only" />
        </Tabs>

        <span className="inline-flex items-center gap-1 rounded-full bg-fm-mint px-3 py-1 text-xs font-semibold text-emerald-900">
          Save ~20% on yearly billing
        </span>
      </div>

      <div className="grid items-stretch gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isFree = plan.code === 'free' || plan.priceMonthlyMinor === 0;
          const highlighted = plan.code === 'pro';
          const PlanIcon = PLAN_ICONS[plan.code] ?? Zap;

          const monthlyBaselineYearMinor = plan.priceMonthlyMinor * 12;
          const yearlyEffectiveMonthlyMinor = Math.round(plan.priceYearlyMinor / 12);
          const savingsPct =
            monthlyBaselineYearMinor > 0 && plan.priceYearlyMinor < monthlyBaselineYearMinor
              ? Math.round(
                  ((monthlyBaselineYearMinor - plan.priceYearlyMinor) / monthlyBaselineYearMinor) *
                    100,
                )
              : 0;

          const displayMinor =
            interval === 'yearly' ? plan.priceYearlyMinor : plan.priceMonthlyMinor;
          const periodLabel = interval === 'yearly' ? '/ year' : '/ month';

          return (
            <Card
              key={plan.code}
              className={cn(
                'relative flex flex-col justify-between transition-shadow',
                highlighted
                  ? 'border-2 border-fm-emerald shadow-lg'
                  : 'border border-fm-border shadow-sm',
              )}
            >
              <div>
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                        <PlanIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <CardTitle className="text-lg">{plan.name}</CardTitle>
                        <CardDescription className="mt-0.5 text-xs">
                          {plan.description}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant={isFree ? 'emerald' : 'neutral'}
                      className={cn('shrink-0 text-[11px]', isFree && 'text-emerald-900')}
                    >
                      {isFree ? 'Available Now' : 'Billing Later'}
                    </Badge>
                  </div>

                  <div className="mt-6 flex flex-wrap items-baseline gap-2">
                    <span
                      data-testid={`price-${plan.code}`}
                      className="text-4xl font-bold tracking-tight text-fm-text"
                    >
                      {formatMinorPrice(displayMinor, plan.currency)}
                    </span>
                    <span className="text-sm text-fm-secondary">{periodLabel}</span>
                  </div>

                  {interval === 'yearly' && !isFree && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-fm-secondary">
                        Equals {formatMinorPrice(yearlyEffectiveMonthlyMinor, plan.currency)}/mo
                      </span>
                      <span className="text-fm-secondary line-through">
                        {formatMinorPrice(monthlyBaselineYearMinor, plan.currency)}/yr
                      </span>
                      {savingsPct > 0 && (
                        <span className="rounded-full bg-fm-mint px-2 py-0.5 font-semibold text-emerald-900">
                          Save {savingsPct}%
                        </span>
                      )}
                    </div>
                  )}

                  {interval === 'monthly' && !isFree && (
                    <p className="mt-2 text-xs text-fm-secondary">
                      Or {formatMinorPrice(plan.priceYearlyMinor, plan.currency)} billed yearly
                    </p>
                  )}
                </CardHeader>

                <CardContent className="pt-2">
                  <ul className="space-y-3 text-sm text-fm-secondary">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-fm-emerald"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </div>

              <CardContent className="pt-0">
                <div className="mt-4 flex items-center gap-3 rounded-btn border border-fm-border bg-fm-bg p-3">
                  <Gauge className="h-4 w-4 shrink-0 text-fm-emerald" aria-hidden="true" />
                  <div className="text-xs">
                    <p className="font-semibold text-fm-text">Usage limits</p>
                    <p className="text-fm-secondary">
                      {plan.limits.maxWorkflows} workflows ·{' '}
                      {plan.limits.maxMonthlyRuns.toLocaleString()} runs/mo ·{' '}
                      {plan.limits.maxMembers}{' '}
                      {plan.limits.maxMembers === 1 ? 'member' : 'members'}
                    </p>
                  </div>
                </div>

                {isFree ? (
                  <Button className="mt-5 w-full" variant="primary" asChild>
                    <Link href="/register">
                      Start Free Workspace
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <Button className="mt-5 w-full" variant="secondary" disabled>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Payment Checkout Added Last
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-14 grid gap-6 border-t border-fm-border pt-10 sm:grid-cols-2 lg:grid-cols-4">
        {PRICING_TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-fm-text">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-fm-secondary">{item.body}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
