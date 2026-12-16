import { distance } from 'fastest-levenshtein'
import { parse } from 'tldts'
import type { CaseInput } from '../types'
import { dropPlainBanks, lookalikeBrand, nameMismatch, noteFee, noteKyc } from './payee'
import rules from './rules.json'
import { cleanText, findMatch, toRegex } from './text'

// Each function is one coded rule from rules.json. Its "logic" sentence there says what it checks.
// It returns false, true, or the words that set it off.
type Result = boolean | string
type CodedRule = (input: CaseInput) => Result

const BANK = toRegex(rules.words.bank)
const OFFICIAL = toRegex(rules.words.official)
const INVEST = toRegex(rules.words.invest)
const RECEIVE = rules.claims.receive.map(toRegex)
const ASKS_MONEY = rules.claims.asks_money.map(toRegex)
const ASKS_TO_ACT = rules.claims.asks_to_act.map(toRegex)
const TOPICS = rules.claims.topics.map(toRegex)
const REQUESTS = rules.claims.requests.map(toRegex)

const has = (text: string, word: RegExp) => findMatch(text, [word], false) !== undefined
const messageTexts = (input: CaseInput) => input.messages.map((m) => cleanText(m.text))
const isPaymentQR = (input: CaseInput) =>
  input.qr?.kind === 'upi_pay' || input.qr?.kind === 'emv' || input.qr?.kind === 'upi_mandate'
const isOpenCollect = (input: CaseInput) => input.payment?.kind === 'collect' && input.payment.userStarted !== true

export const movesMoney = (input: CaseInput) => isPaymentQR(input) || input.payment !== undefined

/** Does anything in the case promise that the user will get money? */
export function claimsReceive(input: CaseInput): boolean {
  if (input.claimTap === 'receive' || input.call?.scanToReceive) return true
  if (messageTexts(input).some((t) => findMatch(t, RECEIVE, true))) return true
  const notes = [input.qr?.tn, input.payment?.kind === 'collect' ? input.payment.note : undefined]
  return notes.some((n) => /\b(refund|cashback|prize)\b/i.test(n ?? '') || findMatch(cleanText(n ?? ''), RECEIVE, true))
}

export function asksForMoney(input: CaseInput): boolean {
  return isOpenCollect(input) || messageTexts(input).some((t) => findMatch(t, ASKS_MONEY, true))
}

/**
 * Does one message want something from the user? It either names the act (pay, scan, click), or it makes any request
 * about money, an account, a code, the police, a bill or a parcel. This does not need to know the scam.
 */
export const wantsSomething = (text: string) =>
  findMatch(text, ASKS_TO_ACT, true) !== undefined ||
  (findMatch(text, TOPICS, false) !== undefined && findMatch(text, REQUESTS, true) !== undefined)

/** Does anything in the case want something from the user? Then we must ask who sent it. */
export function asksToAct(input: CaseInput): boolean {
  return asksForMoney(input) || input.qr?.kind === 'url' || messageTexts(input).some(wantsSomething)
}

/** Finds a bank-like word in a name or UPI ID. Reads sb1 as sbi. */
function impersonatedWord(text: string): string | undefined {
  const lower = dropPlainBanks(cleanText(text).toLowerCase())
  const unmasked = lower.replace(/0/g, 'o').replace(/1/g, 'i').replace(/5/g, 's')
  const words = `${lower} ${unmasked}`.split(/[^a-z]+/)
  return words.find(
    (w) =>
      rules.words.impersonated.includes(w) ||
      rules.words.lookalike_targets.some((brand) => distance(w, brand) === 1),
  )
}

const directionConflict: CodedRule = (input) => movesMoney(input) && claimsReceive(input)
const callScanToReceive: CodedRule = (input) => input.call?.scanToReceive ?? false
const feeTap: CodedRule = (input) => input.claimTap === 'fee_to_receive'
const callPinOtp: CodedRule = (input) => input.call?.askedPinOtp ?? false
const callApp: CodedRule = (input) => input.call?.askedApp ?? false
const callPolice: CodedRule = (input) => input.call?.police ?? false
const callerMobile: CodedRule = (input) => Boolean(input.call?.claimedOfficial && input.call.fromMobile)
const collectUnexpected: CodedRule = (input) => isOpenCollect(input)
const mandateRepeats: CodedRule = (input) => input.qr?.kind === 'upi_mandate'
const unknownRequester: CodedRule = (input) => input.knowsSender === false && asksToAct(input)

