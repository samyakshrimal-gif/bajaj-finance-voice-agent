import { ApiError, classify } from '../utils/error_handler.js';

export function createMesaClient({
  baseUrl = process.env.MESA_API_BASE_URL,
  token = process.env.MESA_API_TOKEN,
  timeoutMs = 8000,
  fetchImpl = fetch,
} = {}) {
  if (!baseUrl) throw new Error('MESA_API_BASE_URL is not set');

  async function request(method, path, params) {
    const url = new URL(baseUrl.replace(/\/$/, '') + path);
    const isWrite = method !== 'GET';
    if (!isWrite) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

    const startedAt = performance.now();
    let response;
    let text;
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(isWrite ? { 'Content-Type': 'application/json' } : {}),
        },
        body: isWrite ? JSON.stringify(params) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
      text = await response.text();
    } catch (cause) {
      // A write that timed out may still have been saved. Callers must not send it again.
      const timedOut = cause.name === 'TimeoutError' || cause.name === 'AbortError';
      throw new ApiError(timedOut ? 'TIMEOUT' : 'NETWORK', { outcomeUnknown: isWrite });
    }

    let body;
    try {
      body = JSON.parse(text);
    } catch {
      if (!response.ok) throw classify(response.status, null);
      throw new ApiError(text ? 'MALFORMED' : 'EMPTY', { status: response.status, outcomeUnknown: isWrite });
    }
    if (!response.ok) throw classify(response.status, body);
    return { body, ms: Math.round(performance.now() - startedAt) };
  }

  return {
    get: (path, params) => request('GET', path, params),
    post: (path, params) => request('POST', path, params),
  };
}
