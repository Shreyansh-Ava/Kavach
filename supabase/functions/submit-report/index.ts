import { createClient } from 'npm:@supabase/supabase-js@2'
import { clean, mask } from './validate.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

// Supabase provides these itself. New projects use SUPABASE_SECRET_KEYS, older ones the service role key.
const newKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
const secret: string = newKeys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const db = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { persistSession: false } })

// The IP address is stored only as a keyed hash, so the table never holds the address itself.
async function hashIp(ip: string): Promise<string> {
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, text.encode(ip)))
  return Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function recent(column: 'device_id' | 'ip_hash', value: string): Promise<number> {
  const since = new Date(Date.now() - 60_000).toISOString()
  const { count, error } = await db.from('reports').select('id', { count: 'exact', head: true }).eq(column, value).gte('created_at', since)
  if (error) throw error
  return count ?? 0
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' })

  const raw = await req.text()
  if (raw.length > 1000) return reply(413, { error: 'Report too large' })
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return reply(400, { error: 'Not valid JSON' })
  }
  const report = clean(body)
  if (!report) return reply(400, { error: 'Report refused: unexpected or wrong fields' })

  try {
    const ip_hash = await hashIp(req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown')
    // The device limit is tight. The IP limit is loose, because everyone on one wifi can share an address.
    if ((await recent('device_id', report.device_id)) >= 5) return reply(429, { error: 'Too many reports from this device' })
    if ((await recent('ip_hash', ip_hash)) >= 60) return reply(429, { error: 'Too many reports from this network' })

    const saved = await db.from('reports').insert({ ...report, ip_hash })
    if (saved.error) throw saved.error
    const shown = await db.from('public_feed').insert({ masked_target: mask(report.target), scam_type: report.scam_type })
    if (shown.error) throw shown.error
    return reply(200, { ok: true })
  } catch (e) {
    console.error(e)
    return reply(500, { error: 'Could not save the report' })
  }
})
