import { describe, expect, test } from 'vitest'
import type { CaseInput } from '../types'
import { analyze } from './index'
import { findParts } from './parts'
import rules from './rules.json'
import { cleanText } from './text'

const check = (text: string) => analyze({ messages: [{ text }] } satisfies CaseInput)
const partsOf = (text: string) => [...findParts(cleanText(text)).keys()]

describe('the same scam in new words', () => {
  test.each([
    'Aapka SBI khata ruk jayega, is link par jaakar details bharein: sbi-help.top/form',
    'Approve the request in your GPay to receive the cashback',
    'Aapke phone pe ek code aaya hai, main bank se bol raha hoon, wo code bataiye',
    'आपके नाम के पार्सल में ड्रग्स मिले हैं, पुलिस से अभी बात करें',
    'You are shortlisted for the job. Transfer Rs 900 as security deposit for your kit',
    'I have your video. Pay 20000 or I will send it to all your contacts',
    'LPG subsidy 847 rupaye paane ke liye QR scan karein',
    'सर आपका पैसा फँसा है, रिक्वेस्ट भेजी है, उसे मंज़ूर करके पिन डालिए',
    'मैं सीबीआई से बोल रहा हूँ, आपके नाम से पार्सल में ड्रग्स मिला है, किसी को मत बताना',
  ])('danger: %s', (text) => {
    const v = check(text)
    expect(v.band, `${v.score} ${v.flags.map((f) => f.id)}`).toBe('danger')
  })

  test.each([
    'Aapka SBI account ka KYC update nahi hua hai, aaj hi update karein warna service band ho jayegi',
    'Papa mera accident ho gaya hai, hospital mein hoon, 20000 rupaye bhej do',
    'Courier: your parcel is waiting, update your address at track-parcel.top/in',
  ])('not sure: %s', (text) => expect(check(text).band).toBe('not_sure'))
})

describe('risky asks and ordinary asks', () => {
  test.each([
    ['ask_link', 'Click http://kyc-help.top/a'],
    ['ask_number', 'Call officer 98765 43210'],
    ['ask_code', 'Tell me the 6 digit code'],
    ['ask_app', 'Install this app now'],
    ['ask_approve', 'Scan this QR'],
  ])('%s is risky: %s', (part, text) => expect(partsOf(text)).toContain(part))

  test.each([
    'Update your KYC in the official app',
    'Download our app from the Play Store',
    'Visit your nearest branch with your PAN',
    'Pay at https://www.incometax.gov.in',
    'Call 1800 1234 567 or 1930',
    'Share the code only with the delivery agent',
  ])('ordinary: %s', (text) => {
    expect(partsOf(text).filter((p) => p.startsWith('ask_') && p !== 'ask_money')).toEqual([])
  })

  test('a warning plus an ordinary ask is never danger, the same warning plus a risky ask is', () => {
    const warning = 'Your account service will be blocked today.'
    expect(check(`${warning} Please visit your nearest branch.`).band).toBe('not_sure')
    expect(check(`${warning} Open http://kyc-help.top/a`).band).toBe('danger')
  })

  test('adding the words "official app" does not hide a risky ask', () => {
    const scam = 'Your account will be blocked today. Update at http://kyc-help.top/a'
    expect(check(`${scam} or in the official app`).score).toBeGreaterThanOrEqual(check(scam).score)
  })
})

describe('ordinary messages stay quiet', () => {
  test.each([
    'Beware of fraud: police never arrest anyone on a video call. Call 1930 to report',
    'Aapka gas cylinder book ho gaya hai. Delivery code 4821 sirf delivery boy ko batayein',
    'आज रात आपके क्षेत्र में बिजली बंद रहेगी। असुविधा के लिए खेद है।',
    'Get 2GB FREE data. Claim it on the Airtel Thanks App: i.airtel.in/2GB',
    'Mummy hospital se ghar aa gayi hai, sab theek hai',
    'Your Ola driver Imran is arriving. Share OTP 4432 to start the ride',
    'आपका गैस सिलेंडर कल डिलीवर होगा। डिलीवरी कोड 4521 डिलीवरी वाले को बताएं',
    'Dear Customer, your SBI A/c X1234 is credited by Rs 5,000 on 15Dec by transfer from AMIT',
    'अपना OTP या PIN किसी को मत बताइए',
  ])('%s', (text) => {
    const v = check(text)
    expect(v.flags.map((f) => f.id)).toEqual([])
  })
})

test('every parts rule needs parts that exist', () => {
  const known = Object.keys(rules.parts)
  for (const r of rules.rules.filter((r) => r.type === 'parts')) expect(known).toEqual(expect.arrayContaining(r.needs!.flat()))
})
