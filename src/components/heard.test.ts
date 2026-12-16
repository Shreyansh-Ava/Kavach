import { expect, test } from 'vitest'
import { analyze } from '../parts'
import { answersFrom } from './heard'

const yes = (story: string) => Object.entries(answersFrom(story)).filter(([, v]) => v).map(([k]) => k).sort()
const band = (story: string) => analyze({ messages: [{ text: story }], call: answersFrom(story) }).band

test.each([
  ['बैंक से फोन आया है ओटीपी मांग रहे हैं', ['askedPinOtp', 'claimedOfficial']],
  ['bank wale OTP maang rahe hain', ['askedPinOtp', 'claimedOfficial']],
  ['they are asking for my OTP', ['askedPinOtp']],
  ['वह बोल रहे हैं कि क्यूआर स्कैन करो तो पैसे मिलेंगे', ['scanToReceive']],
  ['पुलिस वाले ने कहा आपके नाम पर केस है', ['claimedOfficial', 'police']],
  ['किसी ने कहा एनीडेस्क डाउनलोड करो', ['askedApp']],
  ['police wale bol rahe hain aapke naam par case hai', ['claimedOfficial', 'police']],
  ['they told me to scan a QR code to get a refund', ['scanToReceive']],
  ['कोई बोला ओटीपी बताओ मैंने नहीं बताया', ['askedPinOtp']],
  ['unhone OTP manga maine nahi diya', ['askedPinOtp']],
  ['they said share OTP but I did not', ['askedPinOtp']],
  ['ओटीपी नहीं दिया तो खाता बंद हो जाएगा', ['askedPinOtp']],
])('%s', (story, expected) => expect(yes(story)).toEqual(expected))

test.each(['बैंक कभी ओटीपी नहीं मांगता', 'they did not ask for an OTP', 'मैंने दूध वाले को पैसे देने हैं', 'मम्मी का फोन आया था', 'I scanned the QR code at the shop', 'दुकान पर क्यूआर कोड स्कैन किया', 'my area pin code is 226001'])(
  'nothing heard: %s', (story) => expect(yes(story)).toEqual([]))

test('telling the story gives a warning, not "no warning signs"', () => {
  for (const s of ['बैंक से फोन आया है ओटीपी मांग रहे हैं', 'they are asking for my OTP', 'किसी ने कहा एनीडेस्क डाउनलोड करो']) expect(band(s), s).toBe('danger')
  expect(band('मैंने दूध वाले को पैसे देने हैं')).toBe('no_signs')
})

test('a parcel or police word alone does not mean a threat', () => {
  expect(answersFrom('मेरा पार्सल आज आएगा').police).toBe(false)
  expect(answersFrom('पुलिस स्टेशन के पास दुकान है').police).toBe(false)
})
