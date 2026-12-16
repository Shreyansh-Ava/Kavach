import { describe, expect, test } from 'vitest'
import type { CaseInput } from '../types'
import { analyze } from './index'

const ids = (input: CaseInput) => analyze(input).flags.map((f) => f.id)
const pay = (pa: string, pn?: string, text?: string, tn?: string): CaseInput => ({
  messages: text ? [{ text }] : [],
  qr: { kind: 'upi_pay', raw: '', pa, pn, tn },
})
const typed = (note: string, name = 'Ramesh', upiId = 'ramesh@ybl'): CaseInput => ({
  messages: [], payment: { kind: 'pay_details', upiId, name, note },
})

describe('the message names a company, but someone else gets the money', () => {
  test.each<[string, CaseInput]>([
    ['Flipkart', pay('ramesh88@ybl', 'Ramesh K', 'Pay your Flipkart order balance with this QR')],
    ['electricity board', pay('kiran.1990@okaxis', 'Kiran', 'BESCOM bill payment QR attached')],
    ['Hindi words', pay('kiran@ybl', 'Kiran', 'Airtel का बिल इस QR से भेज दीजिए')],
    ['no name in the QR', pay('kiran.1990@okaxis', undefined, 'Your LIC premium is due, pay here')],
    ['company named in the note', typed('Flipkart order 4521')],
  ])('%s', (_name, input) => {
    const v = analyze(input)
    expect(v.flags.map((f) => f.id)).toContain('name_mismatch')
    expect(v.band).not.toBe('no_signs')
  })

  test('shows both names', () => {
    const v = analyze(pay('ramesh88@ybl', 'Ramesh K', 'Pay your Flipkart order balance with this QR'))
    expect(v.flags.find((f) => f.id === 'name_mismatch')?.matched).toBe('Flipkart → Ramesh K')
  })

  test.each<[string, CaseInput]>([
    ['the company itself', pay('flipkart.payu@hdfcbank', 'Flipkart Internet', 'Pay your Flipkart order balance with this QR')],
    ['a short name at the start of an ID', pay('licofindia@sbi', 'Life Insurance', 'LIC premium due, pay here')],
    ['a payment gateway', pay('rzp.bill@icici', 'Razorpay', 'Pay your Airtel bill here')],
    ['Amazon Pay used to pay a friend', pay('anita@ybl', 'Anita', 'Amazon Pay se 350 bhej dena')],
    ['a payment app used to pay a friend', pay('anita@ybl', 'Anita', 'PhonePe kar do 350')],
    ['everyday Hindi with "jio"', pay('anita@ybl', 'Anita', 'Jio aur jeene do, 200 bhej dena')],
    ['a delivery message and a shop', pay('ramstores@ybl', 'Ram Stores', 'Your Amazon order was delivered today')],
    ['no payee', { messages: [{ text: 'Pay your Flipkart order balance today' }] }],
  ])('not for %s', (_name, input) => expect(ids(input)).not.toContain('name_mismatch'))
})

describe('look-alike company names', () => {
  test.each(['amaz0n.help@ybl', 'flipkrt@ybl', 'f1ipkart@ybl', 'airte1.care@ybl', 'netfliix@ybl', 'm3esho@ybl', '5wiggy@ybl'])('%s', (pa) =>
    expect(ids(pay(pa))).toContain('lookalike_brand'))

  test.each([
    ['amazon@apl', 'Amazon Pay'], ['flipkart.payu@hdfcbank', 'Flipkart'], ['shop@ybl', 'Tomato Cafe'], ['shop@ybl', 'Mantra Yoga'],
    ['meesha@ybl', 'Meesha'], ['shop24x7@ybl', 'Shop 24x7'], ['9876543210@ybl', 'Amaan'],
  ])('not for %s %s', (pa, pn) => expect(ids(pay(pa, pn))).toEqual([]))

  test('a blood bank is not a fake bank, but "SBI Bank" is still checked', () => {
    expect(ids(pay('lions@sbi', 'Lions Blood Bank'))).toEqual([])
    expect(ids(pay('help@ybl', 'SBI Bank'))).toContain('lookalike_id')
  })
})

describe('payment notes', () => {
  test.each([
    ['KYC verification', 'kyc'], ['SIM reactivation', 'kyc'], ['verification', 'kyc'], ['केवाईसी', 'kyc'],
    ['refund processing', 'advance_fee'], ['GST for prize money', 'advance_fee'], ['Loan processing fee', 'advance_fee'], ['customs clearance', 'advance_fee'],
  ])('"%s" is a warning', (note, scamType) => expect(analyze(typed(note))).toMatchObject({ band: 'not_sure', scamType }))

  test.each(['rent', 'refund for tickets', 'loan', 'school fees', 'job', 'bank', 'parcel to Pune', 'gift card'])('"%s" is not', (note) =>
    expect(ids(typed(note))).toEqual([]))
})
