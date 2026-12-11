import { apiErrorEnvelopeSchema } from "@flowmate/contracts";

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

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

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
