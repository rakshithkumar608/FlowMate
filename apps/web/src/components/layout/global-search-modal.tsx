'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import type { SearchResultsDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';

export function GlobalSearchModal({
  workspaceId,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const { data } = useQuery({
    queryKey: ['workspace', workspaceId, 'search', query],
    queryFn: async () => {
      const res = await apiFetch<{ data: SearchResultsDto }>(
        `/workspaces/${workspaceId}/search?q=${encodeURIComponent(query)}`,
      );
      return res.data;
    },
    enabled: open && query.trim().length > 0,
  });

  if (!open) return null;

  const hasResults =
    (data?.workflows.length ?? 0) > 0 ||
    (data?.executions.length ?? 0) > 0 ||
    (data?.templates.length ?? 0) > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/30 px-4 pt-24 backdrop-blur-sm"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-fm-border bg-fm-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Global workspace search" shouldFilter={false}>
          <div className="flex items-center border-b border-fm-border px-4">
            <Search className="h-4 w-4 text-fm-secondary" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search workflows, executions, templates..."
              className="h-12 w-full bg-transparent px-3 text-sm text-fm-text outline-none placeholder:text-fm-secondary"
            />
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            {!query.trim() && (
              <p className="px-3 py-6 text-center text-sm text-fm-secondary">
                Type to search inside this workspace.
              </p>
            )}
            {query.trim() && !hasResults && (
              <Command.Empty className="px-3 py-6 text-center text-sm text-fm-secondary">
                No matching items found.
              </Command.Empty>
            )}
            {(data?.workflows ?? []).length > 0 && (
              <Command.Group heading="Workflows" className="text-xs font-semibold text-fm-secondary">
                {data!.workflows.map((item) => (
                  <Command.Item
                    key={item.id}
                    onSelect={() => {
                      onOpenChange(false);
                      router.push(item.href);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-btn px-3 py-2 text-sm text-fm-text data-[selected=true]:bg-fm-mint"
                  >
                    <span>{item.title}</span>
                    <span className="text-xs text-fm-secondary">{item.subtitle}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            {(data?.executions ?? []).length > 0 && (
              <Command.Group heading="Executions" className="text-xs font-semibold text-fm-secondary">
                {data!.executions.map((item) => (
                  <Command.Item
                    key={item.id}
                    onSelect={() => {
                      onOpenChange(false);
                      router.push(item.href);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-btn px-3 py-2 text-sm text-fm-text data-[selected=true]:bg-fm-mint"
                  >
                    <span>{item.title}</span>
                    <span className="text-xs text-fm-secondary">{item.subtitle}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            {(data?.templates ?? []).length > 0 && (
              <Command.Group heading="Templates" className="text-xs font-semibold text-fm-secondary">
                {data!.templates.map((item) => (
                  <Command.Item
                    key={item.id}
                    onSelect={() => {
                      onOpenChange(false);
                      router.push(item.href);
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-btn px-3 py-2 text-sm text-fm-text data-[selected=true]:bg-fm-mint"
                  >
                    <span>{item.title}</span>
                    <span className="text-xs text-fm-secondary">{item.subtitle}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
