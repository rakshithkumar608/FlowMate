import type { WorkspaceSummaryDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';

export async function resolvePostAuthRoute(): Promise<string> {
  try {
    const res = await apiFetch<{ data: WorkspaceSummaryDto[] }>('/workspaces');
    const first = res.data[0];
    if (first?.slug) {
      return `/w/${first.slug}/dashboard`;
    }
    return '/onboarding/workspace';
  } catch {
    return '/';
  }
}
