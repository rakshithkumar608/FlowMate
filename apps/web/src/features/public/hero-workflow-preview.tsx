'use client';

import { useState } from 'react';
import {
  Activity,
  Bell,
  Blocks,
  Check,
  ChevronDown,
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
  Webhook,
  Zap,
} from 'lucide-react';
import { IntegrationIcon } from '@/components/brand/integration-icons';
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
    cardClass: 'border-emerald-200 bg-[#F0FDF4]',
  },
  {
    id: 'validate',
    label: 'Validate Data',
    sub: 'Check details',
    detail: 'Validates payload fields deterministically',
    cardClass: 'border-violet-200 bg-[#F5F3FF]',
  },
  {
    id: 'mongodb',
    label: 'Save to DB',
    sub: 'MongoDB',
    detail: 'Writes record once with checkpoint lock',
    cardClass: 'border-emerald-200 bg-[#ECFDF5]',
  },
  {
    id: 'gmail',
    label: 'Send Email',
    sub: 'Confirmation',
    detail: 'Dispatches confirmation email via Gmail',
    cardClass: 'border-sky-200 bg-[#F0F9FF]',
  },
  {
    id: 'slack',
    label: 'Notify Team',
    sub: 'Slack',
    detail: 'Posts team alert to Slack channel',
    cardClass: 'border-rose-200 bg-[#FFF1F2]',
  },
] as const;

