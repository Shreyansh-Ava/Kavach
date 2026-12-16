import type { CaseInput, Flag, Verdict } from '../types'
import { asksToAct, claimsReceive, codedRules, movesMoney, wantsSomething } from './coded'
import { CUT_OFF, wordingChance } from './model'
import { asksForSomething, findParts, matchParts } from './parts'
import rulesFile from './rules.json'
import { cleanText, findMatch, toRegex } from './text'

interface Rule {
  id: string; category: string; weight: number; en: string; hi: string
  type: string // text | parts | coded | model | later
  hard?: boolean; negatable?: boolean; source?: string; patterns?: string[]; needs?: string[][]
}

const rules = (rulesFile.rules as Rule[]).map((r) => ({ ...r, regexes: (r.patterns ?? []).map(toRegex) }))
const modelRule = rules.find((r) => r.type === 'model')!
const isHard = new Set(rules.filter((r) => r.hard).map((r) => r.id))

// The numbered steps follow scoring.order in rules.json.
export function analyze(input: CaseInput): Verdict {
  const start = performance.now()

  // 1. Clean the text
  const notes = [input.qr?.tn, input.payment?.note].filter((n) => n !== undefined)
  const texts = [...input.messages.map((m) => m.text), ...notes].map(cleanText)

  // 2, 3 and 4. Run text, parts and coded rules; each rule counts once
  const flags: Flag[] = []
  const parts = texts.map(findParts)
  for (const rule of rules) {
    let hit: boolean | string = false
    if (rule.type === 'text') {
      for (const text of texts) hit ||= findMatch(text, rule.regexes, rule.negatable ?? false) ?? false
    } else if (rule.type === 'parts') {
      for (const found of parts) hit ||= matchParts(found, rule.needs!) ?? false
    } else if (rule.type === 'coded') {
      hit = codedRules[rule.id](input)
    }
    if (!hit) continue
    const { id, category, weight, en, hi, source } = rule
    flags.push({ id, category, weight, en, hi, source, matched: hit === true ? undefined : hit })
  }
  flags.sort((a, b) => b.weight - a.weight)

  // 5. Highest weight in each category
  const strongest = new Map<string, number>()
  for (const f of flags) strongest.set(f.category, Math.max(f.weight, strongest.get(f.category) ?? 0))

  // 6, 7 and 8. Combine, apply the hard floor, round, pick the band
  let score = 100 * (1 - [...strongest.values()].reduce((left, w) => left * (1 - w), 1))
  if (flags.some((f) => isHard.has(f.id))) score = Math.max(score, rulesFile.scoring.hard_floor)
  score = Math.round(score)

  // 9. The small model speaks only if a message asks for something. It can lift a quiet case to
  // "Not sure", never to "Danger": that always needs a rule.
  const modelScore = 100 * modelRule.weight
  if (score < modelScore && texts.some((t, i) => (asksForSomething(parts[i]) || wantsSomething(t)) && wordingChance(t) >= CUT_OFF)) {
    score = modelScore
    const { id, category, weight, en, hi } = modelRule
    flags.push({ id, category, weight, en, hi })
  }
  const band = rulesFile.bands.find((b) => score >= b.min)!

  // The strongest flag that belongs to a scam type decides the name and the action
  const typeOf = (f: Flag) => rulesFile.scam_types.find((t) => t.rules.includes(f.id))
  const scam = flags.map(typeOf).find((t) => t !== undefined)

  return {
    score,
    band: band.id as Verdict['band'],
    scamType: scam?.id,
    scamNameEn: scam?.nameEn,
    scamNameHi: scam?.nameHi,
    flags,
    actionEn: scam?.actionEn ?? band.en,
    actionHi: scam?.actionHi ?? band.hi,
    askKnownSender: input.knowsSender === undefined && band.id !== 'danger' && asksToAct(input),
    money: moneyOf(input),
    ms: performance.now() - start,
  }
}

function moneyOf(input: CaseInput): Verdict['money'] {
  if (!movesMoney(input)) return undefined
  const { qr, payment } = input
  const isQR = qr !== undefined && qr.kind !== 'url' && qr.kind !== 'unknown'
  return {
    claim: claimsReceive(input) ? 'receive' : 'none',
    direction: 'out',
    amount: isQR ? qr.am : payment?.amount,
    payee: isQR ? (qr.pn ?? qr.pa) : (payment?.name ?? payment?.upiId),
    repeats: qr?.kind === 'upi_mandate',
  }
}
