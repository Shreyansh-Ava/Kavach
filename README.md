<img src="public/logo.png" width="180" alt="Kavach logo: a shield on a marigold, with a lemon and chillies">

# कवच (Kavach): UPI Scam Shield

**Check before you pay.** Kavach takes everything one caller or sender gave you (the SMS, the call, the QR and the payment request), puts it in one case, and gives one clear answer in Hindi and English.

- **Live app:** https://upi-scam-shield.vercel.app
- **Live dashboard:** https://upi-scam-shield.vercel.app/dashboard
- **Presentation:** [Kavach.pdf](presentation/Kavach.pdf)
- **Problem statement:** PS-3, UPI Scam Shield (FinTech)

## The problem

Meena gets an SMS saying her electricity will be cut tonight, a call asking her to scan a QR "to receive the refund", and a payment request from "SBI-KYC-Update". She has 30 seconds to decide.

Each piece looks small on its own. Together they are clearly a scam, so Kavach checks them together:

| Meena adds | Score | Answer |
|---|---|---|
| The electricity SMS | 66 | Danger |
| + the call | 98 | Danger |
| + the refund QR | 99 | Danger |
| + the payment request | 100 | Danger |

For the QR, Kavach shows two facts side by side: **they told you "you GET money"**, but **₹4,999 goes OUT of your account**.

## Must-haves

