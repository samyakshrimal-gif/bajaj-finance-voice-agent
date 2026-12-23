# Sandbox API and error handling

Base URL `https://api-production-ace1b4c4.up.railway.app/v1`. Every call sends `Authorization: Bearer <class key>`. GET uses query parameters, POST uses a JSON body. All results below were seen live on 23 December 2026 unless marked.

| Tool | Request | Parameters | Success means |
|---|---|---|---|
| `verify_loan` | GET `/bank/loans` | `loan_id`, `dob` | `verified: true` |
| `record_promise_to_pay` | POST `/bank/promise-to-pay` | `loan_id`, `promised_date`, `amount` | `recorded: true` and `ptp_id` |
| `send_payment_link` | POST `/bank/payment-links` | `loan_id`, `amount` | `created: true` and `link_id` |

## What the agent does with each error

| Reply | Meaning | Agent |
|---|---|---|
| 200, `verified: false` | Wrong date of birth | Asks once more, then stops and offers a person |
| 401 | Wrong class key | Failure line, offers a person |
| 404 `LOAN_NOT_FOUND` | No such loan | Asks for the loan ID slowly, once more |
| 409 `LOAN_NOT_DUE` | Already paid | Thanks the borrower, asks for nothing |
| 409 `PTP_DATE_TOO_FAR` | After 4 January | Asks if they can pay by 4 January |
| 422 | Bad value; `field` names it | Asks for that value again |
| 503, 500, timeout, empty or broken reply | Not available (not seen live; mocked tests only) | Failure line, offers a person |

A write is never sent twice after a failure. After a timeout we do not know if it was saved, so a person must check.

## Found while testing

1. **The sandbox accepts more than the EMI.** It recorded 20,000 on a 12,450 EMI, and made a 50,000 link. The prompt, the tool descriptions and `src/validation/` limit it to the EMI.
2. **Loan IDs are flexible.** `300301`, `LN300301` and `3 0 0 3 0 1` all work, so the agent sends what it heard.
3. **There is no notification endpoint.** The API's own specification (`/openapi.json`) lists only three bank routes and `/health`. Telegram is used directly instead.
4. **The payment-link reply does not say the link was delivered**, so the agent never claims an SMS, WhatsApp or email.
