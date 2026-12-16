import { describe, expect, test } from 'vitest'
import type { CallInfo, CaseInput, ParsedQR, PaymentDetails, Verdict } from '../types'
import { codedRules } from './coded'
import { analyze } from './index'
import rules from './rules.json'
import { cleanText } from './text'
import testMessages from './test_messages.json'

const CUT = 'Your electricity will be cut tonight.'
const OFFICER =
  'Dear customer your electricity will be cut tonight because your last bill was not updated. Call officer 98765 43210.'
const call: CallInfo = {
  claimedOfficial: true, fromMobile: true, scanToReceive: true, askedPinOtp: false, askedApp: false, police: false,
}
const refundQR: ParsedQR = { kind: 'upi_pay', raw: 'upi://pay?pa=refund.sbi@example&am=4999', pa: 'refund.sbi@example', am: 4999 }
const shopQR: ParsedQR = { kind: 'upi_pay', raw: 'upi://pay?pa=ramstores@ybl', pa: 'ramstores@ybl', pn: 'Ram Stores', mc: '5411' }
const collect: PaymentDetails = { kind: 'collect', name: 'SBI-KYC-Update' }

const say = (text: string): CaseInput => ({ messages: [{ text }] })
const ids = (v: Verdict) => v.flags.map((f) => f.id)

describe("Meena's case, one step at a time", () => {
  const steps: [string, CaseInput, number, Verdict['band']][] = [
    ['power cut message', say(CUT), 55, 'not_sure'],
    ['from a mobile number', { messages: [{ text: CUT, sender: 'mobile' }] }, 71, 'danger'],
    ['message with an officer number', say(OFFICER), 66, 'danger'],
    ['plus a call', { ...say(OFFICER), call }, 98, 'danger'],
    ['plus a refund QR', { ...say(OFFICER), call, qr: refundQR }, 99, 'danger'],
    ['plus a collect request', { ...say(OFFICER), call, qr: refundQR, payment: collect }, 100, 'danger'],
  ]
  test.each(steps)('%s', (_name, input, score, band) => {
    expect(analyze(input)).toMatchObject({ score, band })
  })

  test('the refund QR shows the money going out', () => {
    expect(analyze({ ...say(OFFICER), call, qr: refundQR }).money).toEqual({
      claim: 'receive', direction: 'out', amount: 4999, payee: 'refund.sbi@example', repeats: false,
    })
  })
})

describe('test_messages.json', () => {
  test.each(testMessages.messages)('$id lands in $expected', ({ text, sender, expected }) => {
    const v = analyze({ messages: [{ text, sender: sender as 'mobile' | 'header' | undefined }] })
    expect(v.band, `${v.score} ${ids(v)}`).toBe(expected)
  })
})

describe('QR and money', () => {
  test('a merchant QR alone has no signs but shows the money', () => {
    const v = analyze({ messages: [], qr: shopQR })
    expect(v.band).toBe('no_signs')
    expect(v.money).toMatchObject({ claim: 'none', direction: 'out', payee: 'Ram Stores' })
    expect(v.money?.amount).toBeUndefined()
  })

  test('a finished refund plus a shop QR is not a conflict', () => {
    const v = analyze({ ...say('Refund has been credited'), qr: shopQR })
    expect(ids(v)).not.toContain('direction_conflict')
    expect(v.money?.claim).toBe('none')
  })

  test('a message promising a refund plus a QR is a conflict', () => {
    const v = analyze({ ...say('Scan this QR to receive your refund of Rs 4999'), qr: shopQR })
    expect(ids(v)).toContain('direction_conflict')
    expect(v.scamType).toBe('refund_qr')
  })

  test('a shop with a bank-like first name is not flagged', () => {
    expect(analyze({ messages: [], qr: { ...shopQR, pn: 'Axis Medical' } }).flags).toEqual([])
  })

  test('unreadable QR gives no money card', () => {
    expect(analyze({ messages: [], qr: { kind: 'unknown', raw: '?' } }).money).toBeUndefined()
  })

  test('mandate QR repeats', () => {
    const v = analyze({ messages: [], qr: { ...shopQR, kind: 'upi_mandate' } })
    expect(v).toMatchObject({ band: 'not_sure', money: { repeats: true } })
  })
})

describe('other coded rules', () => {
  test.each<[string, CaseInput]>([
    ['lookalike_id', { messages: [], qr: { ...shopQR, pa: 'sb1.help@ybl' } }],
    ['lookalike_id', { messages: [], qr: { ...shopQR, pa: 'pаytm@ybl' } }], // Cyrillic а
    ['invest_not_valid', { ...say('Start your SIP in our mutual fund'), qr: shopQR }],
    ['fee_tap', { messages: [], claimTap: 'fee_to_receive' }],
    ['unknown_requester', { ...say('Please send Rs 500'), knowsSender: false }],
  ])('%s fires', (id, input) => expect(ids(analyze(input))).toContain(id))

  test('a registered @valid ID is not flagged', () => {
    const v = analyze({ ...say('Start your SIP in our mutual fund'), qr: { ...shopQR, pa: 'abc.mf@validhdfc' } })
    expect(v.flags).toEqual([])
  })

  test('a payment the user started is not flagged', () => {
    expect(analyze({ messages: [], payment: { kind: 'collect', name: 'Cafe', userStarted: true } }).flags).toEqual([])
  })

  test('asks about the sender only until the user answers', () => {
    const input = say('Please send Rs 500')
    expect(analyze(input).askKnownSender).toBe(true)
    expect(analyze({ ...input, knowsSender: true }).askKnownSender).toBe(false)
  })
})

