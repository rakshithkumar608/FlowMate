'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import type { TriggerType, WorkflowDto } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CreateWorkflowDialog({
  workspaceSlug,
  open,
  onClose,
}: {
  workspaceSlug: string;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [initialTrigger, setInitialTrigger] = useState<TriggerType>('manual');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ data: WorkflowDto }>(`/workspaces/${workspaceSlug}/workflows`, {
        method: 'POST',
        body: JSON.stringify({ name, description, initialTrigger }),
      });
      await queryClient.invalidateQueries({ queryKey: ['workflows', workspaceSlug] });
      onClose();
      setName('');
      setDescription('');
      router.push(`/w/${workspaceSlug}/workflows/${res.data.id}/studio`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create workflow.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-fm-border bg-fm-surface p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-fm-text">Create Workflow</h2>
        <p className="mt-1 text-sm text-fm-secondary">
          Start a new deterministic workflow draft inside this workspace.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && <Alert variant="error">{error}</Alert>}

          <div>
            <label htmlFor="wf-name" className="mb-1.5 block text-sm font-medium text-fm-text">
              Workflow name
            </label>
            <Input
              id="wf-name"
              required
              minLength={2}
              maxLength={100}
              placeholder="Client Enquiry Automation"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="wf-desc" className="mb-1.5 block text-sm font-medium text-fm-text">
              Description (optional)
            </label>
            <Input
              id="wf-desc"
              maxLength={500}
              placeholder="Validate webhook payloads and notify team."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="wf-trigger" className="mb-1.5 block text-sm font-medium text-fm-text">
              Initial trigger
            </label>
            <select
              id="wf-trigger"
              value={initialTrigger}
              onChange={(e) => setInitialTrigger(e.target.value as TriggerType)}
              className="h-10 w-full rounded-btn border border-fm-border bg-fm-surface px-3 text-sm text-fm-text"
            >
              <option value="manual">Manual Trigger</option>
              <option value="webhook">Webhook Trigger</option>
              <option value="schedule">Schedule (Cron)</option>
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Workflow'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