export function HeroWorkflowPreview() {
  const [activeIdx, setActiveIdx] = useState<number>(4);
  const [activated, setActivated] = useState<boolean>(false);
  const [interacted, setInteracted] = useState<boolean>(false);

  const selectedStep = DEMO_STEPS[activeIdx] ?? DEMO_STEPS[0];

  const handleStepRun = () => {
    setInteracted(true);
    setActiveIdx((prev) => (prev + 1) % DEMO_STEPS.length);
  };

  return (
    <div data-testid="hero-demo-preview" className="relative mx-auto w-full">
      {/* Large soft radial mint halo matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 rounded-[44px] bg-[radial-gradient(circle_at_58%_50%,rgba(167,243,208,0.75),rgba(209,250,229,0.35)_52%,transparent_76%)] blur-2xl"
      />

      {/* Top-right emerald accent marks */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-3 -top-5 hidden h-9 w-9 text-fm-emerald sm:block"
        viewBox="0 0 36 36"
        fill="none"
      >
        <path d="M9 22L16 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M17 25L29 12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M21 30L33 25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>

      {/* Main Floating Studio Window */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_65px_-14px_rgba(15,23,42,0.16)]">
        {/* Top Application Header Bar */}
        <div className="flex h-11 items-center justify-between gap-2 border-b border-slate-100 bg-white px-3.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-fm-emerald text-white">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold tracking-tight text-slate-900">FlowMate</span>
            </div>

            <span className="hidden items-center gap-1 text-[11px] font-medium text-slate-600 sm:inline-flex">
              Demo Workspace
              <ChevronDown className="h-3 w-3 text-slate-400" aria-hidden="true" />
            </span>
          </div>

          <div className="hidden flex-1 justify-center px-2 md:flex">
            <div className="flex w-full max-w-[230px] items-center justify-between rounded-md border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-[10px] text-slate-600">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
                Search workflows, runs...
              </span>
              <span className="rounded border border-slate-200 bg-white px-1 text-[9px] font-medium text-slate-700">
                Ctrl K
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="relative flex h-6 w-6 items-center justify-center text-slate-500">
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-semibold text-white">
              FM
            </span>
          </div>
        </div>

        {/* Studio Interior */}
        <div className="grid grid-cols-1 xl:grid-cols-[136px_1fr]">
          {/* Left Studio Sidebar */}
          <aside
            aria-label="Sample Studio Navigation"
            className="hidden flex-col justify-between border-r border-slate-100 bg-white p-2.5 xl:flex"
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
                        ? 'bg-emerald-50 font-semibold text-emerald-700'
                        : 'text-slate-600',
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

            <div className="mt-4 rounded-lg border border-slate-200/80 bg-slate-50/90 p-2 text-center">
              <p className="text-[10px] font-semibold text-slate-800">Interactive Demo Preview</p>
              <p className="mt-0.5 text-[9px] text-slate-500">Click nodes to inspect</p>
            </div>
          </aside>

          {/* Right Canvas Area */}
          <div className="flex min-w-0 flex-col bg-[#F8FAFC]">
            {/* Workflow Canvas Header Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <GitBranch className="h-3.5 w-3.5 shrink-0 text-fm-emerald" aria-hidden="true" />
                <span className="truncate text-xs font-semibold text-slate-900">
                  Client Enquiry Automation
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  {activated ? 'Active' : 'Draft'}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleStepRun}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                >
                  <Play className="h-2.5 w-2.5 text-slate-600" aria-hidden="true" />
                  Test Workflow
                </button>
                <button
                  type="button"
                  onClick={() => setActivated((prev) => !prev)}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald',
                    activated
                      ? 'bg-emerald-800 hover:bg-emerald-900'
                      : 'bg-emerald-700 hover:bg-emerald-800',
                  )}
                >
                  {activated ? 'Active' : '+ Activate'}
                </button>
              </div>
            </div>

            {/* Ensure Interactive Demo Preview text exists cleanly for accessibility/tests below xl */}
            <span className="sr-only">Interactive Demo Preview</span>

            {/* Dot-Grid Canvas */}
            <div
              className="relative flex min-h-[245px] flex-1 flex-col justify-between p-4 sm:p-5"
              style={{
                backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                backgroundSize: '16px 16px',
              }}
            >
              {/* Centered 5-Node Horizontal Pipeline */}
              <div className="my-auto flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap sm:justify-between sm:gap-1">
                {DEMO_STEPS.map((step, idx) => {
                  const isCompleted = idx <= activeIdx;
                  const isCurrent = idx === activeIdx;

                  return (
                    <div key={step.id} className="flex min-w-0 flex-1 items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setInteracted(true);
                          setActiveIdx(idx);
                        }}
                        className={cn(
                          'relative flex w-full min-w-[82px] flex-col items-center rounded-xl border px-2 py-3.5 text-center shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald',
                          step.cardClass,
                          isCurrent && interacted && 'ring-2 ring-fm-emerald/45',
                        )}
                      >
                        {/* Top-right emerald completion check */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-white shadow-sm',
                            isCompleted ? 'bg-fm-emerald' : 'bg-slate-300',
                          )}
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>

                        <div className="flex h-7 w-7 items-center justify-center">
                          {step.id === 'webhook' ? (
                            <Webhook className="h-5 w-5 text-fm-emerald" aria-hidden="true" />
                          ) : step.id === 'validate' ? (
                            <Filter className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                          ) : (
                            <IntegrationIcon integrationKey={step.id} className="h-5 w-5" />
                          )}
                        </div>

                        <span className="mt-2 whitespace-nowrap text-[11px] font-semibold leading-tight text-slate-900">
                          {step.label}
                        </span>
                        <span className="mt-0.5 whitespace-nowrap text-[10px] leading-tight text-slate-700">
                          {step.sub}
                        </span>
                      </button>

                      {idx < DEMO_STEPS.length - 1 && (
                        <svg
                          aria-hidden="true"
                          className="hidden h-4 w-5 shrink-0 text-slate-400 sm:block"
                          viewBox="0 0 20 16"
                          fill="none"
                        >
                          <path
                            d="M1 8H17M17 8L13 4.5M17 8L13 11.5"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Optional interactive node status pill when clicked */}
              {interacted && (
                <div className="mx-auto mb-2 rounded-full border border-emerald-200 bg-white/95 px-3 py-0.5 text-[11px] text-slate-600 shadow-sm">
                  <strong className="text-slate-900">{selectedStep.label}:</strong>{' '}
                  {selectedStep.detail}
                </div>
              )}

              {/* Bottom Floating Studio Controls */}
              <div className="flex items-center justify-between gap-2 pt-2">
                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white p-1 shadow-sm">
                  <button
                    type="button"
                    aria-label="Advance demo step"
                    onClick={handleStepRun}
                    className="rounded p-1 text-fm-emerald hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Reset demo steps"
                    onClick={() => {
                      setInteracted(true);
                      setActiveIdx(0);
                    }}
                    className="rounded p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fm-emerald"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="rounded p-1 text-slate-400" aria-hidden="true">
                    <Scan className="h-3.5 w-3.5" />
                  </span>
                  <span className="rounded p-1 text-slate-400" aria-hidden="true">
                    <Maximize2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-sm">
                  <Minus className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  <span>100%</span>
                  <Plus className="h-3 w-3 text-slate-400" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
