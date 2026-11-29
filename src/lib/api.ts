const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
const productionApiBase = 'https://kaku-api.onrender.com';

// Production has a known, separately hosted API. Keep a safe default so a missing
// Pages build variable cannot silently send /api requests to the static-site host.
const apiBase = configuredApiBase || (import.meta.env.PROD ? productionApiBase : '');

/**
 * Sends API requests to the configured backend.
 * Development remains same-origin; production falls back to the canonical KAKU API.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof input === 'string' && input.startsWith('/api/')) {
    const target = apiBase ? `${apiBase}${input}` : input;
    return fetch(target, init).then((response) => {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error(
          'KAKU API returned an HTML page instead of JSON. Check the API deployment and VITE_API_BASE_URL configuration.'
        );
      }
      return response;
    });
  }
  return fetch(input, init);
}
