// Reads real calls from Bolna and writes docs/latency_report.md. With no calls it writes nothing.
import { writeFileSync } from 'node:fs';
import { createBolnaClient } from '../src/api/bolna_client.js';

const sum = (...parts) => (parts.some((p) => p == null) ? null : Math.round(parts.reduce((a, b) => a + b, 0)));

// Caller stops speaking -> agent starts speaking.
export function turnLatency(t) {
  return sum(t.asr_end_to_user_end_ms, t.llm_start_to_asr_end_ms, t.tts_start_to_llm_start_ms, t.agent_speech_to_tts_start_ms);
}
export function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function buildReport(calls, at = new Date()) {
  const turns = calls.flatMap(({ id, bundle }) =>
    (bundle.progression?.turns ?? []).map((t) => ({ id, ...t, total: turnLatency(t) })).filter((t) => t.total != null),
  );
  if (!turns.length) return null;
  const tools = calls.flatMap(({ id, bundle }) =>
    (bundle.progression?.transcript ?? []).filter((r) => r.kind === 'function_call').map((r) => ({ id, ...r })),
  );
  const voiceCalls = new Set(turns.map((t) => t.id)).size;
  // Turns answered after a tool ran have no "caller stopped" time, so they get no total. Show them, do not hide them.
  const afterTool = calls.flatMap(({ bundle }) => bundle.progression?.turns ?? [])
    .filter((t) => t.asr_end_to_user_end_ms == null && t.llm_start_to_asr_end_ms > 2000)
    .map((t) => sum(t.llm_start_to_asr_end_ms, t.tts_start_to_llm_start_ms, t.agent_speech_to_tts_start_ms))
    .filter((v) => v != null);
  const totals = turns.map((t) => t.total);
  const med = (key) => median(turns.map((t) => t[key]).filter((v) => v != null)) ?? 'n/a';
  const slowTool = tools.filter((t) => t.tool_latency_ms != null).sort((a, b) => b.tool_latency_ms - a.tool_latency_ms)[0];
  const failedTools = tools.filter((t) => t.response_status_code >= 400).length;
  const short = (id) => id.slice(0, 8);
  return [
    '# Latency report',
    '',
    `Measured from Bolna Call History on ${at.toISOString().slice(0, 10)}. Latency is the time from the borrower finishing to the agent starting to speak.`,
    '',
    '| Measure | Value |',
    '|---|---:|',
    `| Voice calls | ${voiceCalls} |`,
    `| Measured turns | ${turns.length} |`,
    `| **Median latency** | **${median(totals)} ms** |`,
    `| **Worst latency** | **${Math.max(...totals)} ms** |`,
    ...(afterTool.length ? [`| Full answer after a tool call | ${afterTool.length} turns, up to ${Math.max(...afterTool)} ms. The agent says a filler line first, so this is not silence. Not in the median or worst figure |`] : []),
    `| Tool calls (voice and chat) | ${tools.length} |`,
    `| Slowest tool call | ${slowTool ? `${slowTool.tool_name}, ${Math.round(slowTool.tool_latency_ms)} ms` : 'n/a'} |`,
    `| Tool calls with an HTTP error | ${failedTools} (includes error cases tested on purpose) |`,
    '',
    '## Where the time goes (median per turn)',
    '',
    '| Step | ms |',
    '|---|---:|',
    `| Waiting for the caller to finish + speech-to-text | ${med('asr_end_to_user_end_ms')} |`,
    `| Hand-over to the LLM | ${med('llm_start_to_asr_end_ms')} |`,
    `| LLM first words | ${med('tts_start_to_llm_start_ms')} |`,
    `| Text-to-speech to first sound | ${med('agent_speech_to_tts_start_ms')} |`,
    '',
    '## Every measured turn',
    '',
    '| Call | Turn | STT | Hand-over | LLM | TTS | Total ms |',
    '|---|---:|---:|---:|---:|---:|---:|',
    ...turns.map((t) => `| ${short(t.id)} | ${t.turn_id ?? t.sequence_id} | ${Math.round(t.asr_end_to_user_end_ms)} | ${Math.round(t.llm_start_to_asr_end_ms)} | ${Math.round(t.tts_start_to_llm_start_ms)} | ${Math.round(t.agent_speech_to_tts_start_ms)} | ${t.total} |`),
    '',
    '## Tool calls',
    '',
    '| Call | Tool | HTTP | ms |',
    '|---|---|---:|---:|',
    ...tools.map((t) => `| ${short(t.id)} | ${t.tool_name} | ${t.response_status_code ?? 'n/a'} | ${t.tool_latency_ms == null ? 'n/a' : Math.round(t.tool_latency_ms)} |`),
    '',
  ].join('\n');
}

if (process.argv[1]?.endsWith('latency_report.js')) {
  const bolna = createBolnaClient();
  let ids = process.argv.slice(2);
  if (!ids.length) {
    const list = await bolna('GET', `/v2/agent/${process.env.BOLNA_AGENT_ID}/executions`);
    ids = (Array.isArray(list) ? list : (list.data ?? [])).filter((e) => e.status === 'completed').map((e) => e.id);
  }
  const calls = [];
  for (const id of ids) calls.push({ id, bundle: await bolna('GET', `/executions/${id}/debug`) });
  const report = buildReport(calls);
  if (!report) {
    console.error('No measured turns found. docs/latency_report.md was left as it is.');
    process.exitCode = 1;
  } else {
    writeFileSync(new URL('../docs/latency_report.md', import.meta.url), report);
    console.log('Wrote docs/latency_report.md');
  }
}
