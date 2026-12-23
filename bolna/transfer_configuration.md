# Handing over to a person

**Status: hand-over that ends the call. There is no live transfer**, because no transfer number is set. In the Hindi phone call (T09) the agent did not hang up. After the fix it ended the session itself in chat, in English (T14, T15, T17, T18) and Hindi (T16). **Not repeated on a phone call.**

1. The agent asks: "Shall I pass this to our customer service team and end this call?"
2. The borrower agrees.
3. The agent calls Bolna's `end_call` straight away. It says goodbye and disconnects, so the borrower does not have to hang up. If that fails, 15 seconds of silence ends the call.
4. When the webhook and Telegram are live, the team gets "Borrower needs a person".

The agent never says it is connecting someone or when they will call. Rules: [handover_prompt.md](handover_prompt.md).

| Offer it when | Before verification? |
|---|---|
| Asks for a person | Yes |
| Never took the loan, or disputes a detail | Yes |
| Says already paid, status is due or overdue | After |
| Job loss, illness, death in the family, money trouble | Yes |
| Upset, or wants something the agent cannot do | Yes |
| A tool failed, or they cannot pay by 4 January | Yes |

## Switching on a live transfer
Set `TRANSFER_PHONE_NUMBER` in `.env` (format `+91XXXXXXXXXX`) and run `npm run deploy:agent`. This adds Bolna's Transfer Call tool and removes the hand-over rules. It works only on real phone calls, so test it by phone.
