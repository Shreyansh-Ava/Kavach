import { describe, expect, test } from 'vitest'
import { crc16, parseQR } from './parse'

const tlv = (tag: string, value: string) => tag + String(value.length).padStart(2, '0') + value
const signed = (body: string) => body + '6304' + crc16(body + '6304').toString(16).toUpperCase().padStart(4, '0')
const upiTemplate = tlv('26', tlv('00', 'A000000524') + tlv('01', 'ramstores@ybl'))
const shop = (extra = '') =>
  signed(tlv('00', '01') + tlv('01', '11') + upiTemplate + tlv('52', '5411') + tlv('53', '356') + extra +
    tlv('58', 'IN') + tlv('59', 'Ram Stores') + tlv('60', 'Pune'))

describe('upi links', () => {
  test.each([
    ['full pay link', 'upi://pay?pa=refund.sbi@example&pn=SBI%20Refund&am=4999&tn=Refund&mc=0000',
      { kind: 'upi_pay', pa: 'refund.sbi@example', pn: 'SBI Refund', am: 4999, tn: 'Refund', mc: '0000' }],
    ['mixed-case scheme and keys', 'UPI://Pay?PA=Ram@ybl&Am=10.50', { kind: 'upi_pay', pa: 'Ram@ybl', am: 10.5 }],
    ['encoded @', 'upi://pay?pa=ram%40ybl&pn=Ram+Stores', { kind: 'upi_pay', pa: 'ram@ybl', pn: 'Ram Stores' }],
    ['whole link encoded', 'upi%3A%2F%2Fpay%3Fpa%3Dram%40ybl%26am%3D5', { kind: 'upi_pay', pa: 'ram@ybl', am: 5 }],
    ['Hindi name', 'upi://pay?pa=ram@ybl&pn=%E0%A4%B0%E0%A4%BE%E0%A4%AE', { pn: 'राम' }],
    ['stray % sign', 'upi://pay?pa=ram@ybl&tn=10% off', { kind: 'upi_pay', tn: '10% off' }],
    ['mandate', 'upi://mandate?pa=ott@ybl&am=199&recur=MONTHLY&validityend=31122030',
      { kind: 'upi_mandate', pa: 'ott@ybl', am: 199, recur: 'MONTHLY', validityEnd: '31122030' }],
  ])('%s', (_name, raw, expected) => expect(parseQR(raw)).toMatchObject({ ...expected, raw }))

  test.each(['upi://pay?pa=ram@ybl', 'upi://pay?pa=ram@ybl&am=', 'upi://pay?pa=ram@ybl&am=0', 'upi://pay?pa=ram@ybl&am=abc'])(
    'no usable amount: %s', (raw) => {
      expect(parseQR(raw).kind).toBe('upi_pay')
      expect(parseQR(raw).am).toBeUndefined()
    })

  test.each(['upi://pay?pn=Ram&am=10', 'upi://pay?pa=ram', 'upi://pay', 'upi://other?pa=ram@ybl'])(
    'broken link is unknown: %s', (raw) => expect(parseQR(raw)).toEqual({ kind: 'unknown', raw }))
})

describe('EMVCo codes', () => {
  test('CRC matches the published check value', () => expect(crc16('123456789')).toBe(0x29b1))

  test('shop code without an amount', () => {
    expect(parseQR(shop())).toMatchObject({ kind: 'emv', pa: 'ramstores@ybl', pn: 'Ram Stores', mc: '5411', am: undefined })
  })

  test('amount and note', () => {
    expect(parseQR(shop(tlv('54', '250.00') + tlv('62', tlv('08', 'Groceries'))))).toMatchObject({ am: 250, tn: 'Groceries' })
  })

  test('UPI ID in a later template', () => {
    const body = tlv('00', '01') + tlv('26', tlv('00', 'other')) + tlv('51', tlv('00', 'x') + tlv('05', 'shop@upi'))
    expect(parseQR(signed(body)).pa).toBe('shop@upi')
  })

  test('changed amount breaks the CRC', () => {
    expect(parseQR(shop(tlv('54', '250.00')).replace('250.00', '950.00')).kind).toBe('unknown')
  })

  test('cut-off code is unknown', () => expect(parseQR(shop().slice(0, -10)).kind).toBe('unknown'))
})

describe('other codes', () => {
  test.each([
    ['https://example.com/pay', 'url'], ['HTTP://EXAMPLE.COM', 'url'],
    ['WIFI:S:Home;;', 'unknown'], ['hello', 'unknown'], ['', 'unknown'],
  ])('%s is %s', (raw, kind) => expect(parseQR(raw)).toEqual({ kind, raw }))
})
