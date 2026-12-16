export interface CleanReport {
  target: string | null
  target_type: 'upi' | 'phone' | 'none'
  scam_type: string
  score: number
  device_id: string
}

const allowed = new Set(['target', 'targetType', 'scamType', 'score', 'deviceId'])
// The same IDs as scam_types in src/engine/rules.json. A test checks that the two lists match.
export const scamTypes = new Set([
  'refund_qr', 'advance_fee', 'fake_collect', 'remote_access', 'otp_theft', 'digital_arrest', 'electricity', 'kyc',
  'wrong_transfer', 'prize', 'job', 'investment', 'fake_relative', 'autopay', 'other',
])
const shapes = {
  upi: /^[a-z0-9._-]{2,64}@[a-z0-9.-]{2,32}$/,
  phone: /^[6-9]\d{9}$/,
}

// Returns null for anything unexpected. An extra field, such as message text, is refused and never stored.
export function clean(body: unknown): CleanReport | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null
  const b = body as Record<string, unknown>
  if (Object.keys(b).some((k) => !allowed.has(k))) return null

  const { target, targetType, scamType, score, deviceId } = b
  if (typeof scamType !== 'string' || !scamTypes.has(scamType)) return null
  if (typeof score !== 'number' || !Number.isInteger(score) || score < 0 || score > 100) return null
  if (typeof deviceId !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(deviceId)) return null

  const rest = { scam_type: scamType, score, device_id: deviceId }
  if (targetType === 'none') return target == null ? { target: null, target_type: 'none', ...rest } : null
  if (targetType !== 'upi' && targetType !== 'phone') return null
  if (typeof target !== 'string' || !shapes[targetType].test(target.toLowerCase())) return null
  return { target: target.toLowerCase(), target_type: targetType, ...rest }
}

// sbi.kyc@ybl becomes sbi****@ybl, and 9876543210 becomes 98****10.
export function mask(target: string | null): string | null {
  if (!target) return null
  const [name, bank] = target.split('@')
  if (!bank) return `${name.slice(0, 2)}****${name.slice(-2)}`
  return `${name.slice(0, name.length > 4 ? 3 : 1)}****@${bank}`
}
