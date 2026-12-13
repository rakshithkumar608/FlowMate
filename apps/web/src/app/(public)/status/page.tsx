'use client';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { ReadinessData } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';

export default function FoundationHealthPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: () => apiFetch<{ data: ReadinessData }>('/health/ready'),
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center p-6">
      <div className="rounded-card border border-fm-border bg-fm-surface p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex rounded-full bg-fm-mint px-3 py-1 text-xs font-medium text-fm-emerald">
              Phase 01 Foundation Check
            </span>
            <h1 className="mt-3 text-2xl font-semibold text-fm-text">
              FlowMate System Readiness
            </h1>
            <p className="mt-1 text-sm text-fm-secondary">
              Live check via Next.js same-origin proxy to Express API, MongoDB Replica Set, and Redis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-btn border border-fm-border bg-fm-surface px-3 py-2 text-sm font-medium text-fm-text hover:bg-fm-bg disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="mt-6 rounded-btn border border-fm-border bg-fm-bg p-4">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-fm-secondary">
              <Loader2 className="h-4 w-4 animate-spin text-fm-emerald" />
              Checking live backend dependencies...
            </div>
          ) : isError ? (
            <div className="flex items-start gap-2 text-sm text-fm-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Backend unavailable: {error instanceof Error ? error.message : 'Unknown error'}
              </span>
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 font-medium text-fm-emerald">
                <CheckCircle2 className="h-4 w-4" />
                Status: {data?.data.status}
              </div>
              <ul className="space-y-1 text-fm-secondary">
                <li>MongoDB: {data?.data.checks.mongodb}</li>
                <li>MongoDB Replica Set: {data?.data.checks.mongodbReplicaSet}</li>
                <li>Redis: {data?.data.checks.redis}</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
