// API client for the JAWARA backend (docs/API_CONTRACT.md).
// AD-7: cookie-based Sanctum SPA auth — credentials are always included.

// Exported for the few places that need raw fetch (multipart uploads);
// NEXT_PUBLIC_* is compile-time inlined, so this is the single source.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// H13/C1: the stateful API enforces CSRF on cookie-session mutations. Fetch
// the CSRF cookie once per session, then echo it via X-XSRF-TOKEN on writes.
function readXsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie
    .split("; ")
    .find((row) => row.startsWith("XSRF-TOKEN="))
    ?.split("=")[1];
  return raw ? decodeURIComponent(raw) : null;
}

async function ensureCsrfCookie(force = false): Promise<void> {
  if (!force && (typeof document === "undefined" || readXsrfCookie())) return;
  await fetch(`${API_URL}/sanctum/csrf-cookie`, { credentials: "include" });
}

/**
 * Untuk raw fetch multipart (upload): pastikan cookie CSRF ada lalu berikan
 * header X-XSRF-TOKEN — tanpa ini POST stateful ditolak 419.
 */
export async function xsrfHeaders(): Promise<Record<string, string>> {
  await ensureCsrfCookie().catch(() => undefined);
  const token = readXsrfCookie();
  return token ? { "X-XSRF-TOKEN": token } : {};
}

async function request<T>(
  path: string,
  options: RequestInit & { orgId?: string } = {},
  csrfRetry = false
): Promise<T> {
  const { orgId, headers, method = "GET", ...rest } = options;

  const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(
    method.toUpperCase()
  );

  if (isWrite) {
    await ensureCsrfCookie().catch(() => undefined);
  }

  const res = await fetch(`${API_URL}/api/v1${path}`, {
    credentials: "include",
    ...rest,
    method,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(orgId ? { "X-Organization-Id": orgId } : {}),
      ...(isWrite && readXsrfCookie()
        ? { "X-XSRF-TOKEN": readXsrfCookie()! }
        : {}),
      ...headers,
    },
  });

  // CSRF race: respons GET bersamaan (mis. /auth/me dari header) dapat
  // menimpa cookie XSRF setelah kita membacanya → 419. Segarkan token dan
  // ulangi SEKALI (pola umum SPA Laravel).
  if (res.status === 419 && isWrite && !csrfRetry) {
    await ensureCsrfCookie(true).catch(() => undefined);
    return request<T>(path, options, true);
  }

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
  delete: <T>(path: string, orgId?: string, body?: unknown) =>
    request<T>(path, {
      method: "DELETE",
      orgId,
      // GDPR: DELETE dengan body (mis. konfirmasi password).
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),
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
