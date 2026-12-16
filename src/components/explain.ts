import type { Flag, Verdict } from '../types'

export interface Reason { flag: Flag; points: number; repeat: boolean; byModel: boolean }

/**
 * Splits the score into points, one part for each reason. The points always add up to the score.
 * Each new reason takes its share of what is left up to 100, so two weak reasons never act like a certain one.
 */
export function explain({ flags, score }: Pick<Verdict, 'flags' | 'score'>): { reasons: Reason[]; floor: number } {
  const seen = new Set<string>()
  let left = 1
  let shown = 0
  const reasons = flags.map((flag) => {
    const byModel = flag.category === 'model'
    const repeat = seen.has(flag.category) // the same kind of reason counts once
    seen.add(flag.category)
    // The model is never mixed into the sum. It lifts a quiet case up to its own score.
    if (!repeat && !byModel) left *= 1 - flag.weight
    const total = byModel ? score : Math.min(score, Math.round(100 * (1 - left)))
    const points = total - shown
    shown = total
    return { flag, points, repeat, byModel }
  })
  // Anything still missing comes from a certain sign, which puts the score at 85 or more.
  return { reasons, floor: score - shown }
}
