const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') ?? '';
const productionApiBase = 'https://kaku-api.onrender.com';
const stagingPreviewApiBase = 'https://kaku-api-staging-v2.onrender.com';
const currentHostname = typeof window !== 'undefined' ? window.location.hostname : '';
const isCloudflareBranchPreview =
  currentHostname.endsWith('.kaku-ethiopia.pages.dev') &&
  currentHostname !== 'kaku-ethiopia.pages.dev';

// Keep all non-production Cloudflare previews isolated from production data.
// An explicit non-production VITE_API_BASE_URL wins; otherwise use the dedicated
// staging API. The canonical production hostname continues to use production.
const isProductionApiConfigured = configuredApiBase === productionApiBase;
const apiBase = isCloudflareBranchPreview
  ? (configuredApiBase && !isProductionApiConfigured ? configuredApiBase : stagingPreviewApiBase)
  : (configuredApiBase || (import.meta.env.PROD ? productionApiBase : ''));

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
