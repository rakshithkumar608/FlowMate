'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { hasCapability, WorkspaceDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { WorkflowsList } from '@/features/workflows/workflows-list';

export default function WorkflowsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: workspace } = useQuery({
    queryKey: ['workspace', slug],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceDto }>(`/workspaces/${slug}`);
      return res.data;
    },
  });

  const canWrite = workspace
    ? hasCapability(workspace.role, workspace.capabilities, 'workflow:write')
    : false;

  return <WorkflowsList workspaceSlug={slug} canWrite={canWrite} />;
}
