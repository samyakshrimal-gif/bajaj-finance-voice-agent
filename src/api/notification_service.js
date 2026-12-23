// Post-call Telegram notification. Reads what the sandbox really returned during the call;
// it never trusts what the agent said.

function parseMaybe(value) {
  if (typeof value !== 'string') return value;
  const start = value.indexOf('{');
  if (start === -1) return value;
  try {
    return JSON.parse(value.slice(start, value.lastIndexOf('}') + 1));
  } catch {
    return value;
  }
}

function* objectsIn(value, depth = 0) {
  if (depth > 8) return;
  const v = parseMaybe(value);
  if (Array.isArray(v)) {
    for (const item of v) yield* objectsIn(item, depth + 1);
  } else if (v && typeof v === 'object') {
    yield v;
    for (const item of Object.values(v)) yield* objectsIn(item, depth + 1);
  }
}

const HANDOVER_OFFER = /customer service team and end this call|कस्टमर सर्विस टीम को भेजकर कॉल समाप्त/i;
const YES = /\b(yes|yeah|ok|okay|sure|please)\b|हाँ|हां|जी|ठीक/i;
const NO = /\b(no|not|don't)\b|नहीं|मत/i;

// `bundle` is GET /executions/{id}/debug. Caller speech and model text are skipped, so nobody can
// speak a fake confirmation into a notification.
export function outcomesFromCall(bundle) {
  const trusted = [
    ...(bundle?.logs ?? []).filter(
      (row) => row.type === 'response' && !['llm', 'transcriber', 'synthesizer', 'webhook'].includes(row.component),
    ),
    bundle?.execution?.tool_call_logs ?? [],
  ];
  const promises = new Map();
  const links = new Map();
  let borrower = null;
  for (const obj of objectsIn(trusted)) {
    if (obj.recorded === true && obj.ptp_id) promises.set(obj.ptp_id, obj);
    if (obj.created === true && obj.link_id) links.set(obj.link_id, obj);
    if (obj.verified === true && obj.name) borrower = obj.name;
  }
  // Without a transfer number the agent asks a fixed question, and a yes to it ends the call.
  const rows = bundle?.progression?.transcript ?? [];
  const askedForHuman = rows.some(
    (row, i) =>
      (row.kind === 'function_call' && /transfer_call/.test(row.tool_name ?? '')) ||
      (row.role === 'user' &&
        rows[i - 1]?.role === 'agent' &&
        HANDOVER_OFFER.test(rows[i - 1].text ?? '') &&
        YES.test(row.text ?? '') &&
        !NO.test(row.text ?? '')),
  );
  return { borrower, promises: [...promises.values()], links: [...links.values()], askedForHuman };
}

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const istNow = (at) =>
  `${at.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`;
// First name and initial are enough for the team to recognise the case.
const shortName = (name) => {
  const [first, last] = String(name ?? '').trim().split(/\s+/);
  return first ? `${first}${last ? ` ${last[0]}.` : ''}` : 'Not available';
};

export function buildMessages(outcome, executionId, at = new Date()) {
  const footer = [`Call: ${executionId}`, `Time: ${istNow(at)}`, 'Mock data, Mesa School case study'];
  const who = `Borrower: ${shortName(outcome.borrower)}`;
  const messages = outcome.promises.map((p) =>
    [
      '✅ Promise to pay recorded',
      who,
      `Loan: ${p.loan_id}`,
      `Amount: ${rupees(p.amount_inr)}${p.partial ? ' (partial)' : ''}`,
      `Pay on: ${p.promised_date}`,
      `Confirmation: ${p.ptp_id}`,
      ...footer,
    ].join('\n'),
  );
  for (const l of outcome.links) {
    messages.push(
      [
        '🔗 Payment link created',
        who,
        `Loan: ${l.loan_id}`,
        `Amount: ${rupees(l.amount_inr)}`,
        `Valid till: ${l.expires_on}`,
        `Link ID: ${l.link_id}`,
        ...footer,
      ].join('\n'),
    );
  }
  if (outcome.askedForHuman) messages.push(['🙋 Borrower needs a person', who, ...footer].join('\n'));
  return messages;
}

export async function sendTelegram(
  text,
  { token = process.env.TELEGRAM_BOT_TOKEN, chatId = process.env.TELEGRAM_CHAT_ID, fetchImpl = fetch } = {},
) {
  if (!token || !chatId) return { sent: false, reason: 'not_configured' };
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(8000),
    });
    const body = await res.json();
    return body.ok === true
      ? { sent: true, messageId: body.result.message_id }
      : { sent: false, reason: body.description ?? `http_${res.status}` };
  } catch (error) {
    // The error text can contain the bot URL, so only its type is passed on.
    return { sent: false, reason: error.name };
  }
}
