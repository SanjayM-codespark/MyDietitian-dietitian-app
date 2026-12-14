import AsyncStorage from '@react-native-async-storage/async-storage';

/*
 * Thin fetch wrapper for the dietitian API (/api/dietitian/*).
 * - Bearer token is kept in memory and persisted in AsyncStorage.
 * - Errors come back as ApiError with the server's `message` and 422 `errors`.
 * - A 401 on an authenticated call fires onUnauthorized (signs the user out).
 */

export const BASE_URL = 'https://spiderekart.com/my_dietetion/api/dietitian';

const TOKEN_KEY = 'dietitian.auth.token';
const TIMEOUT_MS = 20000;

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  /** machine-readable reason some endpoints send, e.g. 'waiting' or 'no_host_available' */
  code?: string;
  constructor(message: string, status: number, errors: Record<string, string[]> = {}, code?: string) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
  /** first message for a field, e.g. err.field('otp') */
  field(name: string) {
    return this.errors[name]?.[0];
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;

/** Human-readable message for any thrown value. */
export function errorMessage(e: unknown, fallback = 'Something went wrong. Please try again.') {
  return e instanceof Error && e.message ? e.message : fallback;
}

export async function loadToken() {
  try {
    token = await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

export async function setToken(next: string | null) {
  token = next;
  try {
    if (next) {
      await AsyncStorage.setItem(TOKEN_KEY, next);
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // the in-memory token still works for this session
  }
}

export const getToken = () => token;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type Query = Record<string, string | number | boolean | undefined | null | (string | number)[]>;

function buildQuery(query?: Query) {
  if (!query) {
    return '';
  }
  const parts: string[] = [];
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') {
      return;
    }
    const values = Array.isArray(value) ? value : [value];
    values.forEach(v => parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`));
  });
  return parts.length ? `?${parts.join('&')}` : '';
}

type Options = {
  query?: Query;
  body?: unknown;
  form?: FormData;
};

export async function request<T>(method: string, path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  // only a request that carried a token can mean "this login has expired"
  const sentToken = token;
  if (sentToken) {
    headers.Authorization = `Bearer ${sentToken}`;
  }
  let body: FormData | string | undefined;
  if (opts.form) {
    body = opts.form;
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}${buildQuery(opts.query)}`, {
      method,
      headers,
      body,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your internet connection and try again.', 0);
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    if (res.status === 401 && sentToken && sentToken === token) {
      onUnauthorized?.();
    }
    const message =
      json?.message ||
      (res.status === 429 ? 'Too many attempts. Please wait a moment and try again.' : `Request failed (${res.status}).`);
    throw new ApiError(message, res.status, json?.errors ?? {}, typeof json?.code === 'string' ? json.code : undefined);
  }
  return json as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  delete: <T>(path: string) => request<T>('DELETE', path),
  upload: <T>(path: string, form: FormData) => request<T>('POST', path, { form }),
};
