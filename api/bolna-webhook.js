// Vercel function. Bolna calls it when a call's status changes; it sends the Telegram message.
import { timingSafeEqual } from 'node:crypto';
import { createBolnaClient } from '../src/api/bolna_client.js';
import { buildMessages, outcomesFromCall, sendTelegram } from '../src/api/notification_service.js';
import { log } from '../src/utils/logger.js';

// Best effort: a warm instance ignores a repeated delivery for the same call.
const handled = new Set();

function secretMatches(given, expected) {
  const a = Buffer.from(String(given ?? ''));
  const b = Buffer.from(String(expected ?? ''));
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

export function createHandler({ getBundle, send = sendTelegram, env = process.env } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    if (!secretMatches(req.query?.key, env.WEBHOOK_SECRET)) return res.status(401).json({ error: 'unauthorised' });

    const { id, status } = req.body ?? {};
    if (status !== 'completed') return res.status(200).json({ ignored: status ?? 'no status' });
    if (!/^[\w-]{8,64}$/.test(id ?? '')) return res.status(400).json({ error: 'bad execution id' });
    if (handled.has(id)) return res.status(200).json({ ignored: 'already handled' });
    handled.add(id);

    try {
      // Only the id is taken from the request. The facts come from Bolna, using our own key.
      const bundle = await (getBundle ?? ((x) => createBolnaClient()('GET', `/executions/${x}/debug`)))(id);
      const messages = buildMessages(outcomesFromCall(bundle), id);
      const results = [];
      for (const text of messages) results.push(await send(text));
      const failed = results.filter((r) => !r.sent);
      // Nothing went out: let a later delivery try again. After a partial send, do not repeat it.
      if (failed.length && failed.length === results.length) handled.delete(id);
      log(failed.length ? 'error' : 'info', 'notification', { id, sent: results.length - failed.length, failed });
      return res.status(failed.length ? 502 : 200).json({ sent: results.length - failed.length, failed: failed.length });
    } catch (error) {
      handled.delete(id);
      log('error', 'webhook_failed', { id, message: error.message });
      return res.status(502).json({ error: 'could not process call' });
    }
  };
}

export default createHandler();
