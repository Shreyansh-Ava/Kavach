import { distance } from 'fastest-levenshtein'
import type { CaseInput } from '../types'
import rules from './rules.json'
import { cleanText, findMatch, tidyText, toRegex } from './text'

// Rules about who the money goes to. The company names and note words are in rules.json.
interface Payee { name: string; id: string; note: string }

const { brands, brand_typos, gateways, pay_words, note_kyc, note_fee, plain_banks } = rules.words
// "Amazon Pay" is a way to pay, not the company asking for money. "Jio aur jeene do" is everyday Hindi.
const NOT_A_BRAND = '(?!\\s?(?:pay|aur)\\b|\\s?payments? bank)'
const BRANDS = Object.entries(brands).map(([label, names]) => ({
  label,
  names,
  word: toRegex(`\\b(?:${names.join('|')})\\b${NOT_A_BRAND}`),
  asksToPay: toRegex(`\\b(?:${names.join('|')})\\b${NOT_A_BRAND}.{0,60}(?:${pay_words})|(?:${pay_words}).{0,60}\\b(?:${names.join('|')})\\b${NOT_A_BRAND}`),
}))
const PLAIN_BANKS = toRegex(plain_banks)

function payeesOf({ qr, payment }: CaseInput): Payee[] {
  const payees: Payee[] = []
  if (qr && qr.kind !== 'url' && qr.kind !== 'unknown') payees.push({ name: qr.pn ?? '', id: qr.pa ?? '', note: qr.tn ?? '' })
  if (payment) payees.push({ name: payment.name ?? '', id: payment.upiId ?? '', note: payment.note ?? '' })
  return payees
}

const unmask = (s: string) => s.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's')

/** A blood bank or a food bank is not a bank. */
export const dropPlainBanks = (text: string) => text.replace(PLAIN_BANKS, ' ')

/** The message or note names a company, but the money goes to someone else. Returns "Flipkart → Ramesh K". */
export function nameMismatch(input: CaseInput): string | false {
  const messages = input.messages.map((m) => cleanText(m.text))
  for (const { name, id, note } of payeesOf(input)) {
    const payee = tidyText(`${name} ${id.split('@')[0]}`).toLowerCase()
    if (!payee || gateways.some((g) => payee.includes(g))) continue
    for (const { label, names, word, asksToPay } of BRANDS) {
      const named = findMatch(cleanText(note), [word], false) ?? messages.find((t) => findMatch(t, [asksToPay], false))
      if (!named) continue
      // Short names such as LIC must start a word, so "public" does not count as LIC.
      const paysThem = names.some((n) => (n.length > 3 ? payee.includes(n) : new RegExp(`(?:^|[^a-z])${n}`).test(payee)))
      if (!paysThem) return `${label} → ${name || id}`
    }
  }
  return false
}

/** A company name with a digit swapped in (amaz0n) or one letter wrong (flipkrt). */
export function lookalikeBrand(input: CaseInput): string | false {
  const all = Object.values(brands).flat()
  for (const { name, id } of payeesOf(input)) {
    const words = tidyText(`${name} ${id.split('@')[0]}`).toLowerCase().split(/[^a-z0-9]+/)
    const fake = words.some((w) => {
      if (all.includes(w)) return false
      return all.includes(unmask(w)) || brand_typos.some((b) => distance(unmask(w), b) === 1)
    })
    if (fake) return id || name
  }
  return false
}

const noteRule = (words: string) => {
  const pattern = toRegex(words)
  return (input: CaseInput) => {
    for (const { note } of payeesOf(input)) {
      const hit = findMatch(cleanText(note), [pattern], false)
      if (hit) return hit
    }
    return false
  }
}
export const noteKyc = noteRule(note_kyc)
export const noteFee = noteRule(note_fee)
