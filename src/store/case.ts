import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CallInfo, CaseInput, Message, ParsedQR, PaymentDetails } from '../types'

// One case = everything one scammer sent: messages, a call, a QR and a payment request.
interface CaseStore {
  input: CaseInput
  addMessage: (m: Message) => void
  setCall: (call: CallInfo) => void
  setQR: (qr: ParsedQR) => void
  setPayment: (payment: PaymentDetails) => void
  answerClaim: (claimTap: CaseInput['claimTap']) => void
  answerKnown: (knowsSender: boolean) => void
  startNew: () => void
}

const empty: CaseInput = { messages: [] }

export const useCase = create<CaseStore>()(
  persist(
    (set) => {
      // New evidence needs a fresh answer to "Do you know this person?"
      const add = (change: (old: CaseInput) => Partial<CaseInput>) =>
        set(({ input }) => ({ input: { ...input, ...change(input), knowsSender: undefined } }))
      return {
        input: empty,
        addMessage: (m) => add((old) => ({ messages: [...old.messages, m] })),
        setCall: (call) => add(() => ({ call })),
        // A new QR also needs a fresh answer to "What did they tell you?"
        setQR: (qr) => add(() => ({ qr, claimTap: undefined })),
        setPayment: (payment) => add(() => ({ payment })),
        answerClaim: (claimTap) => set(({ input }) => ({ input: { ...input, claimTap } })),
        answerKnown: (knowsSender) => set(({ input }) => ({ input: { ...input, knowsSender } })),
        startNew: () => set({ input: empty }),
      }
    },
    // Survives a page reload, and is gone when the tab closes. Nothing is uploaded.
    { name: 'kavach-case', storage: createJSONStorage(() => sessionStorage) },
  ),
)

export const isEmpty = (c: CaseInput) => !c.messages.length && !c.call && !c.qr && !c.payment
