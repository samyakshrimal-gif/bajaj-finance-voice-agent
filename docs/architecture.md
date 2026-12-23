# Architecture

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

## Who does what

| Part | Job |
|---|---|
| Prompt (`bolna/agent_system_prompt.md`) | Order of the call, privacy rules, read-back, tone, handoff |
| Bolna tools (`bolna/tools/`) | Call the sandbox directly during the call |
| Mesa sandbox | The only source of names, amounts, dates and confirmation IDs. It also refuses wrong dates and paid loans |
| Webhook (`api/bolna-webhook.js`) | After the call, reads what the tools really returned and sends Telegram |
| `src/` | Shared by the webhook and tests. It is **not** in the live call path |

## Choices

- **Bolna calls the sandbox directly.** Our own server in the middle would add delay and one more thing that can fail.
- **The notification runs after the call.** It cannot slow the conversation, and it is built from API results, so the agent cannot announce a promise that was not saved.
- **One voice for both languages.** The borrower hears the same person after switching to Hindi.
- **Limit to know:** the read-back and "clear yes" rule is held by the prompt and tool descriptions, not by code. The sandbox cannot tell if the borrower said yes. This is why it is tested in T01, T12 and T19 and is a stop rule in the pilot.
