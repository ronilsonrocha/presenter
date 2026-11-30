/**
 * Cliente HTTP/WebSocket central que comunica o frontend React com a API Django.
 * Gerencia tokens (`X-Church-Token` e JWT `access`/`refresh`), renovação automática de token
 * e extração padronizada de mensagens de erro do DRF.
 */

const STORAGE_KEYS = {
  churchToken: 'church_presenter_church_token',
  churchEmail: 'church_presenter_church_email',
  accessToken: 'church_presenter_access_token',
  refreshToken: 'church_presenter_refresh_token',
} as const;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(status: number, message: string, payload: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

export function getChurchToken(): string | null {
  try {
    return (
      window.sessionStorage.getItem(STORAGE_KEYS.churchToken) ??
      window.localStorage.getItem(STORAGE_KEYS.churchToken)
    );
  } catch {
    return null;
  }
}

export function getSavedChurchEmail(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.churchEmail);
  } catch {
    return null;
  }
}

export function saveChurchSession(token: string, email: string, stayConnected: boolean): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.churchToken, token);
    if (stayConnected) {
      window.localStorage.setItem(STORAGE_KEYS.churchToken, token);
      window.localStorage.setItem(STORAGE_KEYS.churchEmail, email);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.churchToken);
      window.localStorage.removeItem(STORAGE_KEYS.churchEmail);
    }
  } catch {
    // Ignora indisponibilidade de storage no navegador
  }
}

export function clearChurchSession(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEYS.churchToken);
    window.localStorage.removeItem(STORAGE_KEYS.churchToken);
    window.localStorage.removeItem(STORAGE_KEYS.churchEmail);
  } catch {
    // Ignora indisponibilidade de storage
  }
  clearAuthTokens();
}

export function getAccessToken(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.accessToken);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEYS.refreshToken);
  } catch {
    return null;
  }
}

export function saveAuthTokens(access: string, refresh: string): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.accessToken, access);
    window.sessionStorage.setItem(STORAGE_KEYS.refreshToken, refresh);
  } catch {
    // Ignora indisponibilidade de storage
  }
}

export function clearAuthTokens(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEYS.accessToken);
    window.sessionStorage.removeItem(STORAGE_KEYS.refreshToken);
  } catch {
    // Ignora indisponibilidade de storage
  }
}

export function normalizeMediaUrl(url: string | null | undefined): string | null {
  if (!url) {
    return null;
  }
  if (API_BASE_URL === '' && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/media\//.test(url)) {
    return url.replace(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/, '');
  }
  return url;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim()) {
    return payload.trim();
  }
  if (Array.isArray(payload) && payload.length > 0) {
    return extractErrorMessage(payload[0], fallback);
  }
  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    if (typeof record.detail === 'string' && record.detail.trim()) {
      return record.detail;
    }
    if (Array.isArray(record.non_field_errors) && record.non_field_errors.length > 0) {
      return extractErrorMessage(record.non_field_errors[0], fallback);
    }
    for (const value of Object.values(record)) {
      const candidate = extractErrorMessage(value, '');
      if (candidate) {
        return candidate;
      }
    }
  }
  return fallback;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as unknown;
  }
  const text = await response.text();
  return text || null;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) {
    return null;
  }
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (!response.ok) {
        clearAuthTokens();
        return null;
      }
      const data = (await response.json()) as { access?: string };
      if (!data.access) {
        clearAuthTokens();
        return null;
      }
      saveAuthTokens(data.access, refresh);
      return data.access;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  withAuth?: boolean;
  withChurchToken?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    withAuth = true,
    withChurchToken = false,
  } = options;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const requestHeaders: Record<string, string> = { ...headers };

  if (!isFormData && body !== undefined && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (withChurchToken) {
    const churchToken = getChurchToken();
    if (churchToken) {
      requestHeaders['X-Church-Token'] = churchToken;
    }
  }

  if (withAuth) {
    const accessToken = getAccessToken();
    if (accessToken) {
      requestHeaders.Authorization = `Bearer ${accessToken}`;
    }
  }

  const executeFetch = () =>
    fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
    });

  let response = await executeFetch();

  if (response.status === 401 && withAuth) {
    const renewedAccess = await tryRefreshAccessToken();
    if (renewedAccess) {
      requestHeaders.Authorization = `Bearer ${renewedAccess}`;
      response = await executeFetch();
    }
  }

  const parsed = await parseResponseBody(response);
  if (!response.ok) {
    const message = extractErrorMessage(
      parsed,
      `Erro na comunicação com o servidor (HTTP ${response.status}).`,
    );
    throw new ApiError(response.status, message, parsed);
  }

  return parsed as T;
}

export function buildWsUrl(path: string): string {
  const explicitWs = (import.meta.env.VITE_WS_BASE_URL as string | undefined) ?? '';
  if (explicitWs) {
    return `${explicitWs}${path}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${path}`;
}
