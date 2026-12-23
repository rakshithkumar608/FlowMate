'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import type { WorkspaceDto } from '@flowmate/contracts';
import { apiFetch, ApiClientError } from '@/lib/api-client';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

export function WorkspaceForm({ redirectOnSuccess = '/onboarding/invite' }: { redirectOnSuccess?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'unavailable'>('idle');
  const [slugMessage, setSlugMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(toSlug(name));
  }, [name, slugTouched]);

  useEffect(() => {
    if (slug.trim().length < 4) {
      setSlugStatus('idle');
      return;
    }
    const timer = setTimeout(async () => {
      setSlugStatus('checking');
      try {
        const res = await apiFetch<{ data: { available: boolean; reason?: string } }>(
          `/workspaces/check-slug?slug=${encodeURIComponent(slug)}`,
        );
        if (res.data.available) {
          setSlugStatus('available');
          setSlugMessage('Slug is available');
        } else {
          setSlugStatus('unavailable');
          setSlugMessage(res.data.reason ?? 'Slug is already taken');
        }
      } catch {
        setSlugStatus('idle');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ data: WorkspaceDto }>('/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name, slug, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }),
      });
      const target =
        redirectOnSuccess === '/onboarding/invite'
          ? `/onboarding/invite?slug=${encodeURIComponent(res.data.slug)}`
          : `/w/${res.data.slug}/dashboard`;
      router.replace(target);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to create workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <div>
        <label htmlFor="ws-name" className="mb-1.5 block text-sm font-medium text-fm-text">
          Workspace name
        </label>
        <Input
          id="ws-name"
          required
          minLength={2}
          maxLength={80}
          placeholder="Acme Operations"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="ws-slug" className="mb-1.5 block text-sm font-medium text-fm-text">
          Workspace URL slug
        </label>
        <div className="flex items-center rounded-btn border border-fm-border bg-fm-bg pl-3">
          <span className="text-sm text-fm-secondary">/w/</span>
          <Input
            id="ws-slug"
            required
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="acme-operations"
            className="border-0 bg-transparent focus-visible:ring-0"
          />
        </div>
        {slugStatus === 'checking' && (
          <p className="mt-1 flex items-center gap-1 text-xs text-fm-secondary">
            <Loader2 className="h-3 w-3 animate-spin" /> Checking availability...
          </p>
        )}
        {slugStatus === 'available' && (
          <p className="mt-1 flex items-center gap-1 text-xs text-emerald-700">
            <CheckCircle2 className="h-3 w-3" /> {slugMessage}
          </p>
        )}
        {slugStatus === 'unavailable' && (
          <p className="mt-1 flex items-center gap-1 text-xs text-red-700">
            <XCircle className="h-3 w-3" /> {slugMessage}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={submitting || slugStatus === 'unavailable'}>
        {submitting ? 'Creating workspace...' : 'Create workspace'}
      </Button>
    </form>
  );
}
