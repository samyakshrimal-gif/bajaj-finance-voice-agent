import { ApiError } from '../utils/error_handler.js';
import { checkDob, normaliseLoanId } from '../validation/input_validation.js';

export async function verifyLoan(client, { loanId, dob }) {
  const id = normaliseLoanId(loanId);
  if (!id) throw new ApiError('BAD_INPUT', { field: 'loan_id' });
  if (!checkDob(dob).ok) throw new ApiError('BAD_INPUT', { field: 'dob' });

  const { body } = await client.get('/bank/loans', { loan_id: id, dob });
  if (body?.verified === false) return { verified: false };
  const complete =
    body?.verified === true &&
    body.loan_id &&
    Number.isFinite(body.emi_amount_inr) &&
    body.due_date &&
    ['due', 'overdue', 'paid'].includes(body.status);
  if (!complete) throw new ApiError('UNEXPECTED', { message: 'verify_loan reply is missing fields' });
  return body;
}