| Must-have | Status | Notes |
|---|---|---|
| Text, screenshot, QR image, or UPI ID + amount + note | ✅ Done | Also live camera QR scanning and a short form for calls |
| Risk score, scam type and red flags | ✅ Done | Every reason shows the words that set it off and the points it added |
| Answer in under 1 second | ⚠️ Partly | Yes for text and QR. No for screenshots of text (see [Speed](#speed)) |
| Hindi and English, one clear action | ✅ Done | The Hindi still needs a check by a native reader |
| QR that takes money while the message promises money | ✅ Done | If there is no message, the app asks what the user was told |
| Community reports and a live dashboard | ✅ Done | Top scam types and new reported IDs. Demo rows are labelled "demo data" |

Beyond the must-haves: an offline app that can be installed, Hindi read aloud by the phone's own voice, a WhatsApp message to one trusted person, and an "I already paid" page with the 1930 helpline.

## Stretch goals

| Stretch goal | Status | Notes |
|---|---|---|
| Voice input and output | ✅ Done | Press the microphone and say what the caller said, in Hindi or English. Kavach fills in the questions, you can correct them, and the answer is read aloud |
| Check in one tap | ✅ Done, Android | Install Kavach, press Share in another app and pick Kavach. A message goes straight to the answer. A picture needs one more tap. Works offline |
| Explainable scoring and a false-alarm review page | ✅ Done | The points for each reason add up to the score. "Wrong answer?" saves the case on the phone, and `/review` shows which rules caused it |

Voice and sharing were tested in desktop Chrome with a simulated microphone and a simulated share. They still need a check on a real phone.

## How it works

```mermaid
flowchart TD
  subgraph phone["On the phone, works offline"]
    A["SMS or WhatsApp text"] --> E
    B["Call: 6 yes/no questions"] --> E
    C["QR from camera or photo"] --> E
    D["UPI ID, amount, note"] --> E
    S["Screenshot"] --> O["Text reader (Tesseract)"] --> E
    E["One case"] --> R["Rules: who, what they ask, how they push, who gets the money"]
    E --> M["Small wording model, 22 KB"]
    R --> V["Score, reasons, one action"]
    M -- "can only raise to Not sure" --> V
  end
  V -- "only if the user taps Report: ID, scam type, score, device ID" --> F["submit-report function"]
  subgraph supabase["Supabase"]
    F --> P[("reports: private")]
    F --> Q[("public_feed: masked IDs")]
  end
  Q --> L["Live dashboard"]
```

### How the score is made

1. Clean the text: hidden characters, look-alike letters and extra spaces.
2. Run the rules. They look for scam **parts** (who they claim to be, what they ask, how they push), so a reworded scam can still be found. "Never share your OTP" counts as advice, not as a scam.
3. Compare the story with the payee: a message about Flipkart but a QR that pays Ramesh, or a name like `amaz0n`.
4. Keep the strongest rule in each category and combine them: `score = 100 × (1 − product of (1 − weight))`.
5. A few rules are certain, such as "scan to receive money". They put the score at 85 or more.
6. **Danger** is 60 or more, **Not sure** is 30 or more. Below that we say **"No warning signs found"**. We never say a payment is safe.

The wording model can raise a quiet case to Not sure. It can never say Danger, so every Danger has a reason we can show. No large language model and no network call is used for the score.

More detail: [DETECTION.md](src/engine/DETECTION.md). Training data and licences: [DATA.md](src/engine/model/DATA.md).

## How well it works

We fixed a test set of 767 messages before writing the second version of the detector, and ran it once at the end.

| | First version | Second version |
|---|---|---|
| **104 scams:** Danger | 24 | **46 (44%)** |
| Not sure | 45 | **44 (42%)** |
| Only asks "Do you know this person?" | 20 | 5 |
| No warning signs | 15 | **9 (9%)** |
| **663 genuine:** Danger | 0 | **0** |
| Not sure | 14 | 16 (2.4%) |

Please read these numbers with care:

- Many of the scams are written samples, not texts that real victims received.
- 45 of the 104 scams come from the same collection as part of the training data.
- In the Hindi and Hinglish part, only 6 of 29 scams reached Danger. 18 more got Not sure.
- The payee checks (name mismatch, look-alike companies, payment notes), more Hindi and Hinglish wordings and a retrained model were added later, so they are not in these numbers.

**Reworded scams.** We also set aside 40 scams written in unusual words and 40 everyday messages, then improved the detector and ran them once. Scams with no reaction fell from 30 to 8. Of the rest, 23 got a warning and 9 got the question "Do you know this person?". No everyday message got a warning. The same AI assistant wrote this test and part of the training data, so real results may be lower.

### Speed

Measured on the live site in desktop Chrome with the processor slowed down 6 times, to act like a cheap phone. Not yet measured on a real phone.

| Input | Time to answer |
|---|---|
| Message | About 1 ms |
| QR photo | About 0.3 s |
| Screenshot of text | About 2 to 5 s to read the text (the first one is slowest), then about 1 ms |

## What does not work yet

- **Slow scams** that start with "Hi, how are you?" ask for nothing at first, so nothing is found.
- **Names in a QR prove nothing.** Anyone can type "Flipkart" as the name in their own QR.
- **Some honest payments get Not sure,** such as paying a delivery person for a Swiggy order.
- **Reports do not change the score yet.** An ID that many people reported gets no extra warning.
- **Fake reports are limited, not stopped.** There is a limit of 5 a minute per device and 60 per network, but a device ID can be changed.
- **Online screenshot reading** (Google Vision) is written but switched off and not deployed. Screenshots are read on the phone, which is slower.
- **Voice needs the internet** and a browser that can listen, such as Chrome. Without them, the user can type or tap.
- **The share button is for Android only.** iPhones do not let a web app join the share list.
- **The review page shows only the cases saved on that phone.** Nobody else can see them.
- **Not tested on real phones yet,** including the camera, offline use and the Hindi voice.

## Privacy

- The score is worked out on the phone. Message text is never saved to our database, and `submit-report` refuses any report with extra fields.
- A report has only the UPI ID or phone number, scam type, score and a random device ID. The server adds a keyed hash of the IP address to limit spam.
- The `reports` table cannot be read with the public key. The dashboard reads a masked copy, such as `sbi****@ybl`.
- Voice: the browser turns speech into words online, for example through Google. The screen says so before the user speaks. We do not keep the sound.
- Sharing to Kavach is handled on the phone, so the message is never put in a web address or sent to our server.
- "Wrong answer?" saves that case, with its message, on the phone until the user deletes it on `/review`. It is never uploaded.
- The case is kept in the browser tab and is gone when the tab closes. The trusted contact stays on the phone.
- Screenshots are read on the phone, and no picture is uploaded. The online reader is off unless `VITE_CLOUD_OCR=on` is set. If you switch it on, change the note on the screenshot screen too.

## Set up

You need Node.js 22.12 or newer.

```
git clone https://github.com/Shreyansh-Ava/Kavach.git
cd Kavach
npm ci
npm run dev
```

Open the address it prints. Checking messages, QRs and payments works without any keys.

For reports and the dashboard:

1. Copy `.env.example` to `.env`.
2. Fill in your Supabase project URL and **publishable** key. Never put a secret key there.
3. Create the tables and deploy the function: [supabase/README.md](supabase/README.md).

| Command | What it does |
|---|---|
| `npm test` | Runs all the tests |
| `npm run build` | Checks types and builds into `dist/` |
| `npm run preview` | Opens the built app, including offline use |

## Where things are

| Folder | What is inside |
|---|---|
| `src/engine/` | Rules, scoring and the wording model |
| `src/lib/qr/` | Reading UPI, autopay and shop QRs from the camera or a photo |
| `src/lib/ocr/` | Reading screenshots and finding the payment in them |
| `src/lib/reports/` | Sending reports, dashboard numbers |
| `src/screens/`, `src/components/`, `src/store/` | The app itself |
| `supabase/` | Tables, access rules and server functions |

Built with React, TypeScript, Vite, Tailwind, Zustand, Supabase, zxing-wasm, Tesseract.js, tldts and Vitest.

## What is next

1. Test with real messages from families, with names and numbers removed, and publish the misses.
2. Warn when an ID has been reported and reviewed.
3. Better Hindi and Hinglish detection.

**Lost money already? Call 1930 at once, or go to [cybercrime.gov.in](https://cybercrime.gov.in).**
