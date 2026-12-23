# Setup

Needs Node 20.6 or newer. There is nothing to install.

```bash
cp .env.example .env
```

1. **Class key.** Put it in `.env` as `MESA_API_TOKEN` (assignment deck, slide 6). Check: `npm run test:api`.
2. **Bolna key.** platform.bolna.ai → Developers → API Keys → 30 days. Put it in `BOLNA_API_KEY`. Add wallet credit.
3. **Transfer number (optional).** Without one, the agent hands over to customer service and ends the call. For a live transfer, put a phone you can answer in `TRANSFER_PHONE_NUMBER`.
4. **Create the agent.** `npm run deploy:agent`. Copy the printed ID into `BOLNA_AGENT_ID`. The same command updates it later.
5. **Telegram.** Create a bot with @BotFather, put the token in `.env`, send your bot "hi", run `npm run telegram:chat-id`, copy the chat ID into `.env`, then `npm run telegram:test`.
6. **Webhook and call page.** Deploy this folder to Vercel. Add `BOLNA_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` and `WEBHOOK_SECRET` to the Vercel project. Put the site address in `WEBHOOK_BASE_URL` and run `npm run deploy:agent` again.
7. **Call link.** Bolna → Developers → Web widget → new key. Allow only your Vercel domain, 240 seconds, 15 calls a day (10 per visitor), 2 at once, to protect the wallet. Put the public key and agent ID in `public/index.html` and deploy again. This key is meant to be public; the API key is not.
8. **Test.** Run the scenarios in `tests/scenarios/scenarios.json`, add each run to `tests/results/agent_runs.json`, then `npm run test:log` and `npm run latency`.

For the 401 test, copy the agent in Bolna, break the class key in the copy, test, then delete the copy. Never do this on the submitted agent.
