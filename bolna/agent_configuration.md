# Agent configuration

`agent_config.json` holds every setting. `npm run deploy:agent` sends it with the prompts and tools.

| Setting | Value | Why |
|---|---|---|
| Speech-to-text | Sarvam `saaras:v4`, backup Deepgram `nova-3` | Built for Indian accents and mixed Hindi-English; accepts keywords |
| LLM | GPT-5.6 Luna, no extra reasoning, backup Azure GPT-5.4 mini | GPT-5.4 mini called `verify_loan` with empty values in two tests, against the prompt. GPT-4.1 mini stops working on Bolna on 31 December 2026. GPT-5 models only accept temperature 1 |
| Text-to-speech | Sarvam `bulbul:v3`, voice Ritu | One voice speaks both languages |
| Languages | English first, Hindi; Bolna switches by itself | Bolna advises against switching rules in the prompt |
| Endpointing | 700 ms | Raised from 400 after the first voice call, where the agent cut in between loan ID digits. Lower is faster but cuts them off |
| Interruption | 2 words | A cough or "hmm" does not stop the agent |
| Silence | Checks at 8 s, ends at 15 s | Backup in case the agent does not hang up itself |
| Hang-up | `end_call` by the agent; speech cannot cancel it | In two calls the agent said goodbye but waited for the borrower to hang up |
| Longest call | 7 minutes | Limits cost |
| Calling hours | 08:00 to 19:00, borrower's time | RBI rule from 1 January 2027 |

The model was chosen from chat tests. Voice and timing values are not yet tuned on real calls.

## Add the tools by hand instead

1. Agent Studio → your agent → **Tools** → **Write manually**.
2. Paste one file from `tools/` (not `transfer_call.json`; see [transfer_configuration.md](transfer_configuration.md)).
3. Replace `${MESA_API_TOKEN}` with the class key, in Bolna only. Keep the word `Bearer` before it.
4. Do not change `"key": "custom_task"`. Save. Repeat for the other two, then click **Save agent**.
