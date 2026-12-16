import type { ParsedQR } from '../../types'

const UPI_ID = /^[^@\s]+@[^@\s]+$/

/** Reads the text inside a QR. Anything we cannot trust comes back as "unknown". */
export function parseQR(raw: string): ParsedQR {
  const text = raw.trim()
  if (/^upi(:|%3a)/i.test(text)) return parseUpi(text, raw)
  if (text.startsWith('000201')) return parseEmv(text, raw)
  if (/^https?:\/\/\S+$/i.test(text)) return { kind: 'url', raw }
  return { kind: 'unknown', raw }
}

// ---- upi://pay and upi://mandate ----

function parseUpi(text: string, raw: string): ParsedQR {
  // Some apps encode the whole link, not only the values.
  const link = /^upi%3a/i.test(text) ? decode(text) : text
  const match = /^upi:\/\/(pay|mandate)\/?\?(.*)$/is.exec(link)
  if (!match) return { kind: 'unknown', raw }

  const fields = new Map<string, string>()
  for (const part of match[2].split('&')) {
    const [key, ...value] = part.split('=')
    const name = key.trim().toLowerCase()
    if (!fields.has(name)) fields.set(name, decode(value.join('=')).trim())
  }
  const pa = fields.get('pa') ?? ''
  if (!UPI_ID.test(pa)) return { kind: 'unknown', raw }

  return {
    kind: match[1].toLowerCase() === 'pay' ? 'upi_pay' : 'upi_mandate',
    raw,
    pa,
    pn: plain(fields.get('pn')),
    am: amount(fields.get('am')),
    tn: plain(fields.get('tn')),
    mc: plain(fields.get('mc')),
    recur: plain(fields.get('recur')),
    validityEnd: plain(fields.get('validityend')),
  }
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value // a stray % sign: keep the text as it is
  }
}

const plain = (value?: string) => value?.replace(/\+/g, ' ').trim() || undefined

/** No amount, zero or nonsense all mean "amount not set". */
function amount(value?: string): number | undefined {
  const digits = (value ?? '').trim().replace(/,/g, '')
  return /^\d+(\.\d+)?$/.test(digits) && Number(digits) > 0 ? Number(digits) : undefined
}

// ---- EMVCo / BharatQR: a chain of 2-digit tag, 2-digit length, value ----

function parseEmv(text: string, raw: string): ParsedQR {
  const tags = readTags(text)
  if (!tags || !crcMatches(text)) return { kind: 'unknown', raw }
  return {
    kind: 'emv',
    raw,
    pa: findUpiId(tags),
    pn: plain(tags.get('59')),
    am: amount(tags.get('54')),
    tn: plain(readTags(tags.get('62') ?? '')?.get('08')),
    mc: plain(tags.get('52')),
  }
}

function readTags(text: string): Map<string, string> | null {
  const tags = new Map<string, string>()
  let at = 0
  while (at < text.length) {
    const head = /^(\d\d)(\d\d)$/.exec(text.slice(at, at + 4))
    if (!head) return null
    const end = at + 4 + Number(head[2])
    if (end > text.length) return null
    tags.set(head[1], text.slice(at + 4, end))
    at = end
  }
  return tags
}

/** The UPI ID sits inside one of the merchant account templates, tags 26 to 51. */
function findUpiId(tags: Map<string, string>): string | undefined {
  for (let tag = 26; tag <= 51; tag++) {
    const inner = readTags(tags.get(String(tag)) ?? '')
    const id = [...(inner?.values() ?? [])].find((v) => UPI_ID.test(v))
    if (id) return id
  }
  return undefined
}

/** Tag 63 must come last. It is a CRC-16/CCITT-FALSE of everything before its value. */
function crcMatches(text: string): boolean {
  const match = /^(.*6304)([0-9a-f]{4})$/is.exec(text)
  return match !== null && crc16(match[1]) === parseInt(match[2], 16)
}

export function crc16(text: string): number {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff
  }
  return crc
}
