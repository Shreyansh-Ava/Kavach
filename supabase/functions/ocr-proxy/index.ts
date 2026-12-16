// Reads the text in a screenshot with Google Cloud Vision.
// The key stays in the function's secrets: GOOGLE_VISION_KEY.
// Deploy with --no-verify-jwt, like submit-report, because publishable keys are not JWTs.
// The picture and its text are never saved or logged.

const MAX_BYTES = 300 * 1024
const CALLS_PER_MINUTE = 20
const VISION_URL = 'https://vision.googleapis.com/v1/images:annotate'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-device-id',
}

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

// Kept in memory, so each running copy of the function counts on its own.
const calls = new Map<string, number[]>()

function overLimit(device: string): boolean {
  const now = Date.now()
  if (calls.size > 5000) calls.clear()
  const recent = (calls.get(device) ?? []).filter((t) => now - t < 60_000)
  if (recent.length >= CALLS_PER_MINUTE) return true
  calls.set(device, [...recent, now])
  return false
}

/** Stops reading as soon as the file is too big. */
async function readBody(req: Request): Promise<Uint8Array | null> {
  const bytes = new Uint8Array(MAX_BYTES)
  let size = 0
  for await (const chunk of req.body ?? []) {
    if (size + chunk.length > MAX_BYTES) return null
    bytes.set(chunk, size)
    size += chunk.length
  }
  return bytes.subarray(0, size)
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary)
}

async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST' })

  const device = req.headers.get('x-device-id') ?? ''
  if (!/^[\w-]{8,64}$/.test(device)) return reply(400, { error: 'Missing device ID' })
  if (overLimit(device)) return reply(429, { error: 'Too many pictures. Wait a minute.' })

  const image = await readBody(req)
  if (!image) return reply(413, { error: 'The picture is over 300 KB' })
  if (image[0] !== 0xff || image[1] !== 0xd8) return reply(415, { error: 'Send a JPEG' })

  const key = Deno.env.get('GOOGLE_VISION_KEY')
  if (!key) return reply(503, { error: 'OCR is not set up' })

  try {
    const answer = await fetch(VISION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        requests: [{
          image: { content: toBase64(image) },
          features: [{ type: 'TEXT_DETECTION' }],
          imageContext: { languageHints: ['hi', 'en'] },
        }],
      }),
      signal: AbortSignal.timeout(4000),
    })
    const result = (await answer.json()).responses?.[0]
    if (!answer.ok || !result || result.error) return reply(502, { error: 'OCR failed' })
    return reply(200, { text: result.fullTextAnnotation?.text ?? '' })
  } catch {
    return reply(502, { error: 'OCR failed' })
  }
}

Deno.serve(handle)
