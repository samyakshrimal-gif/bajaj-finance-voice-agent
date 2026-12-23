# Pitch deck: 10 slides

For the head of customer support. Order follows the assignment. Finished deck: https://emi-voice-agent-deck.vercel.app

**1. EMI reminders that listen**
Bajaj Finance · outbound EMI reminder voice agent · [your name, section] · Mesa School case study, mock data, not affiliated.

**2. Most reminder calls are the same call**
- About 128.9 million customers at 30 September 2026 (sourced).
- A person makes about 80 to 120 calls a shift (sourced), and many go unanswered.
- Cost today: about ₹34 per answered call (estimate, slide 8).
- One careless call can reveal a debt to a family member.

**3. Why voice AI, why now**
- Same rules on every call, English and Hindi, at any volume.
- New RBI recovery-call rules start 1 January 2027: set hours, recording, no harassment. An agent can follow them every time and leave a record.
- People keep the hard calls: disputes and hardship.

**4. Live demo**
[Call page](https://emi-reminder-voice-demo.vercel.app) · [60-second recording](https://emi-voice-agent-deck.vercel.app/demo-call.m4a). Show: verify → 12,450 due 28 December → date → read-back → yes → the agent hangs up.

**5. Call flow**
One diagram: greet → verify → status → pay later or pay now → read-back → yes → done. Three edges: not the borrower, "make it the 30th", job loss.

**6. Under the hood**
Sarvam speech-to-text → GPT-5.6 Luna → Sarvam voice, on Bolna. Three sandbox tools, customer service hand-over that ends the call (live transfer needs a number). Backup models for all but the voice.

**7. Proof**
- Agent tests: all 23 scenarios have a pass; 30 full text chats, 25 passed and 5 failed before fixes (kept in the log); 2 phone calls, both right outcome but logged as failed; then 1 web voice call passed after the fixes.
- Failure and fix to show: GPT-5.4 mini checked the loan before hearing any details. Changing to GPT-5.6 Luna stopped it.
- Latency: median 1.22 s, worst 2.21 s (25 turns, 3 voice calls).
- Sandbox checks: 21 of 21 live.
- Found: the sandbox accepts more than the EMI; our agent does not.

**8. It costs about 39% less**
- AI ₹20.68 per answered call, including the 20% a person finishes. Human ₹33.80. Saving 39% (estimates and list prices).
- At 1 lakh answered calls: about ₹12.6 lakh a month. Break-even at 3,812 calls.
- Honest limit: long calls, many transfers and high answer rates together remove the saving.

**9. Three risks, three guards**
Wrong person hears the debt → verify first, stop after two failures. Action without a yes → read-back, API result only. Pressure on someone in hardship → no penalty talk, customer service offered at once.

**10. A four-week pilot**
50 test callers, then 500 borrowers who agreed. Deciding number: cost per kept promise, at least 25% below human callers. One safety failure stops it. **Ask:** 500 consented borrowers, one support lead, a test connection to the loan system.

## Sources
[Customers, Q2 FY27](https://choiceindia.com/news/bajaj-finance-q2-fy27-business-growth) · [RBI directions](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13672) · [Bolna pricing](https://www.bolna.ai/docs/pricing/call-pricing) · cost inputs in `docs/cost_assumptions.json`
