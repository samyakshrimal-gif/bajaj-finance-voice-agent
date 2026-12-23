// MOCKED replies: these prove our own handling, not the sandbox. Live checks are in npm run test:api.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMesaClient } from '../../src/api/mesa_client.js';
import { verifyLoan } from '../../src/api/loan_service.js';
import { recordPromiseToPay, sendPaymentLink } from '../../src/api/payment_service.js';
import { nextStep } from '../../src/utils/error_handler.js';
import { MANOJ, REKHA, SANJAY, fakeFetch } from './helpers.js';

const client = (fetchImpl) => createMesaClient({ baseUrl: 'https://sandbox.test/v1', token: 't', fetchImpl });
const good = { loan: SANJAY, promisedDate: '2026-12-28', amount: '12450', confirmed: true };
const kind = (k, extra = {}) => (e) => e.kind === k && Object.entries(extra).every(([a, b]) => e[a] === b);

test('verify sends a clean loan ID and the class key', async () => {
  const f = fakeFetch(200, SANJAY);
  await verifyLoan(client(f), { loanId: 'L N 3 0 0 3 0 1', dob: '1990-07-15' });
  assert.equal(f.calls[0].url, 'https://sandbox.test/v1/bank/loans?loan_id=LN-300301&dob=1990-07-15');
  assert.equal(f.calls[0].headers.Authorization, 'Bearer t');
});
test('a failed verification returns nothing but verified false', async () => {
  const f = fakeFetch(200, { verified: false, loan_id: 'LN-300301', message: 'no match' });
  assert.deepEqual(await verifyLoan(client(f), { loanId: '300301', dob: '1990-01-01' }), { verified: false });
});
test('a verified reply with a missing amount is refused, not guessed', async () => {
  const { emi_amount_inr, ...broken } = SANJAY;
  await assert.rejects(verifyLoan(client(fakeFetch(200, broken)), { loanId: '300301', dob: '1990-07-15' }), kind('UNEXPECTED'));
});

for (const [name, changes, expected] of [
  ['not verified', { loan: { verified: false } }, 'NOT_VERIFIED'],
  ['no clear yes', { confirmed: false }, 'NOT_CONFIRMED'],
  ['"maybe" is not a yes', { confirmed: 'maybe' }, 'NOT_CONFIRMED'],
  ['already paid', { loan: REKHA, amount: '9800' }, 'ALREADY_PAID'],
  ['more than the EMI', { amount: '20000' }, 'BAD_INPUT'],
  ['past date', { promisedDate: '2026-12-20' }, 'BAD_INPUT'],
  ['20 January', { promisedDate: '2027-01-20' }, 'DATE_TOO_FAR'],
]) {
  test(`promise is never sent: ${name}`, async () => {
    const f = fakeFetch(200, { recorded: true, ptp_id: 'X' });
    await assert.rejects(recordPromiseToPay(client(f), { ...good, ...changes }), kind(expected));
    assert.equal(f.calls.length, 0);
  });
}
test('payment link is never sent for a paid loan or without a yes', async () => {
  const f = fakeFetch(200, { created: true, link_id: 'X' });
  await assert.rejects(sendPaymentLink(client(f), { loan: REKHA, amount: '9800', confirmed: true }), kind('ALREADY_PAID'));
  await assert.rejects(sendPaymentLink(client(f), { loan: SANJAY, amount: '12450' }), kind('NOT_CONFIRMED'));
  assert.equal(f.calls.length, 0);
});
test('partial promise goes through with digits-only amount', async () => {
  const f = fakeFetch(200, { recorded: true, ptp_id: 'PTP-1', partial: true });
  await recordPromiseToPay(client(f), { loan: MANOJ, promisedDate: '2026-12-31', amount: '5000', confirmed: true });
  assert.deepEqual(JSON.parse(f.calls[0].body), { loan_id: 'LN-300303', promised_date: '2026-12-31', amount: '5000' });
});

const timeout = Object.assign(new Error('t'), { name: 'TimeoutError' });
for (const [name, status, body, expected] of [
  ['401', 401, { error: 'UNAUTHORIZED' }, 'AUTH'],
  ['404 loan', 404, { error: 'LOAN_NOT_FOUND' }, 'LOAN_NOT_FOUND'],
  ['404 wrong URL', 404, { error: 'NOT_FOUND' }, 'WRONG_URL'],
  ['409 paid', 409, { error: 'LOAN_NOT_DUE' }, 'ALREADY_PAID'],
  ['409 too far', 409, { error: 'PTP_DATE_TOO_FAR', latest_date: '2027-01-04' }, 'DATE_TOO_FAR'],
  ['422', 422, { error: 'BAD_REQUEST', field: 'amount' }, 'BAD_INPUT'],
  ['503', 503, { error: 'PACK_NOT_RELEASED' }, 'UNAVAILABLE'],
  ['500 with HTML', 500, '<h1>oops</h1>', 'UNEXPECTED'],
  ['timeout', 0, timeout, 'TIMEOUT'],
  ['malformed JSON', 200, '{"recorded": tr', 'MALFORMED'],
  ['empty reply', 200, '', 'EMPTY'],
  ['200 without recorded true', 200, { message: 'ok' }, 'UNEXPECTED'],
]) {
  test(`write failure is reported once and never retried: ${name}`, async () => {
    const f = fakeFetch(status, body);
    await assert.rejects(recordPromiseToPay(client(f), good), kind(expected));
    assert.equal(f.calls.length, 1);
  });
}
test('a timed-out write is marked as outcome unknown', async () => {
  await assert.rejects(recordPromiseToPay(client(fakeFetch(0, timeout)), good), kind('TIMEOUT', { outcomeUnknown: true }));
});
test('next step: ask again only when new input can help, otherwise a person', () => {
  assert.equal(nextStep('verify_loan', { kind: 'LOAN_NOT_FOUND' }).about, 'loan_id');
  assert.equal(nextStep('record_promise_to_pay', { kind: 'DATE_TOO_FAR' }).action, 'ask_again');
  assert.equal(nextStep('send_payment_link', { kind: 'ALREADY_PAID' }).action, 'thank_and_end');
  for (const k of ['AUTH', 'TIMEOUT', 'UNAVAILABLE', 'MALFORMED', 'UNEXPECTED']) {
    const step = nextStep('record_promise_to_pay', { kind: k });
    assert.equal(step.action, 'offer_human');
    assert.match(step.say, /haven't saved it/);
  }
});
