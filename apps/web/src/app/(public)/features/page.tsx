'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  GitBranch,
  LayoutTemplate,
  Plug,
  RefreshCw,
  Users,
  Zap,
} from 'lucide-react';
import { PublicCapabilitiesDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { DemoTourModal } from '@/features/public/demo-tour-modal';
import { HeroWorkflowPreview } from '@/features/public/hero-workflow-preview';

const PLATFORM_PILLARS = [
  {
    icon: GitBranch,
    title: 'Visual Workflow Builder',
    body: 'Create automations with a drag-and-drop canvas. Connect triggers, conditions, and actions with full DAG cycle checks.',
  },
  {
    icon: Plug,
    title: 'Verified Integrations',
    body: 'Connect Slack, Gmail, Notion, GitHub, MongoDB, Google Sheets, and webhooks using encrypted credentials.',
  },
  {
    icon: Activity,
    title: 'Execution Monitoring',
    body: 'Run workflows reliably and inspect every node checkpoint in real time. Debug redacted payloads and retry safely.',
  },
  {
    icon: LayoutTemplate,
    title: 'Reusable Templates',
    body: 'Start faster with pre-validated workflow templates for lead capture, alerts, and database syncing.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    body: 'Share workspace automations, enforce role-based access control, and pause runs for human approvals.',
  },
  {
    icon: BarChart3,
    title: 'Operational Analytics',
    body: 'Track execution volume, success rates, latency percentiles, and failing steps across active workflows.',
  },
] as const;

export default function FeaturesPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['public', 'capabilities'],
    queryFn: () => apiFetch<{ data: PublicCapabilitiesDto }>('/capabilities'),
  });

  return (
    <div className="bg-fm-bg">
      {/* Hero Band */}
      <section className="border-b border-fm-border/70 bg-gradient-to-b from-white via-white to-fm-bg">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge variant="emerald" className="gap-1.5 px-3 py-1 text-emerald-900">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Features
              </Badge>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-fm-text sm:text-5xl">
                Powerful automation,{' '}
                <span className="block text-fm-emerald">beautifully simple</span>
              </h1>
              <p className="mt-4 text-base leading-7 text-fm-secondary sm:text-lg">
                All the tools you need to build, run, monitor, and recover deterministic workflows
                with inspectable state and multi-tenant isolation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button size="lg" asChild>
                  <Link href="/register">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <DemoTourModal />
              </div>

              <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-fm-secondary">
                {['No credit card required', 'Set up in minutes', 'Free workspace'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-fm-emerald" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <HeroWorkflowPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="emerald" className="text-emerald-900">
            All Features
          </Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-fm-text">
            Everything you need to automate your workflows
          </h2>
          <p className="mt-2 text-sm text-fm-secondary sm:text-base">
            A cohesive platform built around versioned workflows, encrypted secrets, and replayable
            executions.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="shadow-sm">
                <CardHeader>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="mt-3 text-base">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-fm-secondary">{item.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Live Capabilities Catalog from API */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-fm-border pt-12">
          <div>
            <h2 className="text-2xl font-bold text-fm-text">
              Initial Triggers &amp; Action Adapters
            </h2>
            <p className="mt-1 text-sm text-fm-secondary">
              Loaded directly from FlowMate&apos;s versioned capability specification (`GET
              /api/v1/capabilities`).
            </p>
          </div>
          {data?.data.nodeCategories && (
            <div className="flex flex-wrap gap-2">
              {data.data.nodeCategories.map((cat) => (
                <Badge key={cat} variant="neutral" className="capitalize">
                  {cat}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} className="h-32 w-full" />
            ))}
          </div>
        ) : isError ? (
          <Alert variant="error" className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <span>
              Failed to load capabilities:{' '}
              {error instanceof Error ? error.message : 'Unknown error'}
            </span>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          </Alert>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data?.data.integrations.map((item) => (
              <Card key={item.key} className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-btn border border-fm-border bg-fm-bg">
                        <IntegrationIcon integrationKey={item.key} className="h-4 w-4" />
                      </span>
                      <CardTitle className="text-base">{item.name}</CardTitle>
                    </div>
                    <Badge variant="neutral" className="capitalize">
                      {item.category}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-fm-secondary">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
