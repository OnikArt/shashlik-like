const configuredApiOrigin = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export const apiOrigin = configuredApiOrigin;

export function apiUrl(path: string) {
  if (!path.startsWith("/")) throw new Error("API path must start with /");
  return `${apiOrigin}${path}`;
}

export function apiFetch(path: string, init?: RequestInit) {
  return fetch(apiUrl(path), init);
}

// Reuse the public request started while the document and JS were downloading.
// A configured external API keeps its existing path; later reloads always fetch fresh data.
export async function fetchBootstrap() {
  const warmup = (window as Window & {__slBootstrap?: Promise<Response|null>}).__slBootstrap;
  delete (window as Window & {__slBootstrap?: Promise<Response|null>}).__slBootstrap;
  if (!apiOrigin && warmup) {
    const response = await warmup;
    if (response?.ok && response.headers.get('content-type')?.includes('application/json')) return response;
  }
  return apiFetch('/api/bootstrap', {headers: {accept: 'application/json'}});
}
