import type { CaseInput, Verdict } from '../types'

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

export const bandText = {
  danger: { hi: 'खतरा', en: 'Danger' },
  not_sure: { hi: 'पक्का नहीं', en: 'Not sure' },
  no_signs: { hi: 'चेतावनी का निशान नहीं मिला', en: 'No warning signs found' },
}

// One sentence to say before hanging up. It ends the talk; it does not start a debate.
const sayLines: Record<string, { hi: string; en: string }> = {
  electricity: { hi: 'मुझे खुद बिजली दफ्तर जाकर पूछना है।', en: 'I need to ask at the electricity office myself.' },
  digital_arrest: { hi: 'मुझे थाने जाकर बात करनी है।', en: 'I need to talk at the police station.' },
  refund_qr: { hi: 'पैसे लेने के लिए स्कैन नहीं करना पड़ता।', en: 'Nobody needs to scan to get money.' },
  remote_access: { hi: 'मुझे कोई ऐप नहीं डालना।', en: 'I do not want to install any app.' },
  wrong_transfer: { hi: 'अपने बैंक से पैसे वापस माँगिए।', en: 'Ask your bank to return the money.' },
}
export const sayThen = (scamType?: string) =>
  sayLines[scamType ?? ''] ?? { hi: 'मुझे खुद बैंक जाकर बात करनी है।', en: 'I need to talk at the bank myself.' }

// "evil.com" becomes "evil[.]com", so WhatsApp does not turn it into a link.
export const unlink = (s: string) => s.replace(/\./g, '[.]')

export function familyMessage(v: Verdict): string {
  const band = bandText[v.band].hi
  const lines = ['मुझे पैसे भेजने को कहा गया है। भेजने से पहले आपसे पूछना है।']
  if (v.money) {
    lines.push(`रकम: ${v.money.amount === undefined ? 'लिखी नहीं है' : rupees(v.money.amount)}`)
    if (v.money.payee) lines.push(`किसे: ${unlink(v.money.payee)}`)
  }
  lines.push(`कवच ऐप का जवाब: ${band} (${v.score}/100)`)
  const top = [...v.flags].sort((a, b) => b.weight - a.weight)[0]
  if (top) lines.push(`वजह: ${top.hi}`)
  lines.push('कृपया मुझे अभी फ़ोन करें।')
  return lines.join('\n')
}

// Ready to read out to 1930 or paste into cybercrime.gov.in.
export function complaintSummary(c: CaseInput, v: Verdict, now = new Date()): string {
  const out = [`UPI fraud details, written ${now.toLocaleString('en-IN')}`]
  if (v.scamNameEn) out.push(`Type: ${v.scamNameEn}`)
  if (c.qr) out.push(`QR: ${c.qr.pa ?? c.qr.raw}${c.qr.pn ? `, name ${c.qr.pn}` : ''}${c.qr.am !== undefined ? `, ${rupees(c.qr.am)}` : ''}`)
  if (c.payment) out.push(`Payment ${c.payment.kind === 'collect' ? 'request' : 'details'}: ${[c.payment.upiId, c.payment.name, c.payment.amount !== undefined && rupees(c.payment.amount), c.payment.note].filter(Boolean).join(', ')}`)
  c.messages.forEach((m, i) => out.push(`Message ${i + 1}: ${m.text}`))
  if (c.call) out.push(`Call: ${[c.call.claimedOfficial && 'claimed to be official', c.call.fromMobile && 'from a mobile number', c.call.askedPinOtp && 'asked for PIN or OTP', c.call.askedApp && 'asked to install an app', c.call.police && 'threatened police action', c.call.scanToReceive && 'asked to scan a QR to get money'].filter(Boolean).join(', ') || 'no details'}`)
  out.push('To add: time of payment, amount paid, UTR number from the UPI app, my bank name')
  return out.join('\n')
}
