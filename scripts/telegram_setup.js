// Shows the chat ID after you message your bot; --send-test sends one clearly marked test message.
import { sendTelegram } from '../src/api/notification_service.js';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in .env');
  process.exit(1);
}
if (process.argv.includes('--send-test')) {
  const result = await sendTelegram('🧪 TEST from the EMI reminder agent project. No real promise was recorded.');
  console.log(result.sent ? `Sent, message ${result.messageId}` : `Not sent: ${result.reason}`);
  process.exitCode = result.sent ? 0 : 1;
} else {
  const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
  const body = await res.json();
  const ids = new Set((body.result ?? []).map((u) => u.message?.chat?.id).filter(Boolean));
  console.log(ids.size ? `TELEGRAM_CHAT_ID=${[...ids].join(' or ')}` : 'No message yet. Send "hi" to your bot, then run this again.');
}
