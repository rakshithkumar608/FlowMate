import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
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
    body: 'Drag & drop to create automations',
  },
  {
    icon: Play,
    title: 'Reliable Execution',
    body: 'Run, monitor, retry and recover',
  },
  {
    icon: Layers,
    title: 'Focused Integrations',
    body: 'Connect your favourite tools',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    body: 'Build and manage together',
  },
] as const;

const FEATURED_APP_KEYS = [
  'slack',
  'gmail',
  'github',
  'notion',
  'mongodb',
  'google_sheets',
  'discord',
] as const;

const FEATURED_INTEGRATIONS = FEATURED_APP_KEYS.map((key) =>
  INITIAL_INTEGRATION_CATALOG.find((item) => item.key === key),
).filter((item): item is (typeof INITIAL_INTEGRATION_CATALOG)[number] => Boolean(item));

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    icon: GitBranch,
    title: 'Build Your Workflow',
    body: 'Drag & drop actions, triggers, and conditions to design your automation.',
  },
  {
    step: '2',
    icon: Zap,
    title: 'Connect Your Tools',
    body: 'Connect apps like Slack, Gmail, GitHub, Notion, MongoDB, and webhooks.',
  },
  {
    step: '3',
    icon: Play,
    title: 'Run & Monitor',
    body: 'Activate your workflow, inspect step logs, and recover safely.',
  },
] as const;

const TEMPLATE_HIGHLIGHTS = [
  {
    iconKey: 'webhook',
    title: 'Capture Leads',
    body: 'Validate incoming form webhooks and store leads in MongoDB.',
  },
  {
    iconKey: 'gmail',
    title: 'Email Automation',
    body: 'Send personalized transactional emails automatically via Gmail.',
  },
  {
    iconKey: 'google_sheets',
    title: 'Sync Records',
    body: 'Keep Notion and Google Sheets aligned across workflow runs.',
  },
  {
    iconKey: 'slack',
    title: 'Team Alerts',
    body: 'Send automatic alerts to Slack when approvals trigger.',
  },
] as const;

export default function LandingPage() {
  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-[#F8FAFC]/60">
        <div className="mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 lg:pb-14 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge
                variant="emerald"
                className="gap-1.5 bg-emerald-50 px-3 py-1 text-emerald-700"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Workflow Automation Platform
              </Badge>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
                Automate Your Workflows{' '}
                <span className="block text-fm-emerald">Without the Complexity</span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-7 text-slate-600 sm:text-[17px]">
                Build, run, and manage powerful automations with a visual builder, verified
                integrations, reusable templates, and real-time execution monitoring — all in one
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

              <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
                {['No credit card required', 'Free workspace', 'Set up in minutes'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-fm-emerald" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <HeroWorkflowPreview />
            </div>
          </div>

          {/* 4 Value Pillars */}
          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-fm-emerald">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                    <p className="mt-0.5 text-xs leading-5 text-slate-500">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Integrations Pill Strip */}
      <section className="mx-auto max-w-7xl px-4 py-8 text-center sm:px-6">
        <p className="text-sm font-medium text-slate-500">Integrates with your favourite tools</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {FEATURED_INTEGRATIONS.map((item) => (
            <span
              key={item.key}
              className="inline-flex items-center gap-2 rounded-btn border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm"
            >
              <IntegrationIcon integrationKey={item.key} className="h-4 w-4" />
              {item.name}
            </span>
          ))}
          <Link
            href="/features"
            className="inline-flex items-center gap-1 rounded-btn bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
          >
            All {INITIAL_INTEGRATION_CATALOG.length} Capabilities
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="text-center">
          <Badge variant="emerald" className="bg-emerald-50 text-emerald-700">
            How It Works
          </Badge>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Automate in 3 Simple Steps
          </h2>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Go from idea to automation in minutes — with inspectable execution state.
          </p>
        </div>

        <div className="mt-10 flex flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:gap-3">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="contents">
                <div className="flex flex-1 items-center gap-4 rounded-card border border-slate-200/90 bg-white p-6 shadow-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-fm-emerald">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{item.body}</p>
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

      {/* Templates Band + Bottom Emerald CTA inside soft mint wave backdrop */}
      <div className="relative overflow-hidden bg-gradient-to-b from-white via-emerald-50/55 to-white pb-16 pt-8">
        {/* Soft full-width curve SVG matching reference */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full text-emerald-50/80"
          preserveAspectRatio="none"
          viewBox="0 0 1440 220"
          fill="none"
        >
          <path
            d="M0 90C360 10 720 180 1080 100C1260 60 1370 40 1440 50V220H0V90Z"
            fill="currentColor"
          />
        </svg>

        {/* Ready-to-Use Templates */}
        <section className="relative mx-auto max-w-7xl px-4 pb-12 sm:px-6">
          <div className="text-center">
            <Badge variant="emerald" className="bg-emerald-100/80 text-emerald-800">
              Ready-to-Use Templates
            </Badge>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              Get Started Faster with Templates
            </h2>
            <p className="mt-2 text-sm text-slate-500 sm:text-base">
              Use starter workflow blueprints for common use cases and customize them to fit your
              needs.
            </p>
          </div>

          <div className="mt-10 grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TEMPLATE_HIGHLIGHTS.map((tpl) => (
              <div
                key={tpl.title}
                className="flex h-full items-start gap-3 rounded-card border border-slate-200/90 bg-white p-5 shadow-sm"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-emerald-50">
                  <IntegrationIcon integrationKey={tpl.iconKey} className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{tpl.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{tpl.body}</p>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-center lg:justify-end">
              <Link
                href="/features"
                className="inline-flex items-center gap-1.5 rounded-btn px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
              >
                Explore All Features
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Bottom Emerald CTA Banner */}
        <section className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#047857] via-[#059669] to-[#0D9488] px-6 py-10 text-white shadow-lg sm:px-10 sm:py-11">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              preserveAspectRatio="none"
              viewBox="0 0 1200 200"
              fill="none"
            >
              <path
                d="M0 150C320 70 600 190 920 90C1060 46 1140 60 1200 85V200H0V150Z"
                fill="#FFFFFF"
              />
            </svg>

            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Start Automating Your Work Today
                </h2>
                <p className="mt-2 text-sm leading-6 text-emerald-50 sm:text-base">
                  Build deterministic workflows, keep credentials encrypted, and inspect every run
                  with safe node checkpoint recovery.
                </p>
              </div>

              <Button
                size="lg"
                variant="secondary"
                className="shrink-0 border-white bg-white font-semibold text-slate-900 hover:bg-emerald-50"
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
    </div>
  );
}
