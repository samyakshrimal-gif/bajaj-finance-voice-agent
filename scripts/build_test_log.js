// Builds tests/test_log.md from recorded results. A scenario with no recorded run is shown as NOT RUN.
// Agent runs live in tests/results/agent_runs.json:
//   { "scenario": "T01", "channel": "chat|web call|phone", "execution_id": "", "at": "ISO time",
//     "actual": "", "tools": [{ "tool": "", "params": {} }], "result": "PASS|FAIL", "notes": "" }
import { readFileSync, writeFileSync } from 'node:fs';

const at = (p) => new URL(`../tests/${p}`, import.meta.url);
const json = (p) => JSON.parse(readFileSync(at(p), 'utf8'));
const cell = (v) => String(v ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
const calls = (list) =>
  list.map((t) => `${t.tool}(${Object.entries(t.params ?? {}).map(([k, v]) => `${k}=${v}`).join(', ')})`).join('; ') || 'none';

const scenarios = json('scenarios/scenarios.json');
const runs = json('results/agent_runs.json');
const api = json('results/live_api_results.json');
const count = (r) => runs.filter((x) => x.result === r).length;
const tested = new Set(runs.filter((r) => r.result !== 'INCOMPLETE').map((r) => r.scenario));

const lines = [
  '# Test log',
  '',
  'Built by `npm run test:log` from recorded results. Failed runs stay in the log.',
  '',
  '| Layer | Kind | Result |',
  '|---|---|---|',
  `| Agent conversations on Bolna | live agent, text chat unless marked | ${runs.length ? `${count('PASS')} passed, ${count('FAIL')} failed, ${count('INCOMPLETE')} cut off. ${scenarios.length - tested.size} of ${scenarios.length} scenarios have no full run` : `**NOT RUN** (${scenarios.length} scenarios ready)`} |`,
  `| Mesa sandbox API | live API, no agent | ${api.results.filter((r) => r.result === 'PASS').length}/${api.results.length} passed on ${api.ranAt.slice(0, 10)} |`,
  '| Our code (errors, guards, notification) | mocked replies | run `npm test` |',
  '',
  '## Agent conversations',
  '',
];
for (const s of scenarios) {
  lines.push(`### ${s.id} · ${s.scenario}`, '', '| | |', '|---|---|');
  lines.push(`| Borrower says | ${cell(s.borrower_says.map((x) => `"${x}"`).join(' → '))} |`);
  lines.push(`| Agent must | ${cell(s.agent_must)} |`);
  lines.push(`| Expected tool calls | ${cell(calls(s.expected_tools))} |`);
  lines.push(`| Must not call | ${cell(s.must_not_call || 'nothing extra')} |`);
  const mine = runs.filter((r) => r.scenario === s.id);
  if (!mine.length) lines.push('| Result | **NOT RUN** |');
  for (const r of mine) {
    lines.push(`| Run (${r.channel}, ${r.at.slice(0, 16)}) | ${cell(r.actual)} |`);
    lines.push(`| Tool calls made | ${cell(calls(r.tools))} |`);
    lines.push(`| Result | **${r.result}** ${cell(r.notes)}${r.execution_id ? ` · call ${r.execution_id}` : ''} |`);
  }
  lines.push('');
}
lines.push('## Live sandbox API checks', '', `Run ${api.ranAt}. Full replies: [live_api_results.json](results/live_api_results.json).`, '');
lines.push('| ID | Check | Request | Expected | Got | ms | Result |', '|---|---|---|---:|---:|---:|---|');
for (const r of api.results) {
  lines.push(`| ${r.id} | ${cell(r.scenario)} | ${r.method} ${r.path} | ${r.expectedStatus} | ${r.status ?? r.error} | ${r.ms} | ${r.result} |`);
}
lines.push('', '## Not covered by a live test', '', 'The sandbox has no slow record and no HTTP 500 record, and its pack is open so 503 cannot be triggered. Timeout, 500, 503, malformed and empty replies are tested only with mocked replies in `npm test`.', '');
writeFileSync(at('test_log.md'), lines.join('\n'));
console.log(`Wrote tests/test_log.md: ${runs.length} agent runs, ${api.results.length} API checks`);
