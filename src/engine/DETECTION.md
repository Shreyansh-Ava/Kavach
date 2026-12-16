# How the detection works

1. **Phrase rules and coded rules** (`rules.json`, `coded.ts`): the first version. Unchanged.
2. **Scam parts** (`parts.ts`, `parts` in `rules.json`): finds who they claim to be, what they ask and how they push, in English, Hinglish and Hindi. A parts rule fires only when all its parts are in one message.
3. **Small wording model** (`model/`): 16,384 weights, 22 KB, runs on the phone. It learned from example messages how scams are worded. It speaks only when a message wants something from the user, and it can lift a quiet case to "Not sure" (score 50). It is never mixed into the sum, so **Danger always needs a rule**. Data and licences: `model/DATA.md`.

## When the words are new

Scammers can change their words, but they still need the user to do something. So if a message makes **any request** about money, an account, a code, the police, a bill or a parcel, Kavach asks "Do you know this person?" even when no scam is recognised. "No" or "Not sure" gives at least Not sure. The words are in `topics` and `requests` in `rules.json`.

We set aside 40 reworded scams and 40 everyday messages (`model/reworded_test.json`) before making this change, then ran them once on the finished code:

| | Before | After |
|---|---|---|
| Scams: Danger or Not sure | 3 | 23 |
| Scams: asks who sent it | 7 | 9 |
| Scams: no reaction | 30 | 8 |
| Everyday messages: Danger or Not sure | 1 | 0 |
| Everyday messages: asks who sent it | 1 | 2 |

The same author (an AI assistant) wrote this test and the new training sentences, so real scams may do worse. Only 1 of the 40 reached Danger. On 903 genuine personal texts used for tuning, the question now appears on 3%, up from 1%.

## When the letters are disguised

`cleanText` in `text.ts` puts disguised words back together before any check: "R E F U N D" becomes "REFUND" and "acc0unt bl0cked" becomes "account blocked". Links, UPI IDs and amounts stay as they are. We compared 6,869 tuning texts before and after: two changed, both spam that moved up to Danger. Spaced words with only one space between them ("s c a n t h e q r") are still missed.

## Who gets the money

`payee.ts` compares the story with the payee. All of these give "Not sure" on their own, because an honest shop can also use a personal QR.

| Check | Example |
|---|---|
| Name mismatch | The message says Flipkart, the money goes to Ramesh K |
| Look-alike company | `amaz0n`, `flipkrt` |
| Payment note | "KYC verification", "refund processing" |

Limits: anyone can type "Flipkart" as the name in a QR, so a matching name proves nothing. Paying a delivery person for a Swiggy order also gives "Not sure". Added after the final test below, so its numbers do not include these checks.

## Risky asks and ordinary asks

| Risky (counts) | Ordinary (removed before we look) |
|---|---|
| Unknown link, mobile number, code or bank details, app, scan / approve / PIN | Official app, Play Store, branch or counter, 1800 / 1600 / 1930 numbers, code for a delivery agent, links on `.bank.in`, `.gov.in`, `.nic.in` or a listed website |

An ordinary ask never lowers the score. It just does not count as a risky one.

## Final test set

Fixed at 14:07 on 16 Dec 2026, before any of this code was written. The code was frozen, then the test was run once. Nothing in the code, the weights or the cut-off changed between freezing and that run. Later, we added the payee checks above and more wordings for "you will get money", secrecy, ride codes and bank transfer alerts, and retrained the model with more sentences. The numbers below are from before those changes.

- 767 messages: 104 scams, 663 genuine (183 of them adverts and notices). Sources: `model/DATA.md`.
- Near-copies of anything in the tuning or training data were removed first.
- SHA-256: `4f173a1e64231925aa91bb278fc51df03b93e19ab889a501ca93b2db517d13ab`

| | Before | Parts | Parts + model |
|---|---|---|---|
| Scams: Danger | 24 (23%) | 46 (44%) | 46 (44%) |
| Scams: Not sure | 45 (43%) | 34 (33%) | 44 (42%) |
| Scams: asks "do you know the sender?" | 20 (19%) | 15 (14%) | 5 (5%) |
| Scams: No warning signs | 15 (14%) | 9 (9%) | 9 (9%) |
| Genuine: Danger | 0 | 0 | 0 |
| Genuine: Not sure | 14 (2.1%) | 14 (2.1%) | 16 (2.4%) |

## Known limits

- Hindi and Hinglish is the weak spot: in the Hindi set only 6 of 29 scams reach Danger. 18 more are Not sure.
- 45 of the 104 scams come from the same collection as part of the training data. On the other 59, Danger went from 14 to 25.
- Many of these scams are written samples, not texts real victims received.
- 161 of the 663 genuine messages still get the sender question. Most are adverts with links.
- A scam that asks for nothing yet ("Hi, is this Ananya?") shows no warning signs.
