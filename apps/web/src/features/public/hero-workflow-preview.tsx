'use client';

import { useState } from 'react';
import {
  Activity,
  Bell,
  Blocks,
  CheckCircle2,
  ChevronDown,
  FileCode2,
  Filter,
  GitBranch,
  LayoutDashboard,
  LayoutTemplate,
  Maximize2,
  Minus,
  Play,
  Plus,
  Plug,
  RotateCcw,
  Scan,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

const MINI_SIDEBAR_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Workflows', icon: GitBranch, active: false },
  { label: 'Executions', icon: Activity, active: false },
  { label: 'Templates', icon: LayoutTemplate, active: false },
  { label: 'Integrations', icon: Plug, active: false },
  { label: 'Custom Nodes', icon: Blocks, active: false },
  { label: 'Approvals', icon: ShieldCheck, badge: '2', active: false },
  { label: 'Team', icon: Users, active: false },
  { label: 'Settings', icon: Settings, active: false },
] as const;

const DEMO_STEPS = [
  {
    id: 'webhook',
    label: 'Webhook',
    sub: 'New Enquiry',
    detail: 'Verifies HMAC signature & event ID',
    boxClass: 'border-emerald-200 bg-emerald-50',
  },
  {
    id: 'validate',
    label: 'Validate Data',
    sub: 'Check details',
    detail: 'Validates required fields deterministically',
    boxClass: 'border-indigo-200 bg-indigo-50 text-fm-nodePurple',
  },
  {
    id: 'mongodb',
    label: 'Save to DB',
    sub: 'MongoDB',
    detail: 'Writes record once with checkpoint lock',
    boxClass: 'border-emerald-200 bg-emerald-50',
  },
  {
    id: 'gmail',
    label: 'Send Email',
    sub: 'Confirmation',
    detail: 'Dispatches customer receipt via Gmail',
    boxClass: 'border-blue-200 bg-blue-50/70',
  },
  {
    id: 'slack',
    label: 'Notify Team',
    sub: 'Slack',
    detail: 'Posts alert to #sales-enquiries channel',
    boxClass: 'border-rose-200 bg-rose-50/70',
  },
] as const;

