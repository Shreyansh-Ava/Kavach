// Turns a message into numbers. The app and train.mjs both use this file, so they always agree.
export const SLOTS = 2 ** 14

// A short fixed recipe (FNV-1a) that sends any piece of text to one of the slots.
function slotOf(piece: string): number {
  let h = 2166136261
  for (let i = 0; i < piece.length; i++) h = Math.imul(h ^ piece.charCodeAt(i), 16777619)
  return (h >>> 0) % SLOTS
}

/** The slots for every 2 to 5 letter piece of a word, and every pair of words. Digits all become 0. */
export function features(cleanedText: string): number[] {
  const words = cleanedText.toLowerCase().replace(/\p{Nd}/gu, '0').split(' ')
  const slots = new Set<number>()
  words.forEach((word, i) => {
    const padded = ` ${word} `
    for (let size = 2; size <= 5; size++) {
      for (let at = 0; at + size <= padded.length; at++) slots.add(slotOf(padded.slice(at, at + size)))
    }
    if (i > 0) slots.add(slotOf(`${words[i - 1]}|${word}`))
  })
  return [...slots]
}
