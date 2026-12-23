export function createBolnaClient({ apiKey = process.env.BOLNA_API_KEY, fetchImpl = fetch } = {}) {
  if (!apiKey) throw new Error('BOLNA_API_KEY is not set in .env');
  return async function bolna(method, path, body) {
    const res = await fetchImpl(`https://api.bolna.ai${path}`, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(20000),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`Bolna ${method} ${path} failed: ${res.status} ${text.slice(0, 500)}`);
    return text ? JSON.parse(text) : {};
  };
}
