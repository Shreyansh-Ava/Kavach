import { expect, test } from 'vitest'
import { extractPayment } from './extract'

test.each([
  ['pay screen', 'Paying Ram Stores\nramstores@ybl\n₹250\nAdd a note',
    { kind: 'pay_details', upiId: 'ramstores@ybl', name: 'Ram Stores', amount: 250 }],
  ['collect request', 'SBI-KYC-Update has requested ₹4,999.00\nsbikyc@ybl\nPay   Decline',
    { kind: 'collect', upiId: 'sbikyc@ybl', name: 'SBI-KYC-Update', amount: 4999 }],
  ['request from', 'Payment request from Ramesh Kumar\nRs. 1,500\nramesh.k@okaxis',
    { kind: 'collect', upiId: 'ramesh.k@okaxis', name: 'Ramesh Kumar', amount: 1500 }],
  ['two IDs, payee second', 'From: meena@oksbi\nTo: Ram Stores\nramstores@ybl\nAmount: 99',
    { upiId: 'ramstores@ybl', name: 'Ram Stores', amount: 99 }],
  ['two IDs, payee first', 'To: Ram Stores\nramstores@ybl\nFrom: meena@oksbi\n₹99', { upiId: 'ramstores@ybl' }],
  ['space around @', 'Paid to Asha\nasha.1 @ ybl\nINR 40', { upiId: 'asha.1@ybl', name: 'Asha', amount: 40 }],
  ['ignores the balance', 'Balance: ₹12,000\nPay to ram@ybl ₹80', { upiId: 'ram@ybl', amount: 80 }],
  ['Hindi', 'पेमेंट रिक्वेस्ट\n₹४,९९९\nkyc.update@ybl', { kind: 'collect', upiId: 'kyc.update@ybl', amount: 4999 }],
  ['scam SMS', 'Pay Rs 10 to kyc.update@ybl to verify KYC', { kind: 'pay_details', upiId: 'kyc.update@ybl', amount: 10 }],
  ['₹ misread as %', 'To: Ram Stores\nramstores@ybl\n%1,500.00', { upiId: 'ramstores@ybl', amount: 1500 }],
  ['₹ missing', 'Paid to Asha\n4,999\nasha@ybl', { amount: 4999 }],
  ['ID only', 'Scan to pay ram@ybl', { upiId: 'ram@ybl', amount: undefined }],
])('%s', (_name, text, expected) => expect(extractPayment(text)).toMatchObject(expected))

test.each([
  'Your a/c XX1234 is credited with Rs 4,999 on 12 Dec.',
  'Write to help@example.com for a refund of ₹500',
  'Dear customer your electricity will be cut tonight. Call officer 98765 43210.',
  '',
])('not a payment: %s', (text) => expect(extractPayment(text)).toBeNull())
