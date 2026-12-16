import { expect, test } from 'vitest'
import rules from '../../engine/rules.json'
import { clean, mask, scamTypes } from '../../../supabase/functions/submit-report/validate'
import { findTarget } from './build'
import { knownScamTypes, todayStats, type FeedRow } from './stats'

const good = { target: 'Refund.SBI@example', targetType: 'upi', scamType: 'refund_qr', score: 99, deviceId: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90' }

test('the engine, the report server and the dashboard use the same scam types', () => {
  const engine = [...rules.scam_types.map((t) => t.id), 'other'].sort()
  expect([...scamTypes].sort()).toEqual(engine)
  expect([...knownScamTypes].sort()).toEqual(engine)
})

test('accepts a good report and lowercases the UPI ID', () => {
  expect(clean(good)).toEqual({ target: 'refund.sbi@example', target_type: 'upi', scam_type: 'refund_qr', score: 99, device_id: good.deviceId })
})

test('refuses message text and wrong fields', () => {
  expect(clean({ ...good, text: 'Dear customer' })).toBeNull()
  expect(clean({ ...good, scamType: 'Dear customer your account' })).toBeNull()
  expect(clean({ ...good, target: 'your account is blocked' })).toBeNull()
  expect(clean({ ...good, targetType: 'none' })).toBeNull()
  expect(clean({ ...good, score: 101 })).toBeNull()
  expect(clean({ ...good, deviceId: 'x' })).toBeNull()
  expect(clean(null)).toBeNull()
})

test('masks IDs', () => {
  expect(mask('sbi.kyc@ybl')).toBe('sbi****@ybl')
  expect(mask('abc@ybl')).toBe('a****@ybl')
  expect(mask('9876543210')).toBe('98****10')
  expect(mask(null)).toBeNull()
})

test('reports the UPI ID first, then a phone number, then nothing', () => {
  const messages = [{ text: 'Call officer 98765 43210 now' }]
  expect(findTarget({ messages, payment: { kind: 'collect', upiId: 'A@ybl' } })).toEqual({ target: 'a@ybl', targetType: 'upi' })
  expect(findTarget({ messages })).toEqual({ target: '9876543210', targetType: 'phone' })
  expect(findTarget({ messages: [{ text: 'Call 18001234567' }] })).toEqual({ targetType: 'none' })
})

test('counts today only, and an older ID is not new', () => {
  const now = new Date(2026, 11, 16, 12)
  const row = (id: number, day: number, masked_target: string, scam_type: string): FeedRow => ({ id, masked_target, scam_type, is_seed: id === 1, created_at: new Date(2026, 11, day, 9).toISOString() })
  const s = todayStats([row(1, 16, 'a****@x', 'prize'), row(2, 16, 'b****@x', 'kyc'), row(3, 16, 'b****@x', 'kyc'), row(4, 15, 'a****@x', 'prize')], now)
  expect(s).toEqual({ total: 3, seeds: 1, newIds: 1, topTypes: [{ id: 'kyc', count: 2 }, { id: 'prize', count: 1 }] })
})
