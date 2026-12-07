'use client';

import { getSession } from '@/lib/auth-client';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ApiErrorBody {
  message?: string;
  code?: string;
  error?: string;
}

export class ApiError extends Error {
  public status: number;
  public code: string | null;
  public body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message || body.error || `Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code || null;
    this.body = body;
  }
}

export interface ApiResponse<T = unknown> {
  ok: boolean;
  status: number;
  data: T;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getBaseUrl(): string {
  // NEXT_PUBLIC_API_BASE_URL is injected at build time by Vercel.
  // When absent we fall back to empty string (same-origin relative URL).
  if (typeof process.env.NEXT_PUBLIC_API_BASE_URL === 'string'
      && process.env.NEXT_PUBLIC_API_BASE_URL.length > 0) {
    return process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, '');
  }
  return '';
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};

  // Attempt to read the JWT session token.  In a pure client-component
  // context getSession returns the decrypted next-auth session cookie
  // which contains the JWT.  We inject it as a Bearer token so that API
  // routes that verify via getServerSession can authenticate even when
  // the cookie is not automatically forwarded (e.g. cross-origin).
  try {
    const session = await getSession();
    // TODO: next-auth does not expose the raw JWT string through its
    // public API.  On same-origin requests the httpOnly cookie is
    // automatically sent.  We keep the header slot for forward
    // compatibility – when a token is available it will be injected.
    if (session?.user) {
      // The raw JWT is not accessible from client code by design;
      // next-auth relies on httpOnly cookies for API auth.
      // The header below serves as a future extension point if we
      // switch to a token-based flow.
    }
  } catch {
    // Session fetch failed – requests still work via cookies.
  }

  return headers;
}

async function request<T = unknown>(
  method: string,
  path: string,
  options?: {
    body?: unknown;
    params?: Record<string, string | number | boolean | undefined | null>;
    headers?: Record<string, string>;
    /** Skip auth header injection (e.g. for public endpoints) */
    noAuth?: boolean;
    /** Custom fetch timeout in ms (default 30 s) */
    timeout?: number;
  },
): Promise<ApiResponse<T>> {
  const base = getBaseUrl();
  let url = `${base}${path}`;

  // Query string
  if (options?.params) {
    const qs = Object.entries(options.params)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    ...(options?.headers || {}),
  };

  // JSON body → auto-set Content-Type
  if (options?.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  // Auth header
  if (!options?.noAuth) {
    const authHeaders = await getAuthHeaders();
    Object.assign(headers, authHeaders);
  }

  // Timeout via AbortController
  const controller = new AbortController();
  const timeoutMs = options?.timeout ?? 30_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers,
      body:
        options?.body instanceof FormData
          ? options.body
          : options?.body !== undefined
            ? JSON.stringify(options.body)
            : undefined,
      signal: controller.signal,
    });

    let data: T;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = (await res.json()) as T;
    } else {
      data = (await res.text()) as unknown as T;
    }

    if (!res.ok) {
      throw new ApiError(res.status, (data as ApiErrorBody) || {});
    }

    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(408, { message: '요청 시간이 초과되었습니다.' });
    }
    throw new ApiError(0, {
      message: err instanceof Error ? err.message : '네트워크 오류가 발생했습니다.',
    });
  } finally {
    clearTimeout(timer);
  }
}

// ─── Public API ──────────────────────────────────────────────────────────────

export const apiClient = {
  get<T = unknown>(
    path: string,
    options?: Omit<Parameters<typeof request>[2], 'body'>,
  ) {
    return request<T>('GET', path, options);
  },

  post<T = unknown>(
    path: string,
    body?: unknown,
    options?: Omit<Parameters<typeof request>[2], 'body'>,
  ) {
    return request<T>('POST', path, { ...options, body });
  },

  put<T = unknown>(
    path: string,
    body?: unknown,
    options?: Omit<Parameters<typeof request>[2], 'body'>,
  ) {
    return request<T>('PUT', path, { ...options, body });
  },

  patch<T = unknown>(
    path: string,
    body?: unknown,
    options?: Omit<Parameters<typeof request>[2], 'body'>,
  ) {
    return request<T>('PATCH', path, { ...options, body });
  },

  del<T = unknown>(
    path: string,
    options?: Omit<Parameters<typeof request>[2], 'body'>,
  ) {
    return request<T>('DELETE', path, options);
  },
};
