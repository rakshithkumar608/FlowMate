'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Grid2x2, List, Plus, Search } from 'lucide-react';
import type {
  TriggerType,
  WorkflowCountsDto,
  WorkflowLifecycle,
  WorkflowSummaryDto,
} from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CreateWorkflowDialog } from './create-workflow-dialog';
import { WorkflowActionsMenu } from './workflow-actions-menu';
import { WorkflowKpiCards } from './workflow-kpi-cards';

const TABS: Array<{ key: WorkflowLifecycle | 'all'; label: string }> = [
  { key: 'all', label: 'All Workflows' },
  { key: 'active', label: 'Active' },
  { key: 'draft', label: 'Drafts' },
  { key: 'paused', label: 'Paused' },
  { key: 'archived', label: 'Archived' },
];

export function WorkflowsList({
  workspaceSlug,
  canWrite,
}: {
  workspaceSlug: string;
  canWrite: boolean;
}) {
  const [status, setStatus] = useState<WorkflowLifecycle | 'all'>('all');
  const [trigger, setTrigger] = useState<TriggerType | ''>('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'updatedAt' | 'name' | 'createdAt'>('updatedAt');
  const [view, setView] = useState<'table' | 'grid'>('table');
  const [createOpen, setCreateOpen] = useState(false);

  const queryParams = new URLSearchParams();
  if (status !== 'all') queryParams.set('status', status);
  if (trigger) queryParams.set('trigger', trigger);
  if (search.trim()) queryParams.set('q', search.trim());
  queryParams.set('sort', sort);

  const { data, isLoading } = useQuery({
    queryKey: ['workflows', workspaceSlug, status, trigger, search, sort],
    queryFn: async () => {
      const res = await apiFetch<{
        data: WorkflowSummaryDto[];
        meta: { nextCursor: string | null; counts: WorkflowCountsDto };
      }>(`/workspaces/${workspaceSlug}/workflows?${queryParams.toString()}`);
      return res;
    },
  });

  const workflows = data?.data ?? [];
  const counts = data?.meta.counts;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-fm-text">Workflows</h1>
          <p className="text-sm text-fm-secondary">
            Build, validate, version, and run deterministic automations.
          </p>
        </div>
        {canWrite && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Workflow
          </Button>
        )}
      </div>

      <WorkflowKpiCards counts={counts} />

      <div className="flex flex-wrap items-center gap-2 border-b border-fm-border pb-2">
        {TABS.map((tab) => {
          const count = counts ? counts[tab.key] : 0;
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatus(tab.key)}
              className={`rounded-btn px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-fm-mint text-[#065F46]'
                  : 'text-fm-secondary hover:bg-fm-surface hover:text-fm-text'
              }`}
            >
              {tab.label} <span className="ml-1 text-xs opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-fm-secondary" />
          <Input
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={trigger}
          onChange={(e) => setTrigger(e.target.value as TriggerType | '')}
          aria-label="Filter by trigger"
          className="h-10 rounded-btn border border-fm-border bg-fm-surface px-3 text-sm text-fm-text"
        >
          <option value="">All Triggers</option>
          <option value="manual">Manual</option>
          <option value="webhook">Webhook</option>
          <option value="schedule">Schedule</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'updatedAt' | 'name' | 'createdAt')}
          aria-label="Sort workflows"
          className="h-10 rounded-btn border border-fm-border bg-fm-surface px-3 text-sm text-fm-text"
        >
          <option value="updatedAt">Last Updated</option>
          <option value="name">Name</option>
          <option value="createdAt">Created</option>
        </select>
        <div className="flex rounded-btn border border-fm-border bg-fm-surface p-0.5">
          <button
            type="button"
            aria-label="Table view"
            onClick={() => setView('table')}
            className={`rounded p-1.5 ${view === 'table' ? 'bg-fm-mint text-fm-emerald' : 'text-fm-secondary'}`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            onClick={() => setView('grid')}
            className={`rounded p-1.5 ${view === 'grid' ? 'bg-fm-mint text-fm-emerald' : 'text-fm-secondary'}`}
          >
            <Grid2x2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : workflows.length === 0 ? (
        <div className="rounded-card border border-fm-border bg-fm-surface p-10 text-center">
          <h2 className="text-lg font-semibold text-fm-text">No workflows found</h2>
          <p className="mt-1 text-sm text-fm-secondary">
            Create your first workflow to start automating tasks in this workspace.
          </p>
          {canWrite && (
            <Button className="mt-4" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create your first workflow
            </Button>
          )}
        </div>
      ) : view === 'table' ? (
        <div className="overflow-x-auto rounded-card border border-fm-border bg-fm-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-fm-border bg-fm-bg text-xs uppercase text-fm-secondary">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Nodes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-fm-border">
              {workflows.map((wf) => (
                <tr key={wf.id} className="hover:bg-fm-bg/50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-fm-text">{wf.name}</p>
                    {wf.description && (
                      <p className="text-xs text-fm-secondary">{wf.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 capitalize text-fm-secondary">
                    {wf.triggerType ?? 'none'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-fm-mint px-2.5 py-0.5 text-xs font-semibold capitalize text-[#065F46]">
                      {wf.lifecycle}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-fm-secondary">
                    {wf.latestVersion > 0 ? `v${wf.latestVersion}` : 'Draft'}
                  </td>
                  <td className="px-4 py-3 text-fm-secondary">{wf.nodeCount}</td>
                  <td className="px-4 py-3">
                    <WorkflowActionsMenu
                      workspaceSlug={workspaceSlug}
                      workflow={wf}
                      canWrite={canWrite}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="flex flex-col justify-between rounded-card border border-fm-border bg-fm-surface p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-fm-text">{wf.name}</h3>
                  <span className="rounded-full bg-fm-mint px-2 py-0.5 text-xs font-semibold capitalize text-[#065F46]">
                    {wf.lifecycle}
                  </span>
                </div>
                <p className="mt-1 text-xs text-fm-secondary">
                  {wf.description || 'No description'}
                </p>
                <p className="mt-3 text-xs text-fm-secondary">
                  Trigger: <span className="capitalize">{wf.triggerType ?? 'none'}</span> · Nodes:{' '}
                  {wf.nodeCount}
                </p>
              </div>
              <div className="mt-4 border-t border-fm-border pt-3">
                <WorkflowActionsMenu
                  workspaceSlug={workspaceSlug}
                  workflow={wf}
                  canWrite={canWrite}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateWorkflowDialog
        workspaceSlug={workspaceSlug}
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
