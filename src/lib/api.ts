const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';

/**
 * Sends API requests to the configured backend.
 * Leave VITE_API_BASE_URL empty for same-origin deployments.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof input === 'string' && input.startsWith('/api/')) {
    const target = configuredApiBase ? `${configuredApiBase}${input}` : input;
    return fetch(target, init);
  }
  return fetch(input, init);
}
