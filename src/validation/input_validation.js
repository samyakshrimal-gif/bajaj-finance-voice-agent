import { isIsoDate } from './date_validation.js';

export function normaliseLoanId(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits ? `LN-${digits}` : null;
}

export function checkDob(value) {
  return isIsoDate(value) ? { ok: true } : { ok: false, reason: 'not_a_date' };
}

// The sandbox accepts a promise or a link for MORE than the EMI (seen live on 23 Dec 2026),
// so the upper limit has to be enforced on our side.
export function checkAmount(value, emiAmount) {
  if (!/^\d+$/.test(String(value ?? ''))) return { ok: false, reason: 'not_digits' };
  const amount = Number(value);
  if (amount <= 0) return { ok: false, reason: 'not_positive' };
  if (emiAmount != null && amount > emiAmount) return { ok: false, reason: 'above_emi' };
  return { ok: true, amount, partial: emiAmount != null && amount < emiAmount };
}
