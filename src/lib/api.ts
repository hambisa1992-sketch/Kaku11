const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
const productionApiBase = 'https://kaku-api.onrender.com';
const currentHostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isCloudflareBranchPreview =
  currentHostname.endsWith('.kaku-ethiopia.pages.dev') &&
  currentHostname !== 'kaku-ethiopia.pages.dev';

// Never let a Cloudflare branch/commit preview silently read or write the production
// Render API. A preview may use an explicitly configured non-production staging API.
const isProductionApiConfigured = configuredApiBase === productionApiBase;
const apiBase = isCloudflareBranchPreview
  ? (configuredApiBase && !isProductionApiConfigured ? configuredApiBase : '')
  : (configuredApiBase || (import.meta.env.PROD ? productionApiBase : ''));

const previewApiUnavailable =
  isCloudflareBranchPreview && !apiBase
    ? 'This KAKU branch preview is isolated from the production API. Configure a staging VITE_API_BASE_URL to test live records.'
    : null;

/**
 * Sends API requests to the configured backend.
 * Development remains same-origin; production falls back to the canonical KAKU API.
 */
export function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof input === 'string' && input.startsWith('/api/')) {
    if (previewApiUnavailable) return Promise.reject(new Error(previewApiUnavailable));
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
