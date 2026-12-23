'use client';

import { useState } from 'react';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function InviteForm({
  workspaceIdOrSlug,
  onInvited,
}: {
  workspaceIdOrSlug: string;
  onInvited?: () => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'editor' | 'viewer'>('editor');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await apiFetch(`/workspaces/${workspaceIdOrSlug}/invitations`, {
        method: 'POST',
        body: JSON.stringify({ email, role }),
      });
      setSuccess(`Invitation sent to ${email}`);
      setEmail('');
      onInvited?.();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to send invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          required
          placeholder="teammate@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'admin' | 'editor' | 'viewer')}
          aria-label="Member role"
          className="h-10 rounded-btn border border-fm-border bg-fm-surface px-3 text-sm text-fm-text"
        >
          <option value="editor">Editor</option>
          <option value="admin">Admin</option>
          <option value="viewer">Viewer</option>
        </select>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Sending...' : 'Send Invite'}
        </Button>
      </div>
    </form>
  );
}
