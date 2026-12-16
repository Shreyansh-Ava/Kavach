import { expect, test } from 'vitest'
import testMessages from '../engine/test_messages.json'
import { analyze } from '../parts'
import type { CaseInput } from '../types'
import { explain } from './explain'

const say = (text: string): CaseInput => ({ messages: [{ text }] })
const total = (input: CaseInput) => {
  const { reasons, floor } = explain(analyze(input))
  return reasons.reduce((sum, r) => sum + r.points, floor)
}

test('the points add up to the score on every test message', () => {
  for (const m of testMessages.messages) expect(total(say(m.text)), m.text).toBe(analyze(say(m.text)).score)
})

test("the points add up on Meena's whole case", () => {
  const meena: CaseInput = {
    messages: [{ text: 'Dear customer your electricity will be cut tonight because your last bill was not updated. Call officer 98765 43210.' }],
    call: { claimedOfficial: true, fromMobile: true, scanToReceive: true, askedPinOtp: false, askedApp: false, police: false },
    qr: { kind: 'upi_pay', raw: 'x', pa: 'refund.sbi@example', am: 4999 },
    payment: { kind: 'collect', name: 'SBI-KYC-Update' },
  }
  expect(analyze(meena).score).toBe(100)
  expect(total(meena)).toBe(100)
  expect(explain(analyze(meena)).reasons.every((r) => r.points >= 0)).toBe(true)
})

test('a second reason of the same kind adds nothing', () => {
  const flag = { id: 'a', category: 'x', weight: 0.5, en: '', hi: '' }
  const { reasons } = explain({ score: 50, flags: [flag, { ...flag, id: 'b', weight: 0.3 }] })
  expect(reasons.map((r) => [r.points, r.repeat])).toEqual([[50, false], [0, true]])
})

test('the model is marked as the model', () => {
  const v = analyze(say('Pay now to Flipkart refund desk and your money comes back double in one hour'))
  const model = explain(v).reasons.filter((r) => r.byModel)
  if (v.flags.some((f) => f.id === 'model_wording')) expect(model).toHaveLength(1)
  expect(total(say('Pay now to Flipkart refund desk and your money comes back double in one hour'))).toBe(v.score)
})
