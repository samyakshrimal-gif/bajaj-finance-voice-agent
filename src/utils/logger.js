// Structured logs with personal data and secrets removed.
const SECRET_KEYS = /token|authorization|api[_-]?key|secret|password/i;
const PII_KEYS = /^(dob|date_of_birth|name|phone|to_number|from_number|user_number|url)$/i;

export function redact(value, key = '') {
  if (value == null) return value;
  if (SECRET_KEYS.test(key)) return '[secret]';
  if (PII_KEYS.test(key)) return '[redacted]';
  if (Array.isArray(value)) return value.map((v) => redact(v));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redact(v, k)]));
  }
  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+[^\s"']+/gi, 'Bearer [secret]')
      .replace(/bot\d+:[\w-]+/g, 'bot[secret]')
      .replace(/(?<=dob=)[^&\s]+/gi, '[redacted]');
  }
  return value;
}

export function log(level, event, data = {}) {
  const line = JSON.stringify({ at: new Date().toISOString(), level, event, ...redact(data) });
  (level === 'error' ? console.error : console.log)(line);
}
