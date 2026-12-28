const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

let accessToken: string | null = null;
let refreshPromise: Promise<AuthSession | null> | null = null;

export interface ApiUser {
  id: number;
  email: string;
  created_at: string;
  is_admin: boolean;
}

export interface AuthSession {
  access_token: string;
  token_type: string;
  user: ApiUser;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'detail' in data) {
    const detail = (data as { detail: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.map((item) => String((item as { msg?: string }).msg ?? item)).join(', ');
  }
  return fallback;
}

async function readResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(getErrorMessage(data, `Request failed (${response.status})`));
  return data as T;
}

export async function refreshSession(): Promise<AuthSession | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) {
        setAccessToken(null);
        return null;
      }
      const session = await readResponse<AuthSession>(response);
      setAccessToken(session.access_token);
      return session;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const isAuthRequest = path.startsWith('/api/auth/');
  if (response.status === 401 && retry && !isAuthRequest) {
    const session = await refreshSession();
    if (session) return apiRequest<T>(path, options, false);
  }

  return readResponse<T>(response);
}

export function apiAssetImage(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}
