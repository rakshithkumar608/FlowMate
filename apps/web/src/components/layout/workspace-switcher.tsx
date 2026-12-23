'use client';

import { cn } from "@/lib/cn";
import { WorkspaceSummaryDto } from "@flowmate/contracts";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function WorkspaceSwitcher({
  currentSlug,
  workspaces,
  collapsed,
}: {
  currentSlug: string;
  workspaces: WorkspaceSummaryDto[];
  collapsed?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = workspaces.find((w) => w.slug === currentSlug);

  if (collapsed) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-btn border border-fm-border bg-fm-bg px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-fm-surface">
        <div className="min-w-0">
          <p className="truncate font-semibold text-fm-text">
            {current?.name ?? currentSlug}
          </p>
          <p className="truncate text-xs capitalize text-fm-secondary">
            {current?.planName ?? 'Free'} · {current?.role ?? 'member'}
          </p>
        </div>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-fm-secondary" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-card border border-fm-border bg-fm-surface p-1.5 shadow-lg">
          {workspaces.map((ws) => (
            <button
              key={ws.id}
              type="button"
              onClick={() => {
                setOpen(false);
                router.push(`/w/${ws.slug}/dashboard`);
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-btn px-2.5 py-2 text-left text-sm',
                ws.slug === currentSlug
                  ? 'bg-fm-mint font-medium text-[#065F46]'
                  : 'text-fm-text hover:bg-fm-bg',
              )}
            >
              <span className="truncate">{ws.name}</span>
              {ws.slug === currentSlug && <Check className="h-4 w-4 shrink-0 text-fm-emerald" />}
            </button>
          ))}
          <div className="my-1 border-t border-fm-border" />
          <Link
            href="/onboarding/workspace"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-btn px-2.5 py-2 text-sm font-medium text-fm-emerald hover:bg-fm-mint/50"
          >
            <Plus className="h-4 w-4" />
            Create workspace
          </Link>
        </div>
      )}
    </div>
  )
}