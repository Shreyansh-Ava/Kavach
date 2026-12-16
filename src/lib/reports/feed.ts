import { createClient } from '@supabase/supabase-js'
import { config } from './config'
import type { FeedRow } from './stats'

const db = config && createClient(config.url, config.key)

// Live updates, plus a check every 3 seconds in case the live connection drops.
export function watchFeed(onRows: (rows: FeedRow[]) => void, onStatus: (ok: boolean) => void): () => void {
  if (!db) return () => undefined
  const client = db
  let stopped = false
  let busy = false

  async function load() {
    if (busy) return
    busy = true
    const { data, error } = await client.from('public_feed').select('id, masked_target, scam_type, is_seed, created_at').order('created_at', { ascending: false }).limit(1000)
    busy = false
    if (stopped) return
    onStatus(!error)
    if (data) onRows(data)
  }

  void load()
  const timer = setInterval(load, 3000)
  const channel = client.channel('feed').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'public_feed' }, () => void load()).subscribe()
  return () => {
    stopped = true
    clearInterval(timer)
    void client.removeChannel(channel)
  }
}
