# EMI reminder voice agent

An AI agent that calls borrowers about their EMI, in English and Hindi. It checks who they are, says what is due, then notes a payment date or creates a payment link. It hands difficult calls to a person.

> Mesa School Voice AI final assignment. Mock API and mock data. **Not affiliated with or endorsed by Bajaj Finance.**

| | |
|---|---|
| Live call link | https://emi-reminder-voice-demo.vercel.app |
| Demo recording | https://emi-voice-agent-deck.vercel.app/demo-call.m4a (61 s, cut from a 93 s call: pauses shortened, two repeated details removed) |
| Submission folder | [One-pager, prompt, tool JSON, test log](submission) |
| Eval set | https://emi-voice-agent-evals.vercel.app |
| Repository | https://github.com/samyakshrimal-gif/bajaj-finance-voice-agent |
| Bolna Agent ID | `eb7349bb-f5e3-48a1-9f33-0ef771ddfae7` |
| Agent conversation tests | All 23 scenarios have a pass in text chat. 30 full text chats (25 passed, 5 failed) and 2 phone calls, English and Hindi. The failures were in 4 scenarios, and all 4 passed after fixes. Both phone calls reached the right outcome but are logged as failed: slow loan ID capture, and no automatic hang-up. After both were changed, a 93-second voice call in the browser passed with both working. Not yet repeated on a phone call or by voice in Hindi. |
| Live sandbox checks | 21 of 21 passed, 23 December 2026 |
| Code tests (mocked) | 46 of 46 passed |
| Latency | 3 voice calls, 25 turns: median 1,222 ms, worst 2,208 ms. Five answers after a tool call took up to 6.1 s, after a filler line |

## The problem

Lenders make a very large number of short, similar reminder calls each month. People doing this work are costly, tone varies, and one careless call can reveal a debt to a family member.

## What it does

- Verifies with loan ID and date of birth before saying anything about the loan
- Notes a promise to pay, full or partial, from 23 December 2026 to 4 January 2027
- Creates a payment link and says when it expires, without reading it out
- Reads back every action and waits for a clear yes
- Thanks people who have paid and asks for nothing
- Offers customer service for hardship, a dispute, or when asked; after a yes it hands over and ends the call. **This is not a live transfer:** no number is connected
- Sends the team a Telegram message after the call

## How it works

```mermaid
flowchart TD
  C([Borrower: phone or web call]) <--> B[Bolna voice agent]
  subgraph Bolna
    B --> STT[Speech-to-text<br/>Sarvam saaras:v4<br/>backup Deepgram nova-3]
    STT --> LLM[LLM<br/>GPT-5.6 Luna<br/>backup Azure GPT-5.4 mini]
    P[System prompt<br/>state and business rules] --> LLM
    LLM --> TTS[Text-to-speech<br/>Sarvam bulbul:v3, Ritu]
    TTS --> B
  end
  LLM -- verify_loan GET --> API[(Mesa Sandbox API)]
  LLM -- record_promise_to_pay POST --> API
  LLM -- send_payment_link POST --> API
  API -- JSON result --> LLM
  LLM -- borrower agrees --> H([Customer service hand-over<br/>call ends, no live transfer])
  B -. call completed webhook .-> W[Vercel function<br/>api/bolna-webhook.js]
  W -- reads real tool results --> B
  W -- Telegram Bot API --> T([Collections team chat])
  B -. Call History .-> L[Latency report and test log]
```

More: [architecture](docs/architecture.md)

## Conversation

Greet → is this the borrower? → loan ID and date of birth → `verify_loan` → amount and due date, then:

| Path | What happens |
|---|---|
| Pay later | Date and amount → read-back → clear yes → `record_promise_to_pay` |
| Pay now | Confirm amount → clear yes → `send_payment_link` → expiry date |
| Already paid | Thanks, end |
| Not the borrower | Nothing shared, call-back time, end |
| Two failed checks | Stop, offer a person |
| Hardship, dispute, wants a person | Offer → yes → hand over to customer service, end |

Rules: [English prompt](bolna/agent_system_prompt.md) · [Hindi additions](bolna/agent_system_prompt_hi.md)

## Tools

| Tool | Request | Called when |
|---|---|---|
| [verify_loan](bolna/tools/verify_loan.json) | GET `/bank/loans` | Loan ID and date of birth are both given |
| [record_promise_to_pay](bolna/tools/record_promise_to_pay.json) | POST `/bank/promise-to-pay` | After a clear yes to the read-back |
| [send_payment_link](bolna/tools/send_payment_link.json) | POST `/bank/payment-links` | After a clear yes to the amount |
| [transfer_call](bolna/tools/transfer_call.json) | Bolna built-in | **Not active.** Switches on when a transfer number is set |

Each has a filler line in both languages and a failure line. Settings: [agent configuration](bolna/agent_configuration.md) · [transfer](bolna/transfer_configuration.md) · [API and errors](docs/api_documentation.md)

## Notification

The sandbox has **no notification endpoint** (checked in its own specification). So after each call Bolna calls [our webhook](api/bolna-webhook.js), which reads the real tool results and sends Telegram through its official API. No saved promise means no promise message. The code is tested with mocked replies; no real message has been sent yet.

## Testing

| Layer | Run | What it proves |
|---|---|---|
| Agent conversations | Bolna chat, web call, phone | Real behaviour. Chat and phone so far |
| Live sandbox | `npm run test:api` | The API answers as we expect |
| Code | `npm test` | Guards and failures, with mocked replies |

Results: [test log](tests/test_log.md)

## Speed, cost, risk, pilot

- **Latency:** [report](docs/latency_report.md)
- **Cost:** about ₹20.68 per answered call including human help, against ₹33.80 for a person. List prices plus marked estimates: [cost analysis](docs/cost_analysis.md)
- **Privacy:** Bolna shows India routing for this agent; other providers are not confirmed: [privacy and risks](docs/privacy_and_risks.md)
- **Pilot:** four weeks, stopped by any safety failure: [pilot plan](docs/pilot_plan.md)

## Set up

[Setup guide](docs/setup_guide.md), then the [submission checklist](docs/submission_checklist.md). Deck: [10 slides](https://emi-voice-agent-deck.vercel.app), [outline](pitch/presentation_outline.md)

```bash
npm test
```

Keys go in `.env`, which git ignores. Run `npm run scan:secrets` before every push.