const collectImpersonates: CodedRule = (input) => {
  if (!isOpenCollect(input)) return false
  const { name = '', upiId = '', note = '' } = input.payment!
  return impersonatedWord(`${name} ${upiId.split('@')[0]} ${note}`) !== undefined && (name || upiId || note)
}

const lookalikeId: CodedRule = (input) => {
  const payees = [
    { id: isPaymentQR(input) ? input.qr?.pa : undefined, name: input.qr?.pn },
    { id: input.payment?.upiId, name: input.payment?.name },
  ]
  for (const { id = '', name = '' } of payees) {
    const [user, handle = ''] = id.toLowerCase().split('@')
    if (/[^\x00-\x7f]/.test(id)) return id
    if (handle.startsWith('valid')) continue
    const word = impersonatedWord(`${user} ${name}`)
    if (word && handle !== word && handle !== `${word}bank`) return id || name
  }
  return false
}

const investNotValid: CodedRule = (input) => {
  const ids = [isPaymentQR(input) ? input.qr?.pa : undefined, input.payment?.upiId]
  const badId = ids.find((id) => id && !id.toLowerCase().split('@')[1]?.startsWith('valid'))
  const texts = [...messageTexts(input), input.qr?.pn, input.qr?.tn, input.payment?.name, input.payment?.note]
  return badId !== undefined && texts.some((t) => t && has(t, INVEST)) && badId
}

const senderMobile: CodedRule = (input) =>
  input.messages.some((m) => m.sender === 'mobile' && has(cleanText(m.text), OFFICIAL))

// Full links, links with a path, and bare names on common endings. Skips UPI IDs and emails.
const LINK =
  /(?<![@\w.-])(?:https?:\/\/[^\s]+|(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s]*|(?:[a-z0-9-]+\.)+(?:com|in|net|org|co|xyz|info|online|site|top|app|link|live)\b(?![\w.-]*@))/gi

/** Returns the first link that is not on an official or well-known website. False: every link is known. Undefined: no link. */
export function unknownLink(text: string): string | false | undefined {
  let known: false | undefined
  for (const [link] of text.matchAll(LINK)) {
    const { hostname, domain, isIcann } = parse(link)
    if (!hostname || !isIcann) continue
    const listed = [...rules.words.official_domains, ...rules.words.known_domains].includes(domain ?? '')
    if (!listed && !/\.(?:bank|gov|nic)\.in$/.test(hostname)) return link
    known = false
  }
  return known
}

const bankLink: CodedRule = (input) => {
  const texts = messageTexts(input)
  if (input.qr?.kind === 'url') texts.push(cleanText(input.qr.raw))
  for (const text of texts) {
    if (!has(text, BANK)) continue
    for (const [link] of text.matchAll(LINK)) {
      const { hostname, domain, isIcann } = parse(link)
      if (!hostname || !isIcann) continue
      const official = hostname.endsWith('.bank.in') || rules.words.official_domains.includes(domain ?? '')
      if (!official) return link
    }
  }
  return false
}

export const codedRules: Record<string, CodedRule> = {
  direction_conflict: directionConflict,
  call_scan_to_receive: callScanToReceive,
  fee_tap: feeTap,
  collect_impersonates: collectImpersonates,
  collect_unexpected: collectUnexpected,
  call_app: callApp,
  call_pin_otp: callPinOtp,
  call_police: callPolice,
  invest_not_valid: investNotValid,
  bank_link: bankLink,
  lookalike_id: lookalikeId,
  lookalike_brand: lookalikeBrand,
  name_mismatch: nameMismatch,
  note_kyc: noteKyc,
  note_fee: noteFee,
  caller_mobile: callerMobile,
  sender_mobile: senderMobile,
  unknown_requester: unknownRequester,
  mandate_repeats: mandateRepeats,
}
