import type { Report } from '../../types'
import { config } from './config'

// Reports go only to the edge function. The browser has no access to the reports table.
export async function submitReport(r: Report): Promise<{ ok: boolean }> {
  if (!config) return { ok: false }
  try {
    const res = await fetch(`${config.url}/functions/v1/submit-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: config.key },
      body: JSON.stringify(r),
    })
    return { ok: res.ok }
  } catch {
    return { ok: false } // offline
  }
}
