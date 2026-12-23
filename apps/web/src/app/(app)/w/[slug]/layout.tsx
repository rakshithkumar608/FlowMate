'use client';

import { ReactNode } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import type { WorkspaceDto, WorkspaceSummaryDto } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { AppShell } from '@/components/layout/app-shell';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const wsQuery = useQuery({
    queryKey: ['workspace', slug],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceDto }>(`/workspaces/${slug}`);
      return res.data;
    },
    retry: false,
  });

  const listQuery = useQuery({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceSummaryDto[] }>('/workspaces');
      return res.data;
    },
  });

  if (wsQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-fm-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-fm-emerald" />
        Loading workspace...
      </div>
    );
  }

  if (wsQuery.error) {
    if (wsQuery.error instanceof ApiClientError && wsQuery.error.status === 401) {
      router.replace('/login');
      return null;
    }
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="text-xl font-bold text-fm-text">Workspace not found</h1>
        <p className="mt-1 text-sm text-fm-secondary">
          You do not have access to this workspace or it does not exist.
        </p>
      </div>
    );
  }

  return (
    <AppShell workspace={wsQuery.data!} workspaces={listQuery.data ?? []}>
      {children}
    </AppShell>
  );
}
