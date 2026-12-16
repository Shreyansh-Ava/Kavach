import type { CaseInput, Report, Verdict } from '../../types'

const mobile = /(?<!\d)(?:\+?91[ -]?)?([6-9]\d{4})[ -]?(\d{5})(?!\d)/

// A random ID for rate limits. It is not linked to a name, number or account.
function deviceId(): string {
  const saved = localStorage.getItem('kavach-device')
  if (saved) return saved
  // Not crypto.randomUUID(): phones block it when the app is opened over plain http on local wifi.
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  const id = hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
  localStorage.setItem('kavach-device', id)
  return id
}

// What is being reported: the UPI ID if there is one, otherwise a phone number from the message.
export function findTarget(c: CaseInput): Pick<Report, 'target' | 'targetType'> {
  const upi = c.payment?.upiId ?? c.qr?.pa
  if (upi?.includes('@')) return { target: upi.trim().toLowerCase(), targetType: 'upi' }
  for (const m of c.messages) {
    const found = m.text.match(mobile)
    if (found) return { target: found[1] + found[2], targetType: 'phone' }
  }
  return { targetType: 'none' }
}

// The message text is deliberately left out.
export function reportFromCase(c: CaseInput, v: Verdict): Report {
  return { ...findTarget(c), scamType: v.scamType ?? 'other', score: v.score, deviceId: deviceId() }
}
