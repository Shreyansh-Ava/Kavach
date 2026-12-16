export interface FeedRow { id: number; masked_target: string | null; scam_type: string; is_seed: boolean; created_at: string }

// The same IDs as scam_types in src/engine/rules.json.
const names: Record<string, string> = {
  refund_qr: 'Refund QR', advance_fee: 'Pay a fee first', fake_collect: 'Fake payment request',
  remote_access: 'Fake app or screen sharing', otp_theft: 'OTP or PIN theft', digital_arrest: 'Fake police',
  electricity: 'Electricity cut threat', kyc: 'Fake KYC', wrong_transfer: 'Sent by mistake', prize: 'Lottery or prize',
  job: 'Online task job', investment: 'Guaranteed profit', fake_relative: 'Fake relative', autopay: 'Hidden autopay',
  other: 'Other',
}
export const knownScamTypes = Object.keys(names)
export const scamName = (id: string) => names[id] ?? id.replace(/_/g, ' ')

export function todayStats(rows: FeedRow[], now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const isToday = (r: FeedRow) => new Date(r.created_at) >= start
  const today = rows.filter(isToday)

  const counts = new Map<string, number>()
  for (const r of today) counts.set(r.scam_type, (counts.get(r.scam_type) ?? 0) + 1)
  const topTypes = [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count).slice(0, 5)

  // An ID is new if no earlier day in the feed has it. IDs are masked, so two that look alike count as one.
  const older = new Set(rows.filter((r) => !isToday(r)).map((r) => r.masked_target))
  const newIds = new Set(today.map((r) => r.masked_target).filter((t) => t && !older.has(t))).size
  return { total: today.length, seeds: today.filter((r) => r.is_seed).length, topTypes, newIds }
}
