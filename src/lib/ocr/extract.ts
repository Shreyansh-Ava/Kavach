import type { PaymentDetails } from '../../types'

// "ram@ybl", but not the email "ram@gmail.com". OCR may add a space around @, so known handles allow one.
const UPI_ID =
  /[a-z0-9][\w.-]*(?:@[a-z][a-z0-9]+|\s?@\s?(?:ybl|ibl|axl|upi|paytm|apl|ok(?:axis|sbi|icici|hdfcbank)))\b(?![.-]?\w)/gi
const AMOUNT = /(?:₹|\brs\b\.?|\binr\b|रु\.?|रुपये|रुपए)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees|rupaye|रुपये|रुपए)/giu
const AMOUNT_LABEL = /(?:amount|total|राशि|रकम)\s*[:-]?\s*\D?\s*(\d[\d,]*(?:\.\d{1,2})?)/iu
// The phone often reads ₹ as % or ~, so a symbol and a number alone on a line also count.
const AMOUNT_LINE = /^[^\p{L}\p{N}\s]\s?(\d[\d,]*(?:\.\d{1,2})?)$|^(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?)$/mu
const NOT_THE_AMOUNT = /(?:balance|cashback|limit|reward|शेष|कैशबैक)[^\d\n]{0,20}$/iu

const COLLECT =
  /\b(?:has requested|is requesting|requested (?:₹|rs|inr|money)|(?:payment|collect|money) request|request(?:ed)? (?:from|by))\b|पेमेंट रिक्वेस्ट|भुगतान अनुरोध|अनुरोध किया/iu

const NAME = "([\\p{L}][\\p{L}\\p{M}\\d .&'_-]{1,40})"
const COLLECT_NAMES = [`(?:request(?:ed)? (?:from|by)|^from)\\s*:?\\s*${NAME}`, `^${NAME}\\s+(?:has requested|is requesting)`]
const PAYEE_NAMES = [
  `(?:banking name|payee name|payee|merchant name|paying to|paying|paid to|pay to|प्राप्तकर्ता|नाम)\\s*:?\\s*${NAME}`,
  `^to\\s*:?\\s*${NAME}`,
  `^name\\s*:\\s*${NAME}`,
]

/** Finds the payment in text from a screenshot. It looks at words, never at screen positions. */
export function extractPayment(text: string): PaymentDetails | null {
  const clean = text.normalize('NFKC').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
  const kind = COLLECT.test(clean) ? 'collect' : 'pay_details'
  const upiId = findUpiId(clean, kind)
  const amount = findAmount(clean)
  const name = findName(clean, kind === 'collect' ? COLLECT_NAMES : PAYEE_NAMES)

  // An ordinary bank SMS has an amount too, so an amount alone is not a payment.
  if (!upiId && !(amount && name) && !(amount && kind === 'collect')) return null
  return { kind, upiId, name, amount }
}

/** With two IDs on the screen, prefer the one after "to" (or after "from" in a request). */
function findUpiId(text: string, kind: PaymentDetails['kind']): string | undefined {
  const label = kind === 'collect' ? /(?:from|by|से)[^@]{0,40}$/iu : /(?:\bto\b|payee|को)[^@]{0,40}$/iu
  const ids = [...text.matchAll(UPI_ID)]
  const best = ids.find((m) => label.test(text.slice(0, m.index))) ?? ids[0]
  return best?.[0].replace(/\s/g, '')
}

function findAmount(text: string): number | undefined {
  for (const m of text.matchAll(AMOUNT)) {
    if (!NOT_THE_AMOUNT.test(text.slice(0, m.index))) return toNumber(m[1] ?? m[2])
  }
  const line = AMOUNT_LINE.exec(text)
  return toNumber(AMOUNT_LABEL.exec(text)?.[1] ?? line?.[1] ?? line?.[2])
}

function toNumber(digits?: string): number | undefined {
  return Number((digits ?? '').replace(/,/g, '')) || undefined
}

function findName(text: string, patterns: string[]): string | undefined {
  const lines = text.split(/\n/).map((line) => line.trim())
  for (const pattern of patterns) {
    for (const line of lines) {
      const name = new RegExp(pattern, 'iu').exec(line.replace(UPI_ID, '|'))?.[1]
      const tidy = name?.replace(/\s+(?:has requested|is requesting|rs\.?|inr)\b.*$/i, '').replace(/[\s.&'_-]+$/, '')
      if (tidy && tidy.length > 1) return tidy
    }
  }
  return undefined
}
