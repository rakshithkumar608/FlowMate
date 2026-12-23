'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import type { NotificationDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';

export function NotificationsPopover({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ['workspace', workspaceId, 'notifications'],
    queryFn: async () => {
      const res = await apiFetch<{ data: { items: NotificationDto[]; unreadCount: number } }>(
        `/workspaces/${workspaceId}/notifications`,
      );
      return res.data;
    },
    refetchInterval: 30_000,
  });

  const markAll = useMutation({
    mutationFn: () =>
      apiFetch(`/workspaces/${workspaceId}/notifications/read-all`, { method: 'POST' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId, 'notifications'] }),
  });

  const markOne = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/workspaces/${workspaceId}/notifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ read: true }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['workspace', workspaceId, 'notifications'] }),
  });

  const unread = data?.unreadCount ?? 0;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-btn text-fm-secondary hover:bg-fm-bg hover:text-fm-text"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-fm-emerald px-1 text-[10px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-fm-border bg-fm-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-fm-border px-4 py-3">
            <h3 className="text-sm font-semibold text-fm-text">Notifications</h3>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAll.mutate()}
                className="inline-flex items-center gap-1 text-xs font-medium text-fm-emerald hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {(data?.items ?? []).length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-fm-secondary">
                You&apos;re all caught up.
              </p>
            ) : (
              data!.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.readAt) markOne.mutate(item.id);
                    setOpen(false);
                    router.push(item.targetUrl);
                  }}
                  className={`w-full rounded-btn px-3 py-2.5 text-left transition-colors hover:bg-fm-bg ${!item.readAt ? 'bg-fm-mint/30' : ''
                    }`}
                >
                  <p className="text-sm font-medium text-fm-text">{item.title}</p>
                  <p className="mt-0.5 text-xs text-fm-secondary">{item.body}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
