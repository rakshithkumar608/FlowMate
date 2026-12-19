'use client';

import { useQuery } from '@tanstack/react-query';
import type { AuthCapabilitiesDto } from '@flowmate/contracts';
import { apiFetch } from '@/lib/api-client';
import { IntegrationIcon } from '@/components/brand/integration-icons';
import { Button } from '@/components/ui/button';

export function OAuthButtons() {
  const { data } = useQuery({
    queryKey: ['auth', 'capabilities'],
    queryFn: () => apiFetch<{ data: AuthCapabilitiesDto }>('/auth/capabilities'),
    staleTime: 60_000,
  });

  const googleEnabled = data?.data.googleOAuthEnabled ?? false;
  const githubEnabled = data?.data.githubOAuthEnabled ?? false;

  return (
    <div className="grid grid-cols-2 gap-3">
      {googleEnabled ? (
        <Button variant="secondary" className="w-full" asChild>
          <a href="/api/v1/auth/oauth/google/start">
            <GoogleMark />
            Google
          </a>
        </Button>
      ) : (
        <Button
          type="button"
          variant="secondary"
          disabled
          title="Google OAuth is not configured yet"
          className="w-full"
        >
          <GoogleMark />
          Google
        </Button>
      )}

      {githubEnabled ? (
        <Button variant="secondary" className="w-full" asChild>
          <a href="/api/v1/auth/oauth/github/start">
            <IntegrationIcon integrationKey="github" className="h-4 w-4" />
            GitHub
          </a>
        </Button>
      ) : (
        <Button
          type="button"
          variant="secondary"
          disabled
          title="GitHub OAuth is not configured yet"
          className="w-full"
        >
          <IntegrationIcon integrationKey="github" className="h-4 w-4" />
          GitHub
        </Button>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.2A7.2 7.2 0 0 1 4.8 12c0-.8.1-1.5.4-2.2V6.7H1.2a12 12 0 0 0 0 10.6l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.9 11.9 0 0 0 1.2 6.7l4 3.1c.9-2.9 3.6-5 6.8-5z"
      />
    </svg>
  );
}
