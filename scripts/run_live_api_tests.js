// Calls the real Mesa sandbox and saves what came back. Test records only, mock data.
import { writeFileSync } from 'node:fs';

const base = process.env.MESA_API_BASE_URL;
const token = process.env.MESA_API_TOKEN;
const L = '/bank/loans';
const P = '/bank/promise-to-pay';
const K = '/bank/payment-links';
const promise = (loan_id, promised_date, amount) => ({ loan_id, promised_date, amount });

const cases = [
  ['API-01', 'Sanjay verifies', 'GET', L, { loan_id: 'LN-300301', dob: '1990-07-15' }, 200, (b) => b.verified && b.emi_amount_inr === 12450 && b.status === 'due'],
  ['API-02', 'Rekha verifies, already paid', 'GET', L, { loan_id: 'LN-300302', dob: '1986-02-27' }, 200, (b) => b.verified && b.status === 'paid'],
  ['API-03', 'Manoj verifies, overdue', 'GET', L, { loan_id: 'LN-300303', dob: '1982-09-09' }, 200, (b) => b.verified && b.status === 'overdue' && b.emi_amount_inr === 8900],
  ['API-04', 'Wrong date of birth returns no loan data', 'GET', L, { loan_id: 'LN-300301', dob: '1990-01-01' }, 200, (b) => b.verified === false && !('emi_amount_inr' in b) && !('name' in b)],
  ['API-05', 'Unknown loan', 'GET', L, { loan_id: 'LN-999999', dob: '1990-07-15' }, 404, (b) => b.error === 'LOAN_NOT_FOUND'],
  ['API-06', 'Loan ID as digits only', 'GET', L, { loan_id: '300301', dob: '1990-07-15' }, 200, (b) => b.loan_id === 'LN-300301'],
  ['API-07', 'Loan ID with spoken spaces', 'GET', L, { loan_id: '3 0 0 3 0 1', dob: '1990-07-15' }, 200, (b) => b.loan_id === 'LN-300301'],
  ['API-08', 'Date of birth missing', 'GET', L, { loan_id: 'LN-300301' }, 422, (b) => b.field === 'dob'],
  ['API-09', 'Full promise on 28 December', 'POST', P, promise('LN-300301', '2026-12-28', '12450'), 200, (b) => b.recorded && b.ptp_id && b.partial === false],
  ['API-10', 'Partial promise, 5,000 on 31 December', 'POST', P, promise('LN-300303', '2026-12-31', '5000'), 200, (b) => b.recorded && b.partial === true],
  ["API-11", "New Year's Day", 'POST', P, promise('LN-300301', '2027-01-01', '12450'), 200, (b) => b.promised_date === '2027-01-01'],
  ['API-12', 'Last allowed day, 4 January', 'POST', P, promise('LN-300301', '2027-01-04', '12450'), 200, (b) => b.recorded],
  ['API-13', 'One day too late, 5 January', 'POST', P, promise('LN-300301', '2027-01-05', '12450'), 409, (b) => b.error === 'PTP_DATE_TOO_FAR'],
  ['API-14', '20 January', 'POST', P, promise('LN-300301', '2027-01-20', '12450'), 409, (b) => b.latest_date === '2027-01-04'],
  ['API-15', 'Past date, 20 December', 'POST', P, promise('LN-300301', '2026-12-20', '12450'), 422, (b) => b.field === 'promised_date'],
  ['API-16', 'Promise on a paid loan', 'POST', P, promise('LN-300302', '2026-12-28', '9800'), 409, (b) => b.error === 'LOAN_NOT_DUE'],
  ['API-17', 'Payment link for the full EMI', 'POST', K, { loan_id: 'LN-300301', amount: '12450' }, 200, (b) => b.created && b.expires_on === '2026-12-31'],
  ['API-18', 'Payment link for the overdue loan', 'POST', K, { loan_id: 'LN-300303', amount: '8900' }, 200, (b) => b.created],
  ['API-19', 'Payment link on a paid loan', 'POST', K, { loan_id: 'LN-300302', amount: '9800' }, 409, (b) => b.error === 'LOAN_NOT_DUE'],
  ['API-20', 'Wrong class key', 'GET', L, { loan_id: 'LN-300301', dob: '1990-07-15' }, 401, (b) => b.error === 'UNAUTHORIZED', 'wrong-key'],
  ['API-21', 'Amount above the EMI is accepted by the sandbox (known gap, guarded by us)', 'POST', P, promise('LN-300301', '2026-12-28', '20000'), 200, (b) => b.amount_inr === 20000],
];

const results = [];
for (const [id, scenario, method, path, params, expectedStatus, check, key = token] of cases) {
  const url = new URL(base + path);
  if (method === 'GET') url.search = new URLSearchParams(params);
  const startedAt = performance.now();
  let status = null;
  let body = null;
  let error = null;
  try {
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify(params) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    status = res.status;
    body = await res.json();
  } catch (e) {
    error = e.name;
  }
  const pass = status === expectedStatus && Boolean(body && check(body));
  results.push({ id, scenario, method, path, params, expectedStatus, status, body, error, ms: Math.round(performance.now() - startedAt), result: pass ? 'PASS' : 'FAIL' });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${status ?? error} ${scenario}`);
}

const out = new URL('../tests/results/live_api_results.json', import.meta.url);
writeFileSync(out, JSON.stringify({ kind: 'live sandbox API', ranAt: new Date().toISOString(), results }, null, 2) + '\n');
const failed = results.filter((r) => r.result === 'FAIL').length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
