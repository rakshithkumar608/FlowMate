import { Activity, AlertTriangle, CheckCircle2, GitBranch } from 'lucide-react';
import type { WorkflowCountsDto } from '@flowmate/contracts';

export function WorkflowKpiCards({ counts }: { counts?: WorkflowCountsDto }) {
  const cards = [
    { label: 'Total Workflows', value: String(counts?.all ?? 0), icon: GitBranch },
    { label: 'Active Workflows', value: String(counts?.active ?? 0), icon: Activity },
    { label: 'Success Rate', value: `${counts?.successRatePct ?? 0}%`, icon: CheckCircle2 },
    { label: 'Failed Runs', value: String(counts?.failedRuns ?? 0), icon: AlertTriangle },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <p className="mt-2.5 text-2xl font-bold text-fm-text">{card.value}</p>
          </div>
        );
      })}
    </div>
  );
}
