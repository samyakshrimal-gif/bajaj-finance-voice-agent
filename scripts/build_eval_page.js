// Builds tests/eval_set.html, a readable eval set page, from the same records as the test log.
import { readFileSync, writeFileSync } from 'node:fs';
const at = (p) => new URL(`../tests/${p}`, import.meta.url);
const json = (p) => JSON.parse(readFileSync(at(p), 'utf8'));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const scenarios = json('scenarios/scenarios.json');
const runs = json('results/agent_runs.json');
const api = json('results/live_api_results.json');
const calls = (l) => l.map((t) => `${t.tool}${Object.keys(t.params ?? {}).length ? ` (${Object.entries(t.params).map(([k, v]) => `${k}: ${v || 'empty'}`).join(', ')})` : ''}`).join('; ') || 'none';
const word = { PASS: 'Pass', FAIL: 'Fail', INCOMPLETE: 'Cut off' };
const n = (r, c) => runs.filter((x) => x.result === r && (!c || x.channel === c)).length;
const of = (s) => runs.filter((r) => r.scenario === s.id);
const passed = scenarios.filter((s) => of(s).some((r) => r.result === 'PASS')).length;
const state = (s) => { const m = of(s); return !m.length ? 'Not run' : m.some((r) => r.result === 'PASS') ? 'Pass' : 'Fail'; };
const apiPass = api.results.filter((r) => r.result === 'PASS').length;
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>EMI voice agent eval set</title>
<meta name="claude:search" content="Eval set and test log for a student EMI reminder voice agent. Lists each scenario with what the borrower says, what the agent must do, the expected tool calls and every recorded run with pass or fail. Large ruled table on a stone background. Also known as test cases, test plan or QA results.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#e7e4df,#171513);--panel:light-dark(#fff,#24211e);--ink:light-dark(#14110f,#f3efe9);--mute:light-dark(#5b554e,#b5ada3);--line:light-dark(#14110f,#8a8178);--red:light-dark(#b52f17,#ff8a70)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Schibsted Grotesk",system-ui,sans-serif;overflow-x:clip}
main{max-width:1240px;margin:auto;padding:clamp(24px,4vw,56px) max(16px,4vw)}
h1{font-size:clamp(32px,5vw,50px);line-height:1.05;margin:0 0 14px;max-width:18ch}h2{font-size:26px;margin:48px 0 8px}p{max-width:70ch;margin:8px 0}
.mute{color:var(--mute)}.nums{display:flex;flex-wrap:wrap;gap:12px 40px;margin:24px 0}.nums b{display:block;font-size:38px;line-height:1.1}
section{background:var(--panel);border-top:3px solid var(--line);margin-top:20px}
details{border-bottom:1px solid var(--line)}summary{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:12px;padding:13px 16px;cursor:pointer;min-height:48px;align-items:center}
summary::-webkit-details-marker{display:none}summary:focus-visible{outline:3px solid var(--red);outline-offset:-3px}
.r{font-weight:700;white-space:nowrap}.Fail,.Not,.Cut{color:var(--red)}
.in{padding:0 16px 18px 72px}dl{margin:0;display:grid;grid-template-columns:150px minmax(0,1fr);gap:6px 16px}dt{color:var(--mute)}dd{margin:0;overflow-wrap:anywhere}
.run{border-top:1px solid color-mix(in srgb,var(--line) 35%,transparent);margin-top:12px;padding-top:12px}.run p{margin:4px 0;overflow-wrap:anywhere}small{font-size:14px;color:var(--mute)}
table{border-collapse:collapse;width:100%;background:var(--panel);border-top:3px solid var(--line)}th,td{text-align:left;padding:10px 12px;border-bottom:1px solid var(--line)}
@media(max-width:600px){.in{padding-left:16px}dl{grid-template-columns:1fr;gap:2px}dd{margin-bottom:8px}table{font-size:14px}th,td{padding:8px 6px}}
</style></head><body><main>
<h1>${passed} of ${scenarios.length} scenarios have a pass</h1>
<p>Eval set for an outbound EMI reminder voice agent on Bolna, in English and Hindi. Open a scenario to see what the borrower says, what the agent must do and every recorded run. Failed runs stay in.</p>
<p class="mute">Student project with mock data and a sandbox API. Not affiliated with Bajaj Finance.</p>
<div class="nums"><span><b>${n('PASS')}</b>runs passed</span><span><b>${n('FAIL')}</b>runs failed</span><span><b>${n('INCOMPLETE')}</b>cut off</span><span><b>${apiPass}/${api.results.length}</b>direct API checks passed</span></div>
<p>${runs.filter((r) => r.channel === 'chat').length} runs are text chats with the live agent and ${runs.filter((r) => r.channel === 'phone').length} are phone calls. Both phone calls reached the right outcome but are marked failed: one took too long to capture the loan ID, and in the other the agent did not hang up. Both were changed. A later voice call in the browser (${runs.filter((r) => r.channel === 'web call').length} web call) passed with both fixes working; they have not been repeated on a phone call or in Hindi.</p>
<h2>Scenarios</h2>
<p class="mute">The result shown is Pass if any recorded run passed.</p>
<section>${scenarios.map((s) => `<details><summary><span class="mute">${s.id}</span><span>${esc(s.scenario)}</span><span class="r ${state(s).split(' ')[0]}">${state(s)}</span></summary><div class="in"><dl>
<dt>Borrower says</dt><dd>${esc(s.borrower_says.map((x) => `“${x}”`).join(' → '))}</dd>
<dt>Agent must</dt><dd>${esc(s.agent_must)}</dd>
<dt>Expected tools</dt><dd>${esc(calls(s.expected_tools))}</dd>
<dt>Must not call</dt><dd>${esc(s.must_not_call || 'nothing extra')}</dd></dl>
${of(s).map((r) => `<div class="run"><p><span class="r ${word[r.result].split(' ')[0]}">${word[r.result]}</span> · ${r.channel} · ${r.at.slice(0, 10)} ${r.at.slice(11, 16)} UTC</p><p>${esc(r.actual)}</p><p class="mute">Tools called: ${esc(calls(r.tools))}</p>${r.notes ? `<p>Note: ${esc(r.notes)}</p>` : ''}<small>Bolna execution ${esc(r.execution_id)}</small></div>`).join('') || '<div class="run"><p>Not run yet.</p></div>'}
</div></details>`).join('\n')}</section>
<h2>Direct API checks</h2>
<p>Requests sent straight to the live sandbox, without the agent.</p>
<table><thead><tr><th>Check</th><th>Expected</th><th>Got</th><th>Result</th></tr></thead><tbody>${api.results.map((r) => `<tr><td>${esc(r.scenario)}</td><td>${r.expectedStatus}</td><td>${esc(r.status ?? r.error)}</td><td>${word[r.result] ?? esc(r.result)}</td></tr>`).join('')}</tbody></table>
<p>The sandbox has no slow or HTTP 500 record. Timeouts, 500, 503 and malformed replies are covered only by mocked code tests.</p>
</main></body></html>
`;
writeFileSync(at('eval_set.html'), html);
console.log(`Wrote tests/eval_set.html: ${passed}/${scenarios.length} scenarios with a pass`);
