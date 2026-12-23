# Privacy and risks

Mock data only. This page says what is confirmed and what must still be asked before real borrowers are called.

## Where data goes

| Data | Goes to | In India? | Status |
|---|---|---|---|
| Audio, recording, transcript | Bolna | Bolna offers an India region (AWS Mumbai) or US. Data stays in the region that ran the call | Bolna's dashboard shows "India routing" for this agent (23 December 2026) |
| Speech and text | Sarvam, OpenAI; backups Deepgram, Azure | Bolna routes to India endpoints "where available" | **Not confirmed for each provider** |
| Loan ID, date of birth, amounts | Mesa sandbox on Railway | Unknown | **Not confirmed** |
| Promise details | Telegram | Assume outside India | Fine for mock data. Use an approved internal channel for real borrowers |
| Webhook processing | Vercel function | Region is a setting | Set and confirm before real use |

Bolna's docs do not state how long recordings are kept; they say to ask support.

## What we do about it

- No loan detail before verification, and none to family members.
- The agent never repeats a date of birth and never asks for an OTP, PIN or card number.
- The Telegram message has a short name, loan ID, amount and date. No date of birth, phone number or payment link.
- Logs remove names, dates of birth, phone numbers and keys (`src/utils/logger.js`).
- Keys stay in `.env` and in Bolna. `npm run scan:secrets` checks every file before a push.
- The webhook needs a secret, takes only the call ID from the request, and reads the facts from Bolna with our own key.

**Limit:** loan ID and date of birth are weak proof of identity, because family members may know both. Real use should add a one-time code or call only the registered number.

## Rules for real calls

[RBI's 2026 amendment for NBFCs](https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=13672) starts on **1 January 2027**. A lawyer must confirm how it applies to an AI caller.

| RBI rule | In this build |
|---|---|
| Contact only 08:00 to 19:00 unless the borrower agrees otherwise | Bolna calling hours set |
| Record calls, keep for six months, tell the borrower | Opening line says the call is recorded. **Six-month storage not built** |
| Log the time and number of calls | Bolna Call History |
| Avoid calls during bereavement or medical emergencies | Agent stops asking and offers customer service |
| Respect a request not to call at a certain time | Asked and noted in the transcript. **No automatic scheduling** |

India's DPDP Act also needs a clear purpose, a lawful basis, and deletion on request.

## Top risks

| Risk | Guard | Proof |
|---|---|---|
| Loan details told to the wrong person | Verify first; stop after two failures; nothing to family | T05, T06, T07, T20 |
| A promise saved without a clear yes, or an invented result | Read-back; only `recorded: true` counts; writes never repeated | T01, T12, T19, T17 |
| Pressure on someone in hardship | No penalty talk; customer service offered at once | T03, T13 |
| Provider or API failure | Backup models set; failure lines; no blind retry | T17, mocked tests |
