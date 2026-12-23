// MOCKED: no message is sent and Bolna is not called.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHandler } from '../../api/bolna-webhook.js';
import { buildMessages, outcomesFromCall, sendTelegram } from '../../src/api/notification_service.js';
import { redact } from '../../src/utils/logger.js';
import { SANJAY, fakeFetch } from './helpers.js';

const ptp = { recorded: true, ptp_id: 'PTP-6640', loan_id: 'LN-300301', promised_date: '2026-12-28', amount_inr: 12450, partial: false };
const row = (data, component = 'function_call') => ({ component, type: 'response', data });
const bundle = {
  logs: [row(JSON.stringify(SANJAY)), row(JSON.stringify(ptp))],
  progression: { transcript: [{ kind: 'function_call', tool_name: 'record_promise_to_pay' }] },
};

test('message holds the promise, a short name and no date of birth', () => {
  const [text, ...rest] = buildMessages(outcomesFromCall(bundle), 'exec-1234');
  assert.equal(rest.length, 0);
  for (const part of ['Sanjay K.', 'LN-300301', '₹12,450', '2026-12-28', 'PTP-6640', 'IST']) assert.ok(text.includes(part), part);
  assert.ok(!text.includes('Kulkarni'));
});
test('a promise only spoken by the caller or the model sends nothing', () => {
  const fake = { logs: [row(JSON.stringify(ptp), 'transcriber'), row(JSON.stringify(ptp), 'llm')] };
  assert.deepEqual(buildMessages(outcomesFromCall(fake), 'x'), []);
});
test('a refused promise sends nothing', () => {
  const refused = { logs: [row('{"error":"PTP_DATE_TOO_FAR","message":"..."}')] };
  assert.deepEqual(buildMessages(outcomesFromCall(refused), 'x'), []);
});
test('a transfer request alerts the team', () => {
  const t = { logs: [], progression: { transcript: [{ kind: 'function_call', tool_name: 'transfer_call' }] } };
  assert.match(buildMessages(outcomesFromCall(t), 'x')[0], /needs a person/);
});
test('without Telegram settings it says so and claims nothing', async () => {
  assert.deepEqual(await sendTelegram('x', { token: '', chatId: '' }), { sent: false, reason: 'not_configured' });
});
test('sent is true only when Telegram says ok', async () => {
  const opts = (f) => ({ token: '1:a', chatId: '2', fetchImpl: f });
  assert.equal((await sendTelegram('x', opts(fakeFetch(200, { ok: true, result: { message_id: 7 } })))).sent, true);
  assert.equal((await sendTelegram('x', opts(fakeFetch(400, { ok: false, description: 'chat not found' })))).sent, false);
});

const call = async (handler, req) => {
  const out = {};
  const res = { status: (s) => ((out.status = s), res), json: (b) => ((out.body = b), res) };
  await handler({ method: 'POST', query: { key: 'k' }, body: { id: 'exec-1234', status: 'completed' }, ...req }, res);
  return out;
};
test('webhook: wrong secret refused, early statuses ignored, one message per call', async () => {
  const sent = [];
  const handler = createHandler({ getBundle: async () => bundle, send: async (t) => (sent.push(t), { sent: true }), env: { WEBHOOK_SECRET: 'k' } });
  assert.equal((await call(handler, { query: { key: 'no' } })).status, 401);
  assert.equal((await call(handler, { body: { id: 'exec-1234', status: 'in-progress' } })).body.ignored, 'in-progress');
  assert.deepEqual((await call(handler)).body, { sent: 1, failed: 0 });
  await call(handler);
  assert.equal(sent.length, 1);
});
test('webhook refuses everything when no secret is configured', async () => {
  const handler = createHandler({ env: {} });
  assert.equal((await call(handler, { query: {} })).status, 401);
});
test('logs hide secrets and personal data', () => {
  const text = JSON.stringify(redact({ name: 'Sanjay', dob: '1990-07-15', api_token: 'x', note: 'Bearer abc bot123:XY?dob=1990-07-15' }));
  assert.ok(!/Sanjay|1990|abc|XY/.test(text), text);
});

test('a yes to the customer service offer alerts the team, in both languages', () => {
  const after = (offer, reply) =>
    outcomesFromCall({ logs: [], progression: { transcript: [
      { kind: 'message', role: 'agent', text: offer }, { kind: 'message', role: 'user', text: reply },
    ] } }).askedForHuman;
  const en = 'Of course. Shall I pass this to our customer service team and end this call?';
  const hi = 'क्या मैं यह हमारी कस्टमर सर्विस टीम को भेजकर कॉल समाप्त कर दूँ?';
  assert.equal(after(en, 'Yes.'), true);
  assert.equal(after(hi, 'हाँ जी।'), true);
  assert.equal(after(en, 'No, please continue.'), false);
  assert.equal(after(hi, 'जी नहीं।'), false);
  assert.equal(after('Would you like to pay now?', 'Yes.'), false);
});
