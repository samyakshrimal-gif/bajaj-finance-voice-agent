// Checks the exact request that will be sent to Bolna.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildAgent } from '../../scripts/deploy_agent.js';
import { buildReport, median, turnLatency } from '../../scripts/latency_report.js';
import { checkPromiseDate, isIsoDate } from '../../src/validation/date_validation.js';

const env = { MESA_API_TOKEN: 'TOKEN', TRANSFER_PHONE_NUMBER: '+910000000000', WEBHOOK_BASE_URL: 'https://x.test', WEBHOOK_SECRET: 's' };
const { body, warnings } = buildAgent(env);
const { api_tools, multilingual_config } = body.agent_config.tasks[0].tools_config;
const base = 'https://api-production-ace1b4c4.up.railway.app/v1';

const spec = {
  verify_loan: ['GET', '/bank/loans', ['loan_id', 'dob'], 'Thank you. One moment while I check your loan.'],
  record_promise_to_pay: ['POST', '/bank/promise-to-pay', ['loan_id', 'promised_date', 'amount'], 'Thank you. I am noting your payment date now.'],
  send_payment_link: ['POST', '/bank/payment-links', ['loan_id', 'amount'], 'Sure. I am creating your payment link now.'],
};
for (const [name, [method, path, params, message]] of Object.entries(spec)) {
  test(`${name} matches the assignment`, () => {
    const tool = api_tools.tools.find((t) => t.name === name);
    const value = api_tools.tools_params[name];
    assert.equal(tool.key, 'custom_task');
    assert.deepEqual([value.method, value.url, value.api_token], [method, base + path, 'Bearer TOKEN']);
    assert.deepEqual(tool.parameters.required, params);
    assert.deepEqual(value.param, Object.fromEntries(params.map((p) => [p, `%(${p})s`])));
    assert.equal(tool.pre_call_message.en, message);
    assert.ok(tool.pre_call_message.hi);
    assert.match(tool.description, /I'm sorry/, 'has a failure line');
  });
}
test('files in the repository hold a placeholder, not the key', () => {
  for (const name of Object.keys(spec)) {
    const file = readFileSync(new URL(`../../bolna/tools/${name}.json`, import.meta.url), 'utf8');
    assert.ok(file.includes('Bearer ${MESA_API_TOKEN}'));
  }
});
test('transfer is present with a number, and replaced by a handover without one', () => {
  assert.deepEqual(warnings, []);
  assert.equal(JSON.parse(api_tools.tools_params.transfer_call.param).call_transfer_number, '+910000000000');
  const without = buildAgent({ ...env, TRANSFER_PHONE_NUMBER: '' });
  assert.equal(without.body.agent_config.tasks[0].tools_config.api_tools.tools.length, 3);
  assert.match(without.warnings[0], /no live transfer/);
  assert.match(without.body.agent_prompts.task_1.system_prompt, /HANDOVER TO CUSTOMER SERVICE/);
  assert.match(without.body.agent_config.tasks[0].tools_config.multilingual_config.languages.hi.system_prompt, /HANDOVER TO CUSTOMER SERVICE/);
  assert.doesNotMatch(body.agent_prompts.task_1.system_prompt, /HANDOVER TO CUSTOMER SERVICE/);
});
test('both languages carry the full rules; the opening says AI and no loan detail', () => {
  const rules = body.agent_prompts.task_1.system_prompt;
  assert.ok(multilingual_config.languages.hi.system_prompt.startsWith(rules));
  assert.match(body.agent_config.agent_welcome_message, /A I assistant/);
  assert.doesNotMatch(body.agent_config.agent_welcome_message, /\b(EMI|loan|rupees?|overdue|due)\b/i);
});
test('promise window edges', () => {
  assert.equal(checkPromiseDate('2026-12-23').ok, true);
  assert.equal(checkPromiseDate('2027-01-04').ok, true);
  assert.equal(checkPromiseDate('2026-12-22').reason, 'in_the_past');
  assert.equal(checkPromiseDate('2027-01-05').reason, 'too_far');
  assert.equal(checkPromiseDate('2026-12-24', '2026-12-25').reason, 'in_the_past');
  assert.equal(isIsoDate('2026-02-30'), false);
});
test('latency maths, and no report without measurements', () => {
  const t = { turn_id: 1, asr_end_to_user_end_ms: 400, llm_start_to_asr_end_ms: 10, tts_start_to_llm_start_ms: 500, agent_speech_to_tts_start_ms: 200 };
  assert.equal(turnLatency(t), 1110);
  assert.equal(turnLatency({ ...t, llm_start_to_asr_end_ms: undefined }), null);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(buildReport([{ id: 'x', bundle: {} }]), null);
  assert.match(buildReport([{ id: 'abcdefghij', bundle: { progression: { turns: [t], transcript: [] } } }]), /1110 ms/);
});
test('no model that Bolna switches off on 31 December 2026', () => {
  assert.doesNotMatch(JSON.stringify(body.agent_config.tasks[0].tools_config.llm_agent), /gpt-4\.1-mini/);
});

test('the agent hangs up itself: end_call in every prompt, and speech cannot cancel it', () => {
  const { body: b } = buildAgent({ ...env, TRANSFER_PHONE_NUMBER: '' });
  const { task_config, tools_config } = b.agent_config.tasks[0];
  assert.equal(task_config.hangup_after_LLMCall, true);
  assert.equal(task_config.interruptible_hangup_message, false);
  assert.ok(task_config.trigger_user_online_message_after < task_config.hangup_after_silence);
  for (const lang of ['en', 'hi']) assert.match(tools_config.multilingual_config.languages[lang].system_prompt, /After a yes, call end_call immediately/);
});
