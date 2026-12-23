# Submission checklist

Status on 23 December 2026. A box is ticked only when there is proof.

**Built and checked**
- [x] Three tools match the assignment: class key, URL, parameters, filler line, failure line (`npm test`)
- [x] Sandbox answers as documented: 21 of 21 live checks
- [x] Error handling, guards and notification code: 46 of 46 tests, mocked replies
- [x] 23 conversation scenarios written
- [x] Architecture, README, privacy, pilot plan, cost model, deck outline
- [x] No secrets in the files (`npm run scan:secrets`)

**Needs the live agent**
- [x] Agent created on Bolna; Agent ID: `eb7349bb-f5e3-48a1-9f33-0ef771ddfae7`
- [x] Web-call page live without a login: https://emi-reminder-voice-demo.vercel.app
- [x] Eval set page live without a login: https://emi-voice-agent-evals.vercel.app
- [ ] One real call made through that page
- [x] Customer service hand-over tested in chat: offer, yes, closing line
- [x] Hand-over ends the session by itself in chat (`end_call` in Bolna's log)
- [x] The same hang-up seen on a voice call in the browser
- [ ] The same hang-up seen on a phone call
- [ ] Bolna's Transfer Call tool, which the assignment asks for: **not active**, no number by choice
- [ ] Telegram message received after a real promise
- [x] 10 or more agent tests logged with pass or fail: 30 full chats (25 pass, 5 fail; all 23 scenarios have a pass) and 2 phone calls (2 fail: slow loan ID, no automatic hang-up), then 1 web voice call (pass, both fixed)
- [x] T09 checked on a Hindi call: customer service offered correctly
- [ ] T07 fix checked on a call
- [x] English call and Hindi call tested by voice
- [x] Median and worst latency measured, 3 voice calls
- [ ] Real average call length put in the cost model
- [x] [60-second recording](https://emi-voice-agent-deck.vercel.app/demo-call.m4a) of one full call, cut from 93 s
- [x] [10 slides](https://emi-voice-agent-deck.vercel.app) made in the order the brief asks for
- [x] Deck: recording link on slide 4
- [ ] Repository or Drive folder opens for the grader

**Submission sheet, by you**
- [ ] Name, section, roll number, use case, Agent ID, Bolna key (30 days, sheet only), call link, deck link, folder link
- [ ] After grading: delete the Bolna key
