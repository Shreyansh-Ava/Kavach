import { unknownLink } from './coded'
import rules from './rules.json'
import { findMatch, toRegex } from './text'

// A scam is made of parts: who they claim to be, what they want, and how they push.
// We look for the parts, so a reworded scam is still found. The words for each part are in rules.json.
interface PartWords { patterns: string[]; negatable?: boolean }

const PARTS = Object.entries(rules.parts as Record<string, PartWords>).map(([id, p]) => ({
  id, negatable: p.negatable ?? false, regexes: p.patterns.map(toRegex),
}))
const ORDINARY = rules.ordinary_asks.map(toRegex)

/** Finds the parts in one message, with the words that matched. */
export function findParts(message: string): Map<string, string> {
  // Ordinary asks (official app, branch) are taken out first, so they never count as a risky ask.
  const text = ORDINARY.reduce((t, ask) => t.replace(ask, ' '), message)
  const found = new Map<string, string>()
  for (const { id, regexes, negatable } of PARTS) {
    const words = findMatch(text, regexes, negatable)
    if (words) found.set(id, words)
  }
  // When the message shows a web address, the address decides, not the words "click here".
  const link = unknownLink(message)
  if (link) found.set('ask_link', link)
  else if (link === false) found.delete('ask_link')
  return found
}

/** Does the message want the user to do anything: pay, click, call, install, share a code? */
export const asksForSomething = (found: Map<string, string>) => [...found.keys()].some((part) => part.startsWith('ask_'))

/** A rule needs one part from every group. Returns the matched words, or undefined. */
export function matchParts(found: Map<string, string>, needs: string[][]): string | undefined {
  const hits = needs.map((group) => group.find((part) => found.has(part)))
  if (hits.includes(undefined)) return undefined
  return [...new Set(hits.map((part) => found.get(part!)!))].join(' … ')
}
