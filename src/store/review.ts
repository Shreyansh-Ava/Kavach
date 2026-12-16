import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CaseInput, Verdict } from '../types'

// Answers that a user said were wrong. They stay on this phone and never change a score:
// a person reads them on /review and decides whether a rule needs fixing.
export interface WrongAnswer {
  id: string
  at: string
  input: CaseInput
  score: number
  band: Verdict['band']
  userSays: 'genuine' | 'scam'
  decision?: 'fix_rule' | 'answer_was_right'
}

interface ReviewStore {
  items: WrongAnswer[]
  add: (input: CaseInput, v: Verdict) => void
  decide: (id: string, decision: WrongAnswer['decision']) => void
  remove: (id: string) => void
  clear: () => void
}

export const useReview = create<ReviewStore>()(
  persist(
    (set) => ({
      items: [],
      add: (input, { score, band }) => set(({ items }) => {
        const at = new Date().toISOString()
        const userSays = band === 'no_signs' ? 'scam' : 'genuine'
        return { items: [{ id: `${at}-${items.length}`, at, input, score, band, userSays }, ...items] }
      }),
      decide: (id, decision) => set(({ items }) => ({ items: items.map((i) => (i.id === id ? { ...i, decision } : i)) })),
      remove: (id) => set(({ items }) => ({ items: items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
    }),
    { name: 'kavach-review' },
  ),
)
