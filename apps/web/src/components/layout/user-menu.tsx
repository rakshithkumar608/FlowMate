import { useAuth } from "@/features/auth/auth-context";
import { LogOut, Repeat, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function UserMenu({workspaceSlug}: {workspaceSlug: string}) {
  const router = useRouter();
  const {user, logout} = useAuth();
  const [open, setOpen] = useState(false);

  const initials = (user?.name ?? 'U').trim().charAt(0).toUpperCase();

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-btn border border-fm-border bg-fm-surface px-2.5 py-1.5 text-sm font-medium text-fm-text hover:bg-fm-bg"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-fm-emerald text-xs font-semibold text-white">
          {initials}
        </span>
        <span className="hidden max-w-[120px] truncate sm:inline">{user?.name ?? 'Account'}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-card border border-fm-border bg-fm-surface p-1.5 shadow-xl">
          <div className="border-b border-fm-border px-2.5 py-2">
            <p className="truncate text-sm font-semibold text-fm-text">{user?.name}</p>
            <p className="truncate text-xs text-fm-secondary">{user?.email}</p>
          </div>
          <Link
            href={`/w/${workspaceSlug}/settings`}
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-btn px-2.5 py-2 text-sm text-fm-text hover:bg-fm-bg"
          >
            <Settings className="h-4 w-4 text-fm-secondary" />
            Workspace Settings
          </Link>
          <Link
            href="/onboarding/workspace"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-btn px-2.5 py-2 text-sm text-fm-text hover:bg-fm-bg"
          >
            <Repeat className="h-4 w-4 text-fm-secondary" />
            Create / Switch Workspace
          </Link>
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await logout();
              router.replace('/login');
            }}
            className="flex w-full items-center gap-2 rounded-btn px-2.5 py-2 text-sm text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  )
}