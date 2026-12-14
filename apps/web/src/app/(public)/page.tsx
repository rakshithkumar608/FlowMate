import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  RefreshCw,
  Users,
  Zap,
} from 'lucide-react';
import { INITIAL_INTEGRATION_CATALOG } from '@flowmate/nodes';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DemoTourModal } from '@/features/public/demo-tour-modal';
import { HeroWorkflowPreview } from '@/features/public/hero-workflow-preview';

const VALUE_PILLARS = [
  {
    icon: GitBranch,
    title: 'Visual Workflow Builder',
    body: 'Drag & drop nodes to design DAG automations.',
  },
  {
    icon: RefreshCw,
    title: 'Reliable Execution',
    body: 'Run, checkpoint, retry, and recover safely.',
  },
  {
    icon: Layers,
    title: 'Focused Integrations',
    body: 'Connect verified triggers, databases, and apps.',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    body: 'Manage workspaces, RBAC roles, and approvals.',
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    icon: GitBranch,
    title: 'Build Your Workflow',
    body: 'Arrange triggers, conditions, and actions in the visual studio with graph validation.',
  },
  {
    step: '2',
    icon: Zap,
    title: 'Connect Your Tools',
    body: 'Connect Slack, Gmail, GitHub, Notion, MongoDB, and webhooks with encrypted credentials.',
  },
  {
    step: '3',
    icon: Play,
    title: 'Run & Monitor',
    body: 'Activate immutable workflow versions, inspect logs per node, and resume failures cleanly.',
  },
] as const;

const TEMPLATE_HIGHLIGHTS = [
  {
    iconKey: 'webhook',
    title: 'Capture Leads',
    body: 'Verify incoming webhooks and store new enquiries in MongoDB.',
  },
  {
    iconKey: 'gmail',
    title: 'Email Automation',
    body: 'Send transactional confirmation emails automatically via Gmail.',
  },
  {
    iconKey: 'google_sheets',
    title: 'Sync Records',
    body: 'Keep Notion databases and Google Sheets aligned with workflow runs.',
  },
  {
    iconKey: 'slack',
    title: 'Team Alerts',
    body: 'Notify Slack or Discord channels when approvals or runs need attention.',
  },
] as const;

export default function LandingPage() {
  return (
    <div className="bg-fm-bg">
      {/* Hero Section */}
      <section className="border-b border-fm-border/70 bg-gradient-to-b from-white via-white to-fm-bg">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge variant="emerald" className="gap-1.5 px-3 py-1 text-emerald-900">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Deterministic Workflow Automation
              </Badge>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-fm-text sm:text-5xl sm:leading-[1.12]">
                Automate Your Workflows{' '}
                <span className="block text-fm-emerald">Without the Complexity</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-fm-secondary sm:text-lg">
                Build, run, and manage reliable automations with a visual builder, verified
                integrations, reusable templates, and inspectable execution recovery — all in one
                place.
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
                {['No credit card required', 'Free workspace', 'Set up in minutes'].map((item) => (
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

          {/* 4 Value Pillars Strip */}
          <div className="mt-16 grid gap-6 border-t border-fm-border/70 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-fm-text">{item.title}</h2>
                    <p className="mt-1 text-xs leading-5 text-fm-secondary">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Integrations Pill Row */}
      <section className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6">
        <p className="text-sm font-medium text-fm-secondary">Integrates with your core tools</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {INITIAL_INTEGRATION_CATALOG.map((item) => (
            <span
              key={item.key}
              className="inline-flex items-center gap-2 rounded-btn border border-fm-border bg-fm-surface px-4 py-2 text-sm font-medium text-fm-text shadow-sm"
            >
              <IntegrationIcon integrationKey={item.key} className="h-4 w-4" />
              {item.name}
            </span>
          ))}
          <Link
            href="/features"
            className="inline-flex items-center gap-1 rounded-btn bg-fm-mint px-4 py-2 text-sm font-semibold text-emerald-900 transition-colors hover:bg-emerald-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
          >
            Explore Capabilities
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="text-center">
          <Badge variant="emerald" className="text-emerald-900">
            How It Works
          </Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-fm-text">
            Automate in 3 Simple Steps
          </h2>
          <p className="mt-2 text-sm text-fm-secondary sm:text-base">
            Go from idea to deterministic automation in minutes — with inspectable checkpoints.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="relative flex items-center gap-4">
                <div className="flex h-full w-full items-start gap-4 rounded-card border border-fm-border bg-fm-surface p-6 shadow-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fm-emerald text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fm-mint text-emerald-800">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-fm-text">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-fm-secondary">{item.body}</p>
                  </div>
                </div>
                {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="hidden h-5 w-5 shrink-0 text-slate-400 lg:block"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Ready-to-Use Templates Showcase */}
      <section className="relative overflow-hidden border-t border-fm-border/60 bg-gradient-to-b from-fm-bg via-emerald-50/50 to-fm-bg py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <Badge variant="emerald" className="text-emerald-900">
              Ready-to-Use Templates
            </Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-fm-text">
              Get Started Faster with Templates
            </h2>
            <p className="mt-2 text-sm text-fm-secondary sm:text-base">
              Start from verified workflow patterns for common use cases and tailor them to your
              team.
            </p>
          </div>

          <div className="mt-10 grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TEMPLATE_HIGHLIGHTS.map((tpl) => (
              <div
                key={tpl.title}
                className="flex h-full items-start gap-3 rounded-card border border-fm-border bg-fm-surface p-5 shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn border border-fm-border bg-fm-bg">
                  <IntegrationIcon integrationKey={tpl.iconKey} className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-fm-text">{tpl.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-fm-secondary">{tpl.body}</p>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-center lg:justify-end">
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 rounded-btn px-3 py-2 text-sm font-semibold text-emerald-800 transition-colors hover:bg-fm-mint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
              >
                Explore Platform Features
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Emerald CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Start Automating Your Work Today
              </h2>
              <p className="mt-2 text-sm leading-6 text-emerald-50 sm:text-base">
                Design versioned workflows, protect every credential, and recover failed runs
                without duplicating work.
              </p>
            </div>

            <Button
              size="lg"
              variant="secondary"
              className="shrink-0 border-white bg-white font-semibold text-fm-text hover:bg-emerald-50"
              asChild
            >
              <Link href="/register">
                Get Started Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
