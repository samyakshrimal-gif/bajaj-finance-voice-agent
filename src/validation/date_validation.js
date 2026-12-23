export const PTP_FIRST_DATE = '2026-12-23';
export const PTP_LAST_DATE = '2027-01-04';

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// ISO dates compare correctly as strings, so no time zone can shift the result.
export function checkPromiseDate(value, today = PTP_FIRST_DATE) {
  if (!isIsoDate(value)) return { ok: false, reason: 'not_a_date' };
  if (value < today) return { ok: false, reason: 'in_the_past' };
  if (value > PTP_LAST_DATE) return { ok: false, reason: 'too_far' };
  return { ok: true };
}
