import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Person { name: string; phone: string }

// The trusted contact is saved on this phone only.
export const usePerson = create<{ person?: Person; save: (p?: Person) => void }>()(
  persist((set) => ({ person: undefined, save: (person) => set({ person }) }), { name: 'kavach-person' }),
)

// WhatsApp links need the country code and digits only. Ten digits means an Indian number.
export function toWhatsAppNumber(input: string): string | null {
  const digits = input.replace(/\D/g, '').replace(/^0+/, '')
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`
  return input.trim().startsWith('+') || digits.startsWith('91') ? (/^\d{11,15}$/.test(digits) ? digits : null) : null
}
