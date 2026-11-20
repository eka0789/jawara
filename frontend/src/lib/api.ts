// API client for the JAWARA backend (docs/API_CONTRACT.md).
// AD-7: cookie-based Sanctum SPA auth — credentials are always included.

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { orgId?: string } = {}
): Promise<T> {
  const { orgId, headers, ...rest } = options;

  const res = await fetch(`${API_URL}/api/v1${path}`, {
    credentials: "include",
    ...rest,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(orgId ? { "X-Organization-Id": orgId } : {}),
      ...headers,
    },
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload?.message ?? `Terjadi kesalahan (${res.status}).`,
      payload?.errors
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, orgId?: string) =>
    request<T>(path, { method: "GET", orgId }),
  post: <T>(path: string, body?: unknown, orgId?: string) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), orgId }),
  put: <T>(path: string, body?: unknown, orgId?: string) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body), orgId }),
  patch: <T>(path: string, body?: unknown, orgId?: string) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body), orgId }),
  delete: <T>(path: string, orgId?: string) =>
    request<T>(path, { method: "DELETE", orgId }),
};

/** Fetch wrapper for public server-side calls without cookie handling. */
export async function fetchPublic<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new ApiError(res.status, `Gagal memuat data (${res.status}).`);
  }

  return res.json() as Promise<T>;
}
