import { features } from './features'
import file from './weights.json'

// A small model that learned how scam messages are worded. It runs on the phone, with no network.
// It can only say "this wording looks like a scam". What we do with that is decided in engine/index.ts.
const weights = Int8Array.from(atob(file.weights), (c) => c.charCodeAt(0))

export const CUT_OFF = 0.5

/** The chance, from 0 to 1, that the wording is a scam. */
export function wordingChance(cleanedText: string): number {
  const slots = features(cleanedText)
  const sum = slots.reduce((total, slot) => total + weights[slot], 0) * file.scale
  return 1 / (1 + Math.exp(-(file.bias + sum / Math.sqrt(slots.length))))
}
