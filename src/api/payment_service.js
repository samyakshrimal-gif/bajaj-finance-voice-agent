import { ApiError } from '../utils/error_handler.js';
import { checkAmount } from '../validation/input_validation.js';
import { checkPromiseDate } from '../validation/date_validation.js';

// `loan` must be the object verifyLoan returned. `confirmed` must be true only after a clear yes.
function guard(loan, amount, confirmed) {
  if (loan?.verified !== true) throw new ApiError('NOT_VERIFIED');
  if (loan.status === 'paid') throw new ApiError('ALREADY_PAID');
  if (confirmed !== true) throw new ApiError('NOT_CONFIRMED');
  const check = checkAmount(amount, loan.emi_amount_inr);
  if (!check.ok) throw new ApiError('BAD_INPUT', { field: 'amount', message: check.reason });
}

export async function recordPromiseToPay(client, { loan, promisedDate, amount, confirmed }) {
  guard(loan, amount, confirmed);
  const date = checkPromiseDate(promisedDate);
  if (!date.ok) {
    throw new ApiError(date.reason === 'too_far' ? 'DATE_TOO_FAR' : 'BAD_INPUT', { field: 'promised_date' });
  }
  const { body } = await client.post('/bank/promise-to-pay', {
    loan_id: loan.loan_id,
    promised_date: promisedDate,
    amount: String(amount),
  });
  if (body?.recorded !== true || !body.ptp_id) throw new ApiError('UNEXPECTED', { outcomeUnknown: true });
  return body;
}

export async function sendPaymentLink(client, { loan, amount, confirmed }) {
  guard(loan, amount, confirmed);
  const { body } = await client.post('/bank/payment-links', { loan_id: loan.loan_id, amount: String(amount) });
  if (body?.created !== true || !body.link_id) throw new ApiError('UNEXPECTED', { outcomeUnknown: true });
  return body;
}
