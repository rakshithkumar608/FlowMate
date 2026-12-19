import { getCsrfTokenFromCookie } from "@/features/auth/csrf";
import { apiErrorEnvelopeSchema } from "@flowmate/contracts";

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);


export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function performFetch(path: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type') && init?.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (MUTATING_METHODS.has(method)) {
    const csrf = getCsrfTokenFromCookie();
    if (csrf && !headers.has('X-CSRF-Token')) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  return fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });
}

let refreshPromise: Promise<boolean> | null = null;

async function attemptSilentRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = performFetch('/auth/refresh', { method: 'POST' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
}


export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res = await performFetch(path, init);

  const isAuthBypass = path === '/auth/login' || path == '/auth/refresh' || path === '/auth/register';
  if(res.status === 401 && !isAuthBypass) {
    const refreshed = await attemptSilentRefresh();
    if (refreshed) {
      res = await performFetch(path, init);
    }
  };

  if (res.status === 204) {
    return undefined as T;
  }

  const body = await res.json().catch(() => null);
  if(!res.ok) {
    const parsedErr = apiErrorEnvelopeSchema.safeParse(body);
    if (parsedErr.success) {
      throw new ApiClientError(
        res.status,
        parsedErr.data.error.code,
        parsedErr.data.error.message,
        parsedErr.data.error.requestId,
      );
    }
    throw new ApiClientError(res.status, 'HTTP_ERROR', `request failed with status ${res.status}`);
  }

  return body as T;
}
