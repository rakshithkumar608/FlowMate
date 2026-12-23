'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { WorkspaceSummaryDto } from '@flowmate/contracts';
import { FlowMateLogo } from './flowmate-logo';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { Button } from '../ui/button';
import { ArrowRight, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { apiFetch } from '@/lib/api-client';

const NAV_LINKS = [
  { href: '/features', label: 'Features' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/status', label: 'Status' },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isLoading, logout } = useAuth();

  const { data: workspaces } = useQuery({
    queryKey: ['workspaces'],
    queryFn: async () => {
      const res = await apiFetch<{ data: WorkspaceSummaryDto[] }>('/workspaces');
      return res.data;
    },
    enabled: Boolean(user),
  });

  const workspaceHref = workspaces?.[0]?.slug
    ? `/w/${workspaces[0].slug}/dashboard`
    : '/onboarding/workspace';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-fm-border bg-fm-surface/95 backdrop-blur">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <FlowMateLogo href="/" />

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-btn px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-fm-mint text-[#065F46]'
                    : 'text-fm-secondary hover:bg-fm-bg hover:text-fm-text',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isLoading ? (
            <div className="h-9 w-36" aria-hidden="true" />
          ) : user ? (
            <>
              <Button asChild>
                <Link href={workspaceHref}>
                  Open Workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <span className="inline-flex items-center gap-2 rounded-btn border border-fm-border bg-fm-bg px-3 py-1.5 text-sm font-medium text-fm-text">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-fm-emerald text-xs font-semibold text-white">
                  {user.name.trim().charAt(0).toUpperCase() || 'U'}
                </span>
                {user.name}
              </span>
              <Button variant="secondary" onClick={handleLogout}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button variant={'secondary'} asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link href={'/register'}>
                  Get Started Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-btn p-2 text-fm-secondary hover:bg-fm-bg md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-fm-border bg-fm-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'rounded-btn px-3 py-2 text-sm font-medium',
                  pathname === item.href
                    ? 'bg-fm-mint text-[#065F46]'
                    : 'text-fm-secondary hover:bg-fm-bg',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            {isLoading ? null : user ? (
              <>
                <Button asChild>
                  <Link href={workspaceHref} onClick={() => setMobileOpen(false)}>
                    Open Workspace
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <div className="flex items-center gap-2 rounded-btn border border-fm-border bg-fm-bg px-3 py-2 text-sm font-medium text-fm-text">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-fm-emerald text-xs font-semibold text-white">
                    {user.name.trim().charAt(0).toUpperCase() || 'U'}
                  </span>
                  {user.name}
                </div>
                <Button variant="secondary" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" asChild>
                  <Link href="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">
                    Get Started Free
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
