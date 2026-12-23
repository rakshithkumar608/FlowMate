'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { WorkspaceDto } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function WorkspaceSettingsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: ws } = useQuery({
    queryKey: ['workspace', slug],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceDto }>(`/workspaces/${slug}`);
      return res.data;
    },
  });

  const [name, setName] = useState('');
  const [nextSlug, setNextSlug] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ws) {
      setName(ws.name);
      setNextSlug(ws.slug);
      setTimezone(ws.timezone);
    }
  }, [ws]);

  if (!ws) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setError(null);
    try {
      const res = await apiFetch<{ data: WorkspaceDto }>(`/workspaces/${slug}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({ name, slug: nextSlug, timezone }),
      });
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      setSaved(true);
      if (res.data.slug !== slug) {
        router.replace(`/w/${res.data.slug}/settings`);
      } else {
        await queryClient.invalidateQueries({ queryKey: ['workspace', slug] });
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save settings.');
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-fm-text">Workspace Settings</h1>
        <p className="text-sm text-fm-secondary">Update general workspace details and timezone.</p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-card border border-fm-border bg-fm-surface p-6"
      >
        {error && <Alert variant="error">{error}</Alert>}
        {saved && <Alert variant="success">Settings saved.</Alert>}
        <div>
          <label htmlFor="s-name" className="mb-1.5 block text-sm font-medium text-fm-text">
            Name
          </label>
          <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="s-slug" className="mb-1.5 block text-sm font-medium text-fm-text">
            URL Slug
          </label>
          <Input id="s-slug" value={nextSlug} onChange={(e) => setNextSlug(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="s-tz" className="mb-1.5 block text-sm font-medium text-fm-text">
            Timezone
          </label>
          <Input id="s-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} required />
        </div>
        <Button type="submit">Save Changes</Button>
      </form>
    </div>
  );
}
