'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Archive, Copy, Pause, Play, Trash2, ExternalLink } from 'lucide-react';
import type { WorkflowSummaryDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/button';

export function WorkflowActionsMenu({
  workspaceSlug,
  workflow,
  canWrite,
}: {
  workspaceSlug: string;
  workflow: WorkflowSummaryDto;
  canWrite: boolean;
}) {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['workflows', workspaceSlug] });

  const duplicate = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceSlug}/workflows/${workflow.id}/duplicate`, {
        method: 'POST',
      }),
    onSuccess: invalidate,
  });

  const pause = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceSlug}/workflows/${workflow.id}/pause`, {
        method: 'POST',
      }),
    onSuccess: invalidate,
  });

  const activate = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceSlug}/workflows/${workflow.id}/activate`, {
        method: 'POST',
        body: JSON.stringify({ versionId: workflow.activeVersionId }),
      }),
    onSuccess: invalidate,
  });

  const archive = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceSlug}/workflows/${workflow.id}/archive`, {
        method: 'POST',
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceSlug}/workflows/${workflow.id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Button variant="secondary" size="sm" asChild>
        <Link href={`/w/${workspaceSlug}/workflows/${workflow.id}/studio`}>
          <ExternalLink className="h-3.5 w-3.5" />
          Studio
        </Link>
      </Button>
      {canWrite && (
        <>
          <Button
            variant="secondary"
            size="sm"
            title="Duplicate"
            onClick={() => duplicate.mutate()}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          {workflow.lifecycle === 'active' && (
            <Button variant="secondary" size="sm" title="Pause" onClick={() => pause.mutate()}>
              <Pause className="h-3.5 w-3.5" />
            </Button>
          )}
          {workflow.lifecycle === 'paused' && workflow.activeVersionId && (
            <Button
              variant="secondary"
              size="sm"
              title="Resume"
              onClick={() => activate.mutate()}
            >
              <Play className="h-3.5 w-3.5" />
            </Button>
          )}
          {workflow.lifecycle !== 'archived' && (
            <Button
              variant="secondary"
              size="sm"
              title="Archive"
              onClick={() => archive.mutate()}
            >
              <Archive className="h-3.5 w-3.5" />
            </Button>
          )}
          {(workflow.lifecycle === 'draft' || workflow.lifecycle === 'archived') && (
            <Button
              variant="secondary"
              size="sm"
              title="Delete"
              onClick={() => {
                if (window.confirm(`Delete "${workflow.name}"?`)) remove.mutate();
              }}
            >
              <Trash2 className="h-3.5 w-3.5 text-red-600" />
            </Button>
          )}
        </>
      )}
    </div>
  );
}
