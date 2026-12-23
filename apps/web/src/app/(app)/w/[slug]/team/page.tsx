'use client';

import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import type { InvitationDto, MembershipDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { InviteForm } from '@/features/onboarding/invite-form';

export default function WorkspaceTeamPage() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  const membersQuery = useQuery({
    queryKey: ['workspace', slug, 'members'],
    queryFn: async () => {
      const res = await apiFetch<{ data: MembershipDto[] }>(`/workspaces/${slug}/members`);
      return res.data;
    },
  });

  const invitesQuery = useQuery({
    queryKey: ['workspace', slug, 'invitations'],
    queryFn: async () => {
      const res = await apiFetch<{ data: InvitationDto[] }>(`/workspaces/${slug}/invitations`);
      return res.data;
    },
  });

  const revokeInvite = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/workspaces/${slug}/invitations/${id}`, { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['workspace', slug, 'invitations'] }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-fm-text">Team</h1>
        <p className="text-sm text-fm-secondary">Manage workspace members and pending invitations.</p>
      </div>

      <section className="rounded-card border border-fm-border bg-fm-surface p-5">
        <h2 className="text-base font-semibold text-fm-text">Invite a teammate</h2>
        <div className="mt-3">
          <InviteForm
            workspaceIdOrSlug={slug}
            onInvited={() =>
              queryClient.invalidateQueries({ queryKey: ['workspace', slug, 'invitations'] })
            }
          />
        </div>
      </section>

      <section className="rounded-card border border-fm-border bg-fm-surface p-5">
        <h2 className="text-base font-semibold text-fm-text">Active Members</h2>
        <ul className="mt-3 divide-y divide-fm-border">
          {(membersQuery.data ?? []).map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-fm-text">{m.name}</p>
                <p className="text-xs text-fm-secondary">{m.email}</p>
              </div>
              <span className="rounded-full bg-fm-mint px-2.5 py-1 text-xs font-semibold capitalize text-[#065F46]">
                {m.role}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-fm-border bg-fm-surface p-5">
        <h2 className="text-base font-semibold text-fm-text">Pending Invitations</h2>
        {(invitesQuery.data ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-fm-secondary">No pending invitations.</p>
        ) : (
          <ul className="mt-3 divide-y divide-fm-border">
            {invitesQuery.data!.map((inv) => (
              <li key={inv.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-fm-text">{inv.email}</p>
                  <p className="text-xs capitalize text-fm-secondary">Role: {inv.role}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => revokeInvite.mutate(inv.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

