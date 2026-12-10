import { ENV } from '@/config/env';
import { ApiErrorPayload, AuthTokens, User } from '@/types/api';
import { secureTokenStorage } from './secureStorage';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown> | { field: string; message: string }[];

  constructor(
    message: string,
    status = 0,
    code = 'UNKNOWN_ERROR',
    details?: Record<string, unknown> | { field: string; message: string }[]
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type SessionRevokedListener = () => void;
const sessionRevokedListeners = new Set<SessionRevokedListener>();

export function onSessionRevoked(listener: SessionRevokedListener): () => void {
  sessionRevokedListeners.add(listener);
  return () => {
    sessionRevokedListeners.delete(listener);
  };
}

function notifySessionRevoked() {
  sessionRevokedListeners.forEach((listener) => listener());
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = await secureTokenStorage.getRefreshToken();
      if (!refreshToken) {
        return null;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15_000);

      let res: Response;
      try {
        res = await fetch(`${ENV.API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!res.ok) {
        await secureTokenStorage.clearTokens();
        notifySessionRevoked();
        return null;
      }

      const json = (await res.json()) as {
        success: boolean;
        data?: { user: User; tokens: AuthTokens };
      };

      if (!json.success || !json.data?.tokens) {
        await secureTokenStorage.clearTokens();
        notifySessionRevoked();
        return null;
      }

      await secureTokenStorage.saveTokens(
        json.data.tokens.accessToken,
        json.data.tokens.refreshToken
      );
      return json.data.tokens.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

function assertApiConfigured() {
  if (!ENV.API_BASE_URL) {
    throw new ApiClientError(
      'API URL is not configured for this build.',
      0,
      'API_NOT_CONFIGURED'
    );
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  hasRetried = false
): Promise<T> {
  assertApiConfigured();

  const {
    method = 'GET',
    body,
    auth = true,
    timeoutMs = 15_000,
    signal: externalSignal,
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const accessToken = await secureTokenStorage.getAccessToken();
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort);

  let response: Response;
  try {
    response = await fetch(`${ENV.API_BASE_URL}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      throw new ApiClientError('Request cancelled', 0, 'CANCELLED');
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError(
        'Request timed out. Please check your connection and try again.',
        0,
        'TIMEOUT'
      );
    }
    throw new ApiClientError(
      'Unable to connect. Please check your internet connection.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }

  if (response.status === 401 && auth && !hasRetried) {
    const nextToken = await refreshAccessTokenSingleFlight();
    if (nextToken) {
      return apiRequest<T>(path, options, true);
    }
  }

  let parsed: { success?: boolean; data?: T; error?: ApiErrorPayload; pagination?: unknown };
  try {
    parsed = await response.json();
  } catch {
    throw new ApiClientError(
      'Received an unexpected response from the server.',
      response.status,
      'INVALID_RESPONSE'
    );
  }

  if (!response.ok || parsed.success === false) {
    const errorPayload = parsed.error;
    throw new ApiClientError(
      errorPayload?.message || 'Something went wrong. Please try again.',
      response.status,
      errorPayload?.code || 'REQUEST_FAILED',
      errorPayload?.details
    );
  }

  return parsed as T;
}

export async function apiUploadMultipart<T>(
  path: string,
  {
    method = 'POST',
    formData,
    onProgress,
    signal,
    timeoutMs = 60_000,
  }: {
    method?: 'POST' | 'PATCH';
    formData: FormData;
    onProgress?: (fraction: number) => void;
    signal?: AbortSignal;
    timeoutMs?: number;
  },
  hasRetried = false
): Promise<T> {
  assertApiConfigured();
  const accessToken = await secureTokenStorage.getAccessToken();

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${ENV.API_BASE_URL}${path}`);
    xhr.timeout = timeoutMs;
    xhr.setRequestHeader('Accept', 'application/json');
    if (accessToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    }

    const abortHandler = () => {
      xhr.abort();
      reject(new ApiClientError('Upload cancelled', 0, 'CANCELLED'));
    };

    if (signal) {
      if (signal.aborted) {
        abortHandler();
        return;
      }
      signal.addEventListener('abort', abortHandler);
    }

    const cleanup = () => {
      signal?.removeEventListener('abort', abortHandler);
    };

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(1, Math.max(0, event.loaded / event.total)));
      }
    };

    xhr.onload = async () => {
      cleanup();
      if (xhr.status === 401 && !hasRetried) {
        const nextToken = await refreshAccessTokenSingleFlight();
        if (nextToken) {
          try {
            const retried = await apiUploadMultipart<T>(
              path,
              { method, formData, onProgress, signal, timeoutMs },
              true
            );
            resolve(retried);
          } catch (retryErr) {
            reject(retryErr);
          }
          return;
        }
      }

      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && parsed.success !== false) {
          resolve(parsed as T);
          return;
        }
        reject(
          new ApiClientError(
            parsed?.error?.message || 'Upload failed. Please try again.',
            xhr.status,
            parsed?.error?.code || 'UPLOAD_FAILED',
            parsed?.error?.details
          )
        );
      } catch {
        reject(
          new ApiClientError(
            'Received an unexpected response during upload.',
            xhr.status,
            'INVALID_RESPONSE'
          )
        );
      }
    };

    xhr.onerror = () => {
      cleanup();
      reject(
        new ApiClientError(
          'Unable to upload photo. Please check your internet connection.',
          0,
          'NETWORK_ERROR'
        )
      );
    };

    xhr.ontimeout = () => {
      cleanup();
      reject(
        new ApiClientError(
          'Upload timed out. Please try again on a stronger connection.',
          0,
          'TIMEOUT'
        )
      );
    };

    xhr.send(formData);
  });
}
