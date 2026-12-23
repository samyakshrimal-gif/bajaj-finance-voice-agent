// Builds the Bolna request from the files in bolna/ and creates or updates the agent.
//   npm run build:agent   writes bolna/build/agent.redacted.json, sends nothing
//   npm run deploy:agent  creates the agent, or updates it when BOLNA_AGENT_ID is set
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createBolnaClient } from '../src/api/bolna_client.js';

const root = new URL('../bolna/', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').trim();
const TOOL_FILES = ['verify_loan', 'record_promise_to_pay', 'send_payment_link', 'transfer_call'];

export function fill(text, env) {
  return text.replace(/\$\{(\w+)\}/g, (_, name) => {
    if (!env[name]) throw new Error(`${name} is missing in .env`);
    return env[name];
  });
}

export function buildAgent(env) {
  const config = JSON.parse(read('agent_config.json'));
  const warnings = [];
  const tools = [];
  const toolsParams = {};
  for (const name of TOOL_FILES) {
    if (name === 'transfer_call' && !/^\+\d{10,15}$/.test(env.TRANSFER_PHONE_NUMBER ?? '')) {
      warnings.push('TRANSFER_PHONE_NUMBER is not set (format +91XXXXXXXXXX): the agent hands over to customer service and ends the call, with no live transfer.');
      continue;
    }
    const { value, ...definition } = JSON.parse(fill(read(`tools/${name}.json`), env));
    tools.push(definition);
    toolsParams[name] = value;
  }
  const canTransfer = 'transfer_call' in toolsParams;
  const prompt = read('agent_system_prompt.md') + (canTransfer ? '' : `\n\n${read('handover_prompt.md')}`);
  const { tools_config, task_config } = config.tasks[0];
  tools_config.api_tools = { tools, tools_params: toolsParams };
  tools_config.multilingual_config.languages.en.system_prompt = prompt;
  tools_config.multilingual_config.languages.hi.system_prompt = `${prompt}\n\n${read('agent_system_prompt_hi.md')}`;
  task_config.call_cancellation_prompt = read('hangup_prompt.md');

  if (env.WEBHOOK_BASE_URL && env.WEBHOOK_SECRET) {
    config.webhook_url = `${env.WEBHOOK_BASE_URL.replace(/\/$/, '')}/api/bolna-webhook?key=${env.WEBHOOK_SECRET}`;
  } else {
    warnings.push('WEBHOOK_BASE_URL is not set: no Telegram message will be sent after a call.');
  }
  return { body: { agent_config: config, agent_prompts: { task_1: { system_prompt: prompt } } }, warnings };
}

if (process.argv[1]?.endsWith('deploy_agent.js')) {
  const { body, warnings } = buildAgent(process.env);
  warnings.forEach((w) => console.warn(`WARNING: ${w}`));

  if (process.argv.includes('--dry-run')) {
    let text = JSON.stringify(body, null, 2);
    for (const key of ['MESA_API_TOKEN', 'WEBHOOK_SECRET', 'TRANSFER_PHONE_NUMBER']) {
      if (process.env[key]) text = text.replaceAll(process.env[key], `[${key}]`);
    }
    mkdirSync(new URL('build/', root), { recursive: true });
    writeFileSync(new URL('build/agent.redacted.json', root), text);
    console.log('Built bolna/build/agent.redacted.json. Nothing was sent.');
  } else {
    const bolna = createBolnaClient();
    const id = process.env.BOLNA_AGENT_ID;
    const result = id ? await bolna('PUT', `/v2/agent/${id}`, body) : await bolna('POST', '/v2/agent', body);
    console.log(id ? `Updated agent ${id}` : `Created agent ${result.agent_id}. Put it in .env as BOLNA_AGENT_ID.`);
  }
}
