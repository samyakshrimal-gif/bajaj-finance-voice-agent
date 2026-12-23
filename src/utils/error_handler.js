// One place that turns every sandbox outcome into: what kind it is, and what may happen next.
export class ApiError extends Error {
  constructor(kind, { status = null, message = '', field = null, latestDate = null, outcomeUnknown = false } = {}) {
    super(message || kind);
    Object.assign(this, { name: 'ApiError', kind, status, field, latestDate, outcomeUnknown });
  }
}

const FAILURE_LINES = {
  verify_loan:
    "I'm sorry, I'm unable to access the loan details right now. I don't want to give you incorrect information. Would you like me to connect you with a customer support representative?",
  record_promise_to_pay:
    "I'm sorry, I couldn't record that payment commitment. I haven't saved it. Let me connect you with our support team for assistance.",
  send_payment_link:
    "I'm sorry, I couldn't generate the payment link. No payment link has been confirmed. Would you like me to connect you with customer support?",
};

export function classify(status, body) {
  const info = {
    status,
    message: body?.message ?? '',
    field: body?.field ?? null,
    latestDate: body?.latest_date ?? null,
  };
  if (status === 401) return new ApiError('AUTH', info);
  if (status === 404) return new ApiError(body?.error === 'LOAN_NOT_FOUND' ? 'LOAN_NOT_FOUND' : 'WRONG_URL', info);
  if (status === 409 && body?.error === 'LOAN_NOT_DUE') return new ApiError('ALREADY_PAID', info);
  if (status === 409 && body?.error === 'PTP_DATE_TOO_FAR') return new ApiError('DATE_TOO_FAR', info);
  if (status === 422) return new ApiError('BAD_INPUT', info);
  if (status === 503) return new ApiError('UNAVAILABLE', info);
  return new ApiError('UNEXPECTED', { ...info, outcomeUnknown: status >= 500 });
}

// The next safe step. "ask_again" needs new input from the borrower; nothing is ever re-sent as is.
export function nextStep(tool, error) {
  switch (error.kind) {
    case 'LOAN_NOT_FOUND':
      return { action: 'ask_again', about: 'loan_id' };
    case 'DATE_TOO_FAR':
      return { action: 'ask_again', about: 'promised_date', latestDate: error.latestDate };
    case 'BAD_INPUT':
      return { action: 'ask_again', about: error.field };
    case 'ALREADY_PAID':
      return { action: 'thank_and_end' };
    default:
      return { action: 'offer_human', say: FAILURE_LINES[tool] };
  }
}
