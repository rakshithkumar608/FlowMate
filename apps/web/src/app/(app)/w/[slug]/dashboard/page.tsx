'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Activity, GitBranch, Users } from 'lucide-react';
import type { WorkspaceDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/button';

export default function WorkspaceDashboardPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: ws } = useQuery({
    queryKey: ['workspace', slug],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceDto }>(`/workspaces/${slug}`);
      return res.data;
    },
  });

  if (!ws) return null;

  const cards = [
    {
      label: 'Workflows',
      value: `${ws.usage.workflowsUsed} / ${ws.usage.workflowsLimit}`,
      icon: GitBranch,
    },
    {
      label: 'Monthly Executions',
      value: `${ws.usage.monthlyRunsUsed} / ${ws.usage.monthlyRunsLimit}`,
      icon: Activity,
    },
    {
      label: 'Team Members',
      value: `${ws.usage.membersUsed} / ${ws.usage.membersLimit}`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-fm-text">{ws.name}</h1>
          <p className="text-sm text-fm-secondary">
            {ws.usage.planName} plan · Real-time workspace quota summary
          </p>
        </div>
        <Button asChild>
          <Link href={`/w/${ws.slug}/team`}>Manage Team</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-card border border-fm-border bg-fm-surface p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-fm-secondary">{card.label}</p>
                <Icon className="h-4 w-4 text-fm-emerald" />
              </div>
              <p className="mt-3 text-2xl font-bold text-fm-text">{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-card border border-fm-border bg-fm-surface p-8 text-center">
        <h2 className="text-lg font-semibold text-fm-text">No executions yet</h2>
        <p className="mt-1 text-sm text-fm-secondary">
          Real workflow metrics and execution logs will appear here once you create and run
          workflows.
        </p>
      </div>
    </div>
  );
}
