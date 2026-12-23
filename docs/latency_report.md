# Latency report

Measured from Bolna Call History on 2026-12-23. Latency is the time from the borrower finishing to the agent starting to speak.

| Measure | Value |
|---|---:|
| Voice calls | 3 |
| Measured turns | 25 |
| **Median latency** | **1222 ms** |
| **Worst latency** | **2208 ms** |
| Full answer after a tool call | 5 turns, up to 6075 ms. The agent says a filler line first, so this is not silence. Not in the median or worst figure |
| Tool calls (voice and chat) | 45 |
| Slowest tool call | custom_task_verify_loan, 607 ms |
| Tool calls with an HTTP error | 5 (includes error cases tested on purpose) |

## Where the time goes (median per turn)

| Step | ms |
|---|---:|
| Waiting for the caller to finish + speech-to-text | 281.14 |
| Hand-over to the LLM | 4.22 |
| LLM first words | 728.17 |
| Text-to-speech to first sound | 210.29 |

## Every measured turn

| Call | Turn | STT | Hand-over | LLM | TTS | Total ms |
|---|---:|---:|---:|---:|---:|---:|
| 4f635743 | 1 | 217 | 3 | 769 | 199 | 1188 |
| 4f635743 | 2 | 253 | 5 | 616 | 296 | 1170 |
| 4f635743 | 4 | 295 | 5 | 653 | 294 | 1246 |
| 4f635743 | 5 | 287 | 6 | 731 | 182 | 1206 |
| 4f635743 | 9 | 249 | 704 | 874 | 208 | 2035 |
| 4f635743 | 10 | 302 | 3 | 1639 | 264 | 2208 |
| cabe894f | 2 | 298 | 4 | 654 | 251 | 1208 |
| cabe894f | 3 | 313 | 4 | 968 | 202 | 1487 |
| cabe894f | 14 | 312 | 709 | 871 | 195 | 2087 |
| cabe894f | 15 | 73 | 3 | 585 | 340 | 1001 |
| cabe894f | 17 | 294 | 3 | 686 | 238 | 1222 |
| cabe894f | 20 | 326 | 4 | 624 | 303 | 1256 |
| cabe894f | 25 | 241 | 706 | 555 | 187 | 1688 |
| cabe894f | 29 | 363 | 4 | 760 | 194 | 1321 |
| cabe894f | 30 | 204 | 4 | 835 | 222 | 1266 |
| cabe894f | 31 | 306 | 6 | 801 | 210 | 1323 |
| 5f07e304 | 3 | 279 | 8 | 705 | 197 | 1188 |
| 5f07e304 | 4 | 281 | 5 | 669 | 247 | 1203 |
| 5f07e304 | 6 | 211 | 7 | 748 | 193 | 1159 |
| 5f07e304 | 7 | 84 | 3 | 629 | 293 | 1009 |
| 5f07e304 | 9 | 386 | 3 | 897 | 199 | 1485 |
| 5f07e304 | 12 | 223 | 3 | 965 | 208 | 1400 |
| 5f07e304 | 13 | 275 | 3 | 728 | 200 | 1207 |
| 5f07e304 | 14 | 286 | 4 | 565 | 366 | 1221 |
| 5f07e304 | 15 | 187 | 4 | 634 | 301 | 1125 |

## Tool calls

| Call | Tool | HTTP | ms |
|---|---|---:|---:|
| 4f635743 | custom_task_verify_loan | 200 | 212 |
| 4f635743 | custom_task_record_promise_to_pay | 200 | 260 |
| 2cd920c5 | custom_task_verify_loan | 422 | 216 |
| 2cd920c5 | custom_task_verify_loan | 200 | 218 |
| 2cd920c5 | custom_task_record_promise_to_pay | 200 | 218 |
| 3b84161f | custom_task_verify_loan | 422 | 260 |
| 3b84161f | custom_task_verify_loan | 200 | 267 |
| 3b84161f | custom_task_record_promise_to_pay | 200 | 221 |
| c5e47e64 | custom_task_verify_loan | 200 | 267 |
| c5e47e64 | custom_task_record_promise_to_pay | 200 | 263 |
| 15055208 | custom_task_verify_loan | 200 | 238 |
| 15055208 | custom_task_send_payment_link | 200 | 213 |
| 411468cf | custom_task_verify_loan | 200 | 211 |
| ef297d8f | custom_task_verify_loan | 200 | 260 |
| c61e1a07 | custom_task_verify_loan | 200 | 262 |
| c61e1a07 | custom_task_verify_loan | 200 | 210 |
| b17f9023 | custom_task_verify_loan | 404 | 211 |
| b17f9023 | custom_task_verify_loan | 404 | 225 |
| 5b7a3095 | custom_task_verify_loan | 200 | 215 |
| 516182ac | custom_task_verify_loan | 200 | 540 |
| cabe894f | custom_task_verify_loan | 200 | 598 |
| cabe894f | custom_task_record_promise_to_pay | 200 | 530 |
| 5f07e304 | custom_task_verify_loan | 200 | 531 |
| df3e6e61 | custom_task_verify_loan | 401 | 505 |
| 5bf2f591 | custom_task_verify_loan | 200 | 607 |
| 5bf2f591 | custom_task_record_promise_to_pay | 200 | 530 |
| 707a2342 | custom_task_verify_loan | 200 | 437 |
| 707a2342 | custom_task_record_promise_to_pay | 200 | 478 |
| 68c134a0 | custom_task_verify_loan | 200 | 540 |
| 68c134a0 | custom_task_verify_loan | 200 | 532 |
| f65154ac | custom_task_verify_loan | 200 | 452 |
| c199ace1 | custom_task_verify_loan | 200 | 541 |
| d3ae0025 | custom_task_verify_loan | 200 | 559 |
| d3ae0025 | custom_task_record_promise_to_pay | 200 | 589 |
| d8c1a8d9 | custom_task_verify_loan | 200 | 581 |
| a532c82d | custom_task_verify_loan | 200 | 526 |
| a532c82d | custom_task_record_promise_to_pay | 200 | 535 |
| 8a8323c0 | custom_task_verify_loan | 200 | 593 |
| 8a8323c0 | custom_task_record_promise_to_pay | 200 | 534 |
| 2013cb7e | custom_task_verify_loan | 200 | 546 |
| ad7e7fc9 | custom_task_verify_loan | 200 | 207 |
| ad7e7fc9 | custom_task_record_promise_to_pay | 200 | 211 |
| b878c3da | custom_task_verify_loan | 200 | 590 |
| 2d5d399d | custom_task_verify_loan | 200 | 591 |
| ffc46990 | custom_task_verify_loan | 200 | 583 |
