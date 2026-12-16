import rules from './rules.json'

// Cyrillic and Greek letters that look like English ones.
const LOOKALIKES: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ѕ: 's', ԁ: 'd', к: 'k',
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', І: 'I', Ѕ: 'S',
  ο: 'o', α: 'a', Ο: 'O', Α: 'A', Β: 'B', Ι: 'I',
}

// "R E F U N D" or "K.Y.C": three or more single letters in a row are one word.
const SPACED_OUT = /(?<![a-z0-9@/.])[a-z](?:[ .*_-][a-z]){2,}(?![a-z0-9@/])/gi

// "acc0unt bl0cked" is "account blocked". Links, UPI IDs and amounts like Rs10lakh stay as they are.
function undoNumberSwaps(word: string): string {
  if (/[@/]|\w\.\w|^(?:rs|inr)/i.test(word)) return word
  return word
    .replace(/(?<=[a-z])0+(?=[a-z])|\b0(?=tp\b)/gi, (zeros) => 'o'.repeat(zeros.length))
    .replace(/(?<=[a-z])3(?=[a-z])/gi, 'e')
    .replace(/(?<=[a-z])1(?=[aeiou])/gi, 'l') // b1ocked, c1ick
    .replace(/(?<=[a-z])1(?=[a-z])/gi, 'i') // exp1red
}

/** Payee names and IDs stop here: in "f1ipkart@ybl" the swapped digit is itself the warning sign. */
export function tidyText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[­​-‏⁠﻿]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[Ͱ-ӿԀ-ԯ]/g, (c) => LOOKALIKES[c] ?? c)
    .replace(/\s+/g, ' ')
    .trim()
}

/** Messages and notes also get their disguised words put back together. */
export const cleanText = (text: string) =>
  tidyText(text.replace(SPACED_OUT, (letters) => letters.replace(/[^a-z]/gi, ''))).replace(/\S+/g, undoNumberSwaps)

// Patterns get the same Unicode form as the text, or some Hindi letters would not match.
export const toRegex = (pattern: string) => new RegExp(pattern.normalize('NFKC'), 'giu')

const NEGATED_BEFORE = new RegExp(rules.negation.before.normalize('NFKC'), 'iu')
const NEGATED_AFTER = new RegExp(rules.negation.after.normalize('NFKC'), 'iu')

// "Never share your OTP" and "OTP kisi ko na batayein" are advice, not a scam.
function isNegated(text: string, start: number, end: number): boolean {
  // "Drugs were found, kisi ko mat batana" is a threat to stay quiet, so the comma ends the part we look at.
  const restOfSentence = text.slice(end, end + 25).split(/[.;!?।]|,\s*(?=kisi\b|किसी)/i)[0]
  return NEGATED_BEFORE.test(text.slice(0, start)) || NEGATED_AFTER.test(text.slice(start, end) + restOfSentence)
}

/** Returns the words that matched, or undefined. */
export function findMatch(text: string, patterns: RegExp[], negatable: boolean): string | undefined {
  for (const pattern of patterns) {
    for (const m of text.matchAll(pattern)) {
      if (!negatable || !isNegated(text, m.index, m.index + m[0].length)) return m[0]
    }
  }
  return undefined
}
