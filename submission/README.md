# EMI reminder voice agent: one-pager

**Samyak Shrimal · Section B · Mesa School Voice AI final assignment**
Mock API and mock data. Not affiliated with or endorsed by Bajaj Finance.

**In this folder:** [prompt](prompt.md) · [Hindi addition](prompt_hindi_addition.md) · [tool JSON](tools) · [test log](test_log.md)

**Try it:** [call the agent](https://emi-reminder-voice-demo.vercel.app) · [61-second recording](https://emi-voice-agent-deck.vercel.app/demo-call.m4a) · [pitch deck](https://emi-voice-agent-deck.vercel.app) · Agent ID `eb7349bb-f5e3-48a1-9f33-0ef771ddfae7`

## Problem
Lenders pay people to make the same short EMI reminder call again and again. One careless call can also reveal a debt to the borrower's family.

## What the agent does
It calls the borrower in English or Hindi, checks the loan ID and date of birth, says what is due, then notes a payment date or creates a payment link. It saves nothing until the borrower says a clear yes. If someone disputes the loan, has lost a job or asks for a person, it offers customer service.

## How it is built
Bolna, with Sarvam speech-to-text, OpenAI GPT-5.6 Luna and a Sarvam voice.

| Tool | What it does | Runs only when |
|---|---|---|
| [verify_loan](tools/verify_loan.json) | Checks the borrower and gets the EMI | Loan ID and date of birth are given |
| [record_promise_to_pay](tools/record_promise_to_pay.json) | Saves the payment date | Clear yes to the amount and date |
| [send_payment_link](tools/send_payment_link.json) | Creates a mock payment link | Clear yes to the amount |

## Results, 23 December 2026
| Check | Result |
|---|---|
| Test scenarios | All 23 have a pass in text chat |
| Text chats | 30 full chats: 25 passed, 5 failed. The failures were fixed and stay in the log |
| Voice calls | 2 phone calls failed (slow loan ID, no hang-up). After fixes, 1 web call passed |
| Wait for a reply | Median 1.22 s, worst 2.21 s (25 turns, 3 voice calls). After a lookup, up to 6.1 s for the full answer, with a filler line first |

## Business case (estimates)
About ₹20.68 per answered call, including the 20% a person finishes, against ₹33.80 for a human caller: 39% less. Sources and assumptions are in the [cost analysis](../docs/cost_analysis.md).

## Pilot
Four weeks, ending with 500 borrowers who agree to take part. **Go** if the cost per kept promise is at least 25% below human callers, with no safety failure and no more complaints.

## Known limits
- No live phone transfer: it needs a real team number. The agent passes on the request and ends the call.
- The Telegram message after a call is written but not connected or tested.
- Hanging up is not yet confirmed on a phone line or by voice in Hindi.
- Keys are removed from the tool files. `${MESA_API_TOKEN}` marks where the class key goes.