describe('an unfamiliar message that asks for something', () => {
  test.each([
    'Madam your gas subsidy of 2,300 is pending, open this QR with PhonePe and press pay to get it',
    'Hello sir, your parcel address is wrong. Update it at indiapost-track.top or it will be returned',
    'Maine aapko 8000 ki jagah 80 bhejne the, please 7920 return kar do is number pe',
    'क्रेडिट कार्ड के रिवॉर्ड पॉइंट आज खत्म हो रहे हैं, रिडीम करने के लिए लिंक खोलें',
  ])('asks who sent it, and a stranger gives not_sure: %s', (text) => {
    expect(analyze(say(text)).askKnownSender).toBe(true)
    expect(analyze({ ...say(text), knowsSender: false }).band).not.toBe('no_signs')
  })

  test('a website QR asks too, and a fake bank address is flagged', () => {
    const site = (raw: string): CaseInput => ({ messages: [], qr: { kind: 'url', raw } })
    expect(analyze(site('https://menu.example.com')).askKnownSender).toBe(true)
    expect(ids(analyze(site('https://sbi-kyc-update.com/login')))).toContain('bank_link')
  })

  test.each([
    'Bhabhi main Rohit bol raha hu, ATM kaam nahi kar raha, 15000 UPI kar do sham ko de dunga',
    'आपके खाते में दिक्कत है, मुझे पूरी जानकारी दीजिए',
    'Your parcel is stuck with us, please reply to settle it',
  ])('a request about money, an account or a parcel is never silent: %s', (text) => {
    const v = analyze(say(text))
    expect(v.askKnownSender || v.band !== 'no_signs').toBe(true)
    expect(analyze({ ...say(text), knowsSender: false }).band).not.toBe('no_signs')
  })

  test('everyday messages ask nothing', () => {
    for (const text of ['Mummy market se doodh le aana', 'कल सुबह दस बजे मीटिंग है', 'Please come home early today', 'Rs 1,250 spent on your card at DMART']) {
      expect(analyze(say(text))).toMatchObject({ band: 'no_signs', askKnownSender: false })
    }
  })

  test('advice and plain bank alerts ask nothing', () => {
    for (const text of ['Never share your OTP or PIN with anyone', 'Rs 500 debited from A/c XX1234 to RAMESH STORE. Not you? Call 18001234567.', 'INR 12,000 credited to A/c XX99 via bank transfer from ACME PVT LTD']) {
      expect(analyze(say(text)).askKnownSender).toBe(false)
    }
  })
})

describe('tricks with letters', () => {
  test.each([
    ['R E F U N D ready. S c a n the QR to g e t Rs 4999', 'REFUND ready. Scan the QR to get Rs 4999', 'danger'],
    ['Y0ur KYC exp1red, acc0unt bl0cked', 'Your KYC expired, account blocked', 'not_sure'],
    ['S c a n  t h e  Q R  to get Rs 4999', 'Scan the QR to get Rs 4999', 'danger'],
    ['K.Y.C expired, share your 0TP now', 'KYC expired, share your OTP now', 'danger'],
  ])('%s scores like the plain message', (disguised, plain, band) => {
    const v = analyze(say(disguised))
    expect(v.band).toBe(band)
    expect(v.score).toBe(analyze(say(plain)).score)
  })

  test('links, UPI IDs, amounts and codes stay as they are', () => {
    for (const text of ['bit.ly/a1b2c0d', 'r0hit@ybl', 'Rs10lakh', 'UP16AB1234', '24x7', 'Order 40521', 'A/C XX1234']) expect(cleanText(text)).toBe(text)
  })
})

test('a Hinglish electricity threat gets the electricity advice', () => {
  const text = 'Bijli bill update nahi hua, aaj raat connection kat jayega, turant call kare 9876543210'
  expect(analyze(say(text))).toMatchObject({ band: 'danger', scamType: 'electricity' })
})

describe('rules.json', () => {
  test('every coded rule has a function', () => {
    const coded = rules.rules.filter((r) => r.type === 'coded').map((r) => r.id)
    expect(Object.keys(codedRules).sort()).toEqual(coded.sort())
  })

  test('every scam type points at real rules, and nothing says "safe"', () => {
    const known = rules.rules.map((r) => r.id)
    for (const t of rules.scam_types) expect(known).toEqual(expect.arrayContaining(t.rules))
    expect(JSON.stringify([rules.bands, rules.rules, rules.scam_types])).not.toMatch(/\bsafe\b/i)
  })
})

test('average time per call', () => {
  const full: CaseInput = { ...say(OFFICER), call, qr: refundQR, payment: collect }
  const cases = [...testMessages.messages.map((m) => say(m.text)), full]
  const rounds = 50
  const start = performance.now()
  for (let i = 0; i < rounds; i++) cases.forEach(analyze)
  const average = (performance.now() - start) / (rounds * cases.length)
  console.log(`analyze() average: ${average.toFixed(3)} ms over ${rounds * cases.length} calls`)
  expect(average).toBeLessThan(50)
})
