
const TOKEN_KEY = 'smart_budget_token';

export const DATA_CHANGED_EVENT = 'smart-budget:data-changed';

const API_BASE_URL = 'https://smart-budget-api-2am8.onrender.com';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function notifyDataChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(DATA_CHANGED_EVENT)
    );
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const isFormData = options.body instanceof FormData;
  const method = (options.method || 'GET').toUpperCase();

  const headers = new Headers(options.headers);

  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    ...options,
    headers,
  });

  if (res.headers.get('content-type')?.includes('text/csv')) {
    if (!res.ok) {
      throw new Error('Failed to export CSV');
    }

    return (await res.text()) as unknown as T;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.error ||
      data.message ||
      `Request failed (${res.status})`
    );
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    notifyDataChanged();
  }

  return data as T;
}

function prepareBody(body?: unknown): BodyInit | undefined {
  if (body instanceof FormData) {
    return body;
  }

  return body !== undefined
    ? JSON.stringify(body)
    : undefined;
}

export const api = {
  get: <T>(path: string) =>
    request<T>(path),

  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      body: prepareBody(body),
    }),

  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PUT',
      body: prepareBody(body),
    }),

  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'PATCH',
      body: prepareBody(body),
    }),

  delete: <T>(path: string) =>
    request<T>(path, {
      method: 'DELETE',
    }),
};
