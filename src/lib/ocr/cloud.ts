const TIMEOUT_MS = 4000
const URL_BASE = import.meta.env.VITE_SUPABASE_URL
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
// Off until the ocr-proxy function is deployed. While it is off, no picture leaves the phone.
const CLOUD_ON = import.meta.env.VITE_CLOUD_OCR === 'on'

/** Sends the picture to our ocr-proxy function. Throws when offline, refused or slower than 4 seconds. */
export async function readInCloud(jpeg: Blob): Promise<string> {
  if (!CLOUD_ON || !navigator.onLine || !URL_BASE || !ANON_KEY) throw new Error('Cloud reading is not available')
  const response = await fetch(`${URL_BASE}/functions/v1/ocr-proxy`, {
    method: 'POST',
    headers: {
      apikey: ANON_KEY, // not sent as a login token: the new publishable keys are not JWTs
      'Content-Type': 'image/jpeg',
      'x-device-id': deviceId(),
    },
    body: jpeg,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`ocr-proxy answered ${response.status}`)
  const { text } = await response.json()
  if (typeof text !== 'string') throw new Error('ocr-proxy sent no text')
  return text
}

/** A random ID kept on this phone, only used to count calls. Reports use the same one. */
function deviceId(): string {
  const saved = localStorage.getItem('kavach-device')
  if (saved) return saved
  const id = crypto.randomUUID()
  localStorage.setItem('kavach-device', id)
  return id
}
