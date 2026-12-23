# Cost per call

Built by `npm run cost` from [cost_assumptions.json](cost_assumptions.json). These are **not Bajaj Finance figures**. "Estimate" means our assumption.

## Result

| Per answered call | Cost |
|---|---:|
| Speech-to-text + LLM + text-to-speech (Bolna bundles these three) | ₹6.50 |
| Phone line | ₹0.93 |
| Bolna platform fee | ₹3.71 |
| **AI agent, 2 minutes** | **₹11.14** |
| AI agent, including the 20% of calls a person must finish | **₹17.85** |
| Human caller | **₹33.57** |
| **Saving per answered call** | **₹15.72 (47%)** |

At 1,00,000 answered calls a month the net saving is **₹15,21,725 a month**. Setup is paid back in 0.2 months. The agent covers its own monthly running cost from **3,182 answered calls a month**.

## Method

- AI cost per call = (STT + LLM + TTS + phone + platform) rate × billed minutes. Bolna bills whole 30-second pulses.
- Human cost per answered call = salary × overhead ÷ (days × calls a day × answer rate) + phone line.
- Unanswered calls cost human time. Bolna does not charge for busy or no-answer calls.
- Blended AI cost adds the full human cost for every transferred call.

## What changes the answer

| Case | AI blended | Human | Saving per call | Net a month |
|---|---:|---:|---:|---:|
| Base case | ₹17.85 | ₹33.57 | ₹15.72 | ₹15,21,725 |
| Calls last 3 minutes | ₹23.51 | ₹34.03 | ₹10.52 | ₹10,01,933 |
| 40% need a person | ₹24.57 | ₹33.57 | ₹9.00 | ₹8,50,334 |
| Human callers reach 80% of people | ₹15.40 | ₹21.33 | ₹5.92 | ₹5,42,484 |
| All three together | ₹25.42 | ₹21.79 | ₹-3.63 | ₹-4,13,171 |

The saving depends on short calls and few transfers. If all three cases above happen together, the AI agent costs more than a person. That is why the pilot measures call length and transfer rate.

## Assumptions

| Input | Value | Source | Type |
|---|---:|---|---|
| usd_inr | 92.82 | open.er-api.com, 23 Dec 2026 | sourced |
| ai_usd_per_min_voice | 0.035 | Bolna docs, Standard rate: STT + LLM + TTS bundled. The dashboard shows $0.06 a minute in total for this agent | sourced |
| ai_usd_per_min_phone | 0.005 | Bolna docs, calls in India on Bolna numbers | sourced |
| ai_usd_per_min_platform | 0.02 | Bolna docs | sourced |
| pulse_seconds | 30 | Bolna docs, example pulse | sourced |
| call_seconds | 120 | Replace with the average from Call History | estimate |
| transfer_rate | 0.2 | Share of calls that still need a person | estimate |
| salary_inr_month | 23937 | Jooble, collection executive, India (from a search result; page could not be opened to confirm) | sourced |
| overhead_multiplier | 1.5 | PF, seat, supervisor, software, attrition | estimate |
| working_days | 22 | Standard month | estimate |
| attempts_per_day | 100 | Middle of 80-120 per shift, Outsource Accelerator glossary | sourced |
| connect_rate | 0.5 | Half of dialled calls are answered | estimate |
| monthly_answered_calls | 100000 | Illustrative volume, not a Bajaj Finance figure | estimate |
| setup_inr | 300000 | Integration, testing, security review | estimate |
| run_inr_month | 50000 | Monitoring and prompt upkeep | estimate |

Sources: [Bolna call pricing](https://www.bolna.ai/docs/pricing/call-pricing) · [Jooble salary](https://in.jooble.org/salary/collection-executive) · [Outsource Accelerator, calls per shift](https://www.outsourceaccelerator.com/glossary/collections-agent/)

After live calls, set `call_seconds` to the real average, compare with `cost_breakdown` in Call History, and run `npm run cost` again.
