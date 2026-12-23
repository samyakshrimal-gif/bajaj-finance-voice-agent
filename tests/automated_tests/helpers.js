export const SANJAY = { verified: true, loan_id: 'LN-300301', name: 'Sanjay Kulkarni', emi_amount_inr: 12450, due_date: '2026-12-28', status: 'due' };
export const REKHA = { ...SANJAY, loan_id: 'LN-300302', name: 'Rekha Menon', emi_amount_inr: 9800, status: 'paid' };
export const MANOJ = { ...SANJAY, loan_id: 'LN-300303', name: 'Manoj Tiwari', emi_amount_inr: 8900, status: 'overdue' };

// A fake fetch: gives one canned reply and counts how often it was called.
export function fakeFetch(status, body) {
  const calls = [];
  const impl = async (url, options) => {
    calls.push({ url: String(url), ...options });
    if (body instanceof Error) throw body;
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  };
  impl.calls = calls;
  return impl;
}
