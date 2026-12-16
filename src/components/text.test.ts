import { expect, test } from 'vitest'
import { analyze } from '../parts'
import { toWhatsAppNumber } from '../store/person'
import type { Verdict } from '../types'
import { bandText, complaintSummary, familyMessage } from './text'

const verdict: Verdict = { ...analyze({ messages: [] }), score: 99, band: 'danger', money: { claim: 'receive', direction: 'out', amount: 4999, payee: 'evil.com@ybl' } }

test('family message has the amount and no tappable link', () => {
  const m = familyMessage(verdict)
  expect(m).toContain('₹4,999')
  expect(m).toContain('evil[.]com@ybl')
  expect(m).toContain('99/100')
})

test('an amount that is missing is said to be missing', () => {
  expect(familyMessage({ ...verdict, money: { claim: 'none', direction: 'out' } })).toContain('लिखी नहीं है')
})

test('no band is ever called safe', () => {
  expect(JSON.stringify(bandText)).not.toMatch(/safe|सुरक्षित/i)
})

test('phone numbers become WhatsApp numbers', () => {
  expect(toWhatsAppNumber('98765 43210')).toBe('919876543210')
  expect(toWhatsAppNumber('+91 98765-43210')).toBe('919876543210')
  expect(toWhatsAppNumber('098765 43210')).toBe('919876543210')
  expect(toWhatsAppNumber('+44 7700 900123')).toBe('447700900123')
  expect(toWhatsAppNumber('12345')).toBeNull()
})

test('the complaint summary lists the evidence', () => {
  const s = complaintSummary({ messages: [{ text: 'Electricity cut tonight' }], payment: { kind: 'collect', upiId: 'x@ybl', amount: 10 } }, verdict)
  expect(s).toContain('Payment request: x@ybl, ₹10')
  expect(s).toContain('Message 1: Electricity cut tonight')
})
