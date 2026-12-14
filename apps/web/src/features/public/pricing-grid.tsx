'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Check, RefreshCw } from 'lucide-react';
import { PlanCatalogDto, formatMinorPrice } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert } from '@/components/ui/alert';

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
            <Skeleton className="h-6 w-24" />
            <Skeleton className="mt-4 h-10 w-32" />
            <Skeleton className="mt-6 h-32 w-full" />
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Alert variant="error" className="flex flex-wrap items-center justify-between gap-4">
        <span>
          Failed to load pricing catalog: {error instanceof Error ? error.message : 'Error'}
        </span>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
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

  const hasPreviewPricing = plans.some((p) => !p.isPricingFinalized);

  return (
    <div>
      {hasPreviewPricing && (
        <Alert variant="warning" className="mb-6 text-center">
          Configured plan quotas are live from MongoDB; commercial pricing is marked{' '}
          <strong>Preview / Pending Owner Approval</strong> before paid checkout launches.
        </Alert>
      )}

      <div className="mb-8 flex justify-center">
        <Tabs value={interval} onValueChange={(v) => setInterval(v as 'monthly' | 'yearly')}>
          <TabsList>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
            <TabsTrigger value="yearly">Yearly</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const minor = interval === 'yearly' ? plan.priceYearlyMinor : plan.priceMonthlyMinor;
          const highlighted = plan.code === 'pro';
          return (
            <Card
              key={plan.code}
              className={highlighted ? 'border-2 border-fm-emerald shadow-md' : ''}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {!plan.isPricingFinalized && <Badge variant="neutral">Configurable</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-4 flex items-baseline gap-1">
                  <span
                    data-testid={`price-${plan.code}`}
                    className="text-3xl font-bold text-fm-text"
                  >
                    {formatMinorPrice(minor, plan.currency)}
                  </span>
                  <span className="text-sm text-fm-secondary">/ month</span>
                </div>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5 text-sm text-fm-secondary">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-fm-emerald" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 rounded-btn border border-fm-border bg-fm-bg p-3 text-xs text-fm-secondary">
                  Quotas: {plan.limits.maxWorkflows} workflows ·{' '}
                  {plan.limits.maxMonthlyRuns.toLocaleString()} runs/mo · {plan.limits.maxMembers}{' '}
                  {plan.limits.maxMembers === 1 ? 'member' : 'members'}
                </div>

                <Button
                  className="mt-6 w-full"
                  variant={highlighted ? 'primary' : 'secondary'}
                  asChild
                >
                  <Link href="/register">Get Started</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