export function HeroWorkflowPreview() {
  const [activeIdx, setActiveIdx] = useState<number>(4);
  const [activated, setActivated] = useState<boolean>(false);

  const selectedStep = DEMO_STEPS[activeIdx] ?? DEMO_STEPS[0];

  const handleStepRun = () => {
    setActiveIdx((prev) => (prev + 1) % DEMO_STEPS.length);
  };

  return (
    <div data-testid="hero-demo-preview" className="relative mx-auto w-full max-w-2xl lg:max-w-none">
      {/* Soft radial mint aura behind studio window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-br from-emerald-100/75 via-fm-mint/45 to-teal-50/40 blur-2xl"
      />

      {/* Subtle accent strokes matching reference corner */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-4 hidden h-8 w-8 text-fm-emerald sm:block"
        viewBox="0 0 32 32"
        fill="none"
      >
        <path d="M8 20L14 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M15 23L26 11" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M18 27L29 23" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>

      {/* Miniature Studio App Window */}
      <div className="relative overflow-hidden rounded-2xl border border-fm-border bg-fm-surface shadow-[0_20px_50px_-12px_rgba(15,23,42,0.12)]">
        {/* Window Top Navigation Bar */}
        <div className="flex h-11 items-center justify-between gap-2 border-b border-fm-border bg-fm-surface px-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fm-emerald text-white">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold tracking-tight text-fm-text">FlowMate</span>
            </div>

            <div className="hidden items-center gap-1 rounded-md border border-fm-border bg-fm-bg px-2 py-0.5 text-[11px] font-medium text-fm-text sm:inline-flex">
              <span>Demo Workspace</span>
              <ChevronDown className="h-3 w-3 text-fm-secondary" aria-hidden="true" />
            </div>
          </div>

          <div className="hidden flex-1 justify-center px-2 md:flex">
            <div className="flex w-full max-w-[230px] items-center justify-between rounded-md border border-fm-border bg-fm-bg px-2 py-1 text-[10px] text-fm-secondary">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
                Search workflows, runs...
              </span>
              <span className="rounded border border-fm-border bg-fm-surface px-1 text-[9px] font-medium">
                Ctrl K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="relative flex h-6 w-6 items-center justify-center rounded-full text-fm-secondary">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-fm-emerald" />
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-semibold text-white">
              FM
            </span>
          </div>
        </div>

        {/* App Body: Sidebar + Visual Workflow Canvas */}
        <div className="grid grid-cols-1 sm:grid-cols-[142px_1fr]">
          {/* Left Miniature Sidebar */}
          <aside
            aria-label="Sample Studio Navigation"
            className="hidden flex-col justify-between border-r border-fm-border bg-fm-surface p-2 sm:flex"
          >
            <ul className="space-y-0.5">
              {MINI_SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.label}
                    className={cn(
                      'flex items-center justify-between rounded-md px-2 py-1 text-[11px]',
                      item.active
                        ? 'bg-fm-mint font-semibold text-emerald-900'
                        : 'text-fm-secondary',
                    )}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {'badge' in item && item.badge && (
                      <span className="rounded-full bg-indigo-100 px-1.5 text-[9px] font-semibold text-indigo-700">
                        {item.badge}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-3 rounded-lg border border-fm-border bg-fm-bg p-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-fm-text">
                <FileCode2 className="h-3 w-3 text-fm-emerald" aria-hidden="true" />
                <span>Sandbox Mode</span>
              </div>
              <p className="mt-0.5 text-[10px] text-fm-secondary">Sample run timeline</p>
              <div className="mt-1.5 rounded bg-fm-emerald px-2 py-1 text-center text-[10px] font-semibold text-white">
                Interactive Demo
              </div>
            </div>
          </aside>

          {/* Right Canvas Container */}
          <div className="flex flex-col bg-fm-bg">
            {/* Workflow Canvas Header Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fm-border bg-fm-surface px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-fm-text">
                  Client Enquiry Automation
                </span>
                <Badge variant="neutral" className="px-1.5 py-0 text-[10px]">
                  {activated ? 'Active' : 'Draft'}
                </Badge>
                <Badge variant="emerald" className="px-1.5 py-0 text-[10px] text-emerald-900">
                  Interactive Demo Preview
                </Badge>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleStepRun}
                  className="inline-flex items-center gap-1 rounded-md border border-fm-border bg-fm-surface px-2 py-1 text-[11px] font-medium text-fm-text transition-colors hover:bg-fm-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                >
                  <Play className="h-3 w-3 text-fm-emerald" aria-hidden="true" />
                  Step Test
                </button>
                <button
                  type="button"
                  onClick={() => setActivated((prev) => !prev)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald',
                    activated
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-fm-emerald hover:bg-fm-emeraldHover',
                  )}
                >
                  {activated ? 'Active' : '+ Activate'}
                </button>
              </div>
            </div>

            {/* Dot-Grid Node Canvas */}
            <div
              className="relative flex flex-1 flex-col justify-between p-4 sm:p-5"
              style={{
                backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
            >
              {/* Connected Horizontal DAG Flow */}
              <div className="my-auto grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-2">
                {DEMO_STEPS.map((step, idx) => {
                  const isCompleted = idx <= activeIdx;
                  const isCurrent = idx === activeIdx;

                  return (
                    <div key={step.id} className="relative flex items-center">
                      <button
                        type="button"
                        onClick={() => setActiveIdx(idx)}
                        className={cn(
                          'relative flex w-full flex-col items-center rounded-xl border bg-fm-surface p-2.5 text-center shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald',
                          isCurrent
                            ? 'border-fm-emerald ring-2 ring-fm-emerald/20'
                            : 'border-fm-border hover:border-slate-300',
                        )}
                      >
                        <CheckCircle2
                          aria-hidden="true"
                          className={cn(
                            'absolute right-1.5 top-1.5 h-3.5 w-3.5',
                            isCompleted ? 'text-fm-emerald' : 'text-slate-300',
                          )}
                        />
                        <div
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-lg border',
                            step.boxClass,
                          )}
                        >
                          {step.id === 'validate' ? (
                            <Filter className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <IntegrationIcon integrationKey={step.id} className="h-4 w-4" />
                          )}
                        </div>
                        <span className="mt-2 text-[11px] font-semibold leading-tight text-fm-text">
                          {step.label}
                        </span>
                        <span className="mt-0.5 text-[10px] leading-tight text-fm-secondary">
                          {step.sub}
                        </span>
                      </button>

                      {/* Connector arrow between nodes */}
                      {idx < DEMO_STEPS.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none hidden text-xs font-bold text-slate-400 sm:inline-block sm:px-0.5"
                        >
                          →
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Selected Step Inspection Strip */}
              <div className="mt-4 rounded-lg border border-fm-border bg-fm-surface/95 px-3 py-2 text-[11px] text-fm-secondary shadow-sm backdrop-blur">
                <span className="font-semibold text-fm-text">{selectedStep.label}:</span>{' '}
                {selectedStep.detail}
              </div>

              {/* Bottom Floating Studio Canvas Controls */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg border border-fm-border bg-fm-surface p-1 shadow-sm">
                  <button
                    type="button"
                    aria-label="Advance demo step"
                    onClick={handleStepRun}
                    className="rounded p-1 text-fm-emerald hover:bg-fm-mint/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Reset demo steps"
                    onClick={() => setActiveIdx(0)}
                    className="rounded p-1 text-fm-secondary hover:bg-fm-bg hover:text-fm-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="rounded p-1 text-fm-secondary" aria-hidden="true">
                    <Scan className="h-3.5 w-3.5" />
                  </span>
                  <span className="rounded p-1 text-fm-secondary" aria-hidden="true">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 rounded-lg border border-fm-border bg-fm-surface px-2.5 py-1 text-[11px] font-medium text-fm-text shadow-sm">
                  <Minus className="h-3 w-3 text-fm-secondary" aria-hidden="true" />
                  <span>100%</span>
                  <Plus className="h-3 w-3 text-fm-secondary" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
