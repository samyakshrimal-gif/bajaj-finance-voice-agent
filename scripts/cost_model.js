// Cost per answered call: AI agent against a human caller. Edit docs/cost_assumptions.json, then run again.
import { readFileSync, writeFileSync } from 'node:fs';

const docs = new URL('../docs/', import.meta.url);
const A = JSON.parse(readFileSync(new URL('cost_assumptions.json', docs), 'utf8'));
const base = Object.fromEntries(Object.entries(A).map(([k, x]) => [k, x.value]));

export function model(v) {
  const billedMin = (Math.ceil(v.call_seconds / v.pulse_seconds) * v.pulse_seconds) / 60;
  const part = (usd) => usd * billedMin * v.usd_inr;
  const voice = part(v.ai_usd_per_min_voice);
  const phone = part(v.ai_usd_per_min_phone);
  const platform = part(v.ai_usd_per_min_platform);
  const ai = voice + phone + platform;
  // Unanswered attempts take human time but Bolna does not charge for them.
  const human = (v.salary_inr_month * v.overhead_multiplier) / (v.working_days * v.attempts_per_day * v.connect_rate) + phone;
  const blended = ai + v.transfer_rate * human;
  const saving = human - blended;
  const net = saving * v.monthly_answered_calls - v.run_inr_month;
  return { billedMin, voice, phone, platform, ai, human, blended, saving, net,
    breakEvenCalls: saving > 0 ? Math.ceil(v.run_inr_month / saving) : null,
    paybackMonths: net > 0 ? v.setup_inr / net : null };
}

const r = (n) => `₹${n.toFixed(2)}`;
const big = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const m = model(base);
const row = (name, change) => {
  const x = model({ ...base, ...change });
  return `| ${name} | ${r(x.blended)} | ${r(x.human)} | ${r(x.saving)} | ${big(x.net)} |`;
};
writeFileSync(new URL('cost_analysis.md', docs), `# Cost per call

Built by \`npm run cost\` from [cost_assumptions.json](cost_assumptions.json). These are **not Bajaj Finance figures**. "Estimate" means our assumption.

## Result

| Per answered call | Cost |
|---|---:|
| Speech-to-text + LLM + text-to-speech (Bolna bundles these three) | ${r(m.voice)} |
| Phone line | ${r(m.phone)} |
| Bolna platform fee | ${r(m.platform)} |
| **AI agent, ${m.billedMin} minutes** | **${r(m.ai)}** |
| AI agent, including the ${base.transfer_rate * 100}% of calls a person must finish | **${r(m.blended)}** |
| Human caller | **${r(m.human)}** |
| **Saving per answered call** | **${r(m.saving)} (${Math.round((m.saving / m.human) * 100)}%)** |

At ${base.monthly_answered_calls.toLocaleString('en-IN')} answered calls a month the net saving is **${big(m.net)} a month**. Setup is paid back in ${m.paybackMonths.toFixed(1)} months. The agent covers its own monthly running cost from **${m.breakEvenCalls.toLocaleString('en-IN')} answered calls a month**.

## Method

- AI cost per call = (STT + LLM + TTS + phone + platform) rate × billed minutes. Bolna bills whole 30-second pulses.
- Human cost per answered call = salary × overhead ÷ (days × calls a day × answer rate) + phone line.
- Unanswered calls cost human time. Bolna does not charge for busy or no-answer calls.
- Blended AI cost adds the full human cost for every transferred call.

## What changes the answer

| Case | AI blended | Human | Saving per call | Net a month |
|---|---:|---:|---:|---:|
${[
  row('Base case', {}),
  row('Calls last 3 minutes', { call_seconds: 180 }),
  row('40% need a person', { transfer_rate: 0.4 }),
  row('Human callers reach 80% of people', { connect_rate: 0.8 }),
  row('All three together', { call_seconds: 180, transfer_rate: 0.4, connect_rate: 0.8 }),
].join('\n')}

The saving depends on short calls and few transfers. If all three cases above happen together, the AI agent costs more than a person. That is why the pilot measures call length and transfer rate.

## Assumptions

| Input | Value | Source | Type |
|---|---:|---|---|
${Object.entries(A).map(([k, x]) => `| ${k} | ${x.value} | ${x.source} | ${x.type} |`).join('\n')}

Sources: [Bolna call pricing](https://www.bolna.ai/docs/pricing/call-pricing) · [Jooble salary](https://in.jooble.org/salary/collection-executive) · [Outsource Accelerator, calls per shift](https://www.outsourceaccelerator.com/glossary/collections-agent/)

After live calls, set \`call_seconds\` to the real average, compare with \`cost_breakdown\` in Call History, and run \`npm run cost\` again.
`);
console.log(`AI ${r(m.ai)}, blended ${r(m.blended)}, human ${r(m.human)}, saving ${r(m.saving)}`);
