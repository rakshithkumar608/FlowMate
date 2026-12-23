'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode, useState } from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  CheckSquare,
  CreditCard,
  FileCode2,
  GitBranch,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { WorkspaceDto, WorkspaceSummaryDto } from '@flowmate/contracts';
import { FlowMateLogo } from '@/components/brand/flowmate-logo';
import { cn } from '@/lib/cn';
import { useAuth } from '@/features/auth/auth-context';
import { GlobalSearchModal } from './global-search-modal';
import { NotificationsPopover } from './notifications-popover';
import { UserMenu } from './user-menu';
import { WorkspaceSwitcher } from './workspace-switcher';

interface NavGroup {
  label: string;
  items: Array<{ slug: string; label: string; icon: typeof LayoutDashboard }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { slug: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { slug: 'workflows', label: 'Workflows', icon: GitBranch },
      { slug: 'executions', label: 'Executions', icon: Activity },
      { slug: 'analytics', label: 'Analytics', icon: BarChart3 },
      { slug: 'approvals', label: 'Approvals', icon: CheckSquare },
    ],
  },
  {
    label: 'RESOURCES',
    items: [
      { slug: 'templates', label: 'Templates', icon: Boxes },
      { slug: 'integrations', label: 'Integrations', icon: Plug },
      { slug: 'custom-nodes', label: 'Custom Nodes', icon: FileCode2 },
      { slug: 'credentials', label: 'Credentials', icon: KeyRound },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { slug: 'team', label: 'Team', icon: Users },
      { slug: 'settings', label: 'Settings', icon: Settings },
      { slug: 'billing', label: 'Billing & Usage', icon: CreditCard },
    ],
  },
];

export function AppShell({
  workspace,
  workspaces,
  children,
}: {
  workspace: WorkspaceDto;
  workspaces: WorkspaceSummaryDto[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const runPct = Math.min(
    100,
    Math.round((workspace.usage.monthlyRunsUsed / Math.max(1, workspace.usage.monthlyRunsLimit)) * 100),
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-fm-surface">
      <div className="flex h-16 items-center justify-between border-b border-fm-border px-4">
        <FlowMateLogo href={`/w/${workspace.slug}/dashboard`} showWordmark={!collapsed} />
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => setCollapsed((v) => !v)}
          className="hidden rounded-btn p-1.5 text-fm-secondary hover:bg-fm-bg lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <div className="p-3">
        <WorkspaceSwitcher
          currentSlug={workspace.slug}
          workspaces={workspaces}
          collapsed={collapsed}
        />
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-fm-secondary">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const href = `/w/${workspace.slug}/${item.slug}`;
                const active = pathname === href || pathname.startsWith(`${href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.slug}>
                    <Link
                      href={href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        'flex items-center gap-2.5 rounded-btn px-2.5 py-2 text-sm font-medium transition-colors',
                        active
                          ? 'bg-fm-mint text-[#065F46]'
                          : 'text-fm-secondary hover:bg-fm-bg hover:text-fm-text',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', active && 'text-fm-emerald')} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="space-y-3 border-t border-fm-border p-3">
          <div className="rounded-card border border-fm-border bg-fm-bg p-3">
            <div className="flex items-center justify-between text-xs font-medium text-fm-text">
              <span>{workspace.usage.planName} Plan</span>
              <span>
                {workspace.usage.monthlyRunsUsed} / {workspace.usage.monthlyRunsLimit}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-fm-border">
              <div
                className="h-full rounded-full bg-fm-emerald transition-all"
                style={{ width: `${runPct}%` }}
              />
            </div>
            <Link
              href={`/w/${workspace.slug}/billing`}
              className="mt-2.5 inline-block text-xs font-semibold text-fm-emerald hover:underline"
            >
              Upgrade Plan →
            </Link>
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-fm-emerald text-xs font-semibold text-white">
              {(user?.name ?? 'U').trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-fm-text">{user?.name}</p>
              <p className="truncate text-[11px] text-fm-secondary">{user?.email}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-fm-bg">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-fm-border transition-[width] lg:block',
          collapsed ? 'w-[72px]' : 'w-[240px]',
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-[240px] border-r border-fm-border bg-fm-surface">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-2 top-3 rounded-btn p-1.5 text-fm-secondary hover:bg-fm-bg"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-fm-border bg-fm-surface px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-btn p-2 text-fm-secondary hover:bg-fm-bg lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-full max-w-md items-center justify-between rounded-btn border border-fm-border bg-fm-bg px-3 text-sm text-fm-secondary hover:bg-fm-surface"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-4 w-4 shrink-0" />
                Search workflows, executions, templates...
              </span>
              <kbd className="hidden rounded border border-fm-border bg-fm-surface px-1.5 py-0.5 text-[11px] font-medium sm:inline">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <NotificationsPopover workspaceId={workspace.id} />
            <a
              href="/docs"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Help documentation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-btn text-fm-secondary hover:bg-fm-bg hover:text-fm-text"
            >
              <HelpCircle className="h-4 w-4" />
            </a>
            <UserMenu workspaceSlug={workspace.slug} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      <GlobalSearchModal
        workspaceId={workspace.id}
        open={searchOpen}
        onOpenChange={setSearchOpen}
      />
    </div>
  );
}
