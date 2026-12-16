import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { config } from '../lib/reports/config'
import { watchFeed } from '../lib/reports/feed'
import { scamName, todayStats, type FeedRow } from '../lib/reports/stats'

const time = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export default function Dashboard() {
  const [rows, setRows] = useState<FeedRow[]>()
  const [online, setOnline] = useState(true)
  useEffect(() => watchFeed(setRows, setOnline), [])

  if (!config) {
    return <Shell><p className="rounded-xl bg-caution p-4 text-lg">Supabase is not connected. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env, then restart.</p></Shell>
  }
  if (!rows) return <Shell><p className="text-lg">{online ? 'Loading reports…' : 'Could not load reports. Trying again every 3 seconds.'}</p></Shell>

  const { total, seeds, topTypes, newIds } = todayStats(rows)
  const most = topTypes[0]?.count ?? 1

  return (
    <Shell>
      {!online && <p role="alert" className="mb-4 rounded-xl bg-caution p-3 text-lg">Connection lost. Showing the last reports received.</p>}
      <div className="grid gap-8 md:grid-cols-[3fr_2fr]">
        <section>
          <h2 className="font-sign text-2xl">Most reported today</h2>
          {topTypes.length === 0 && <p className="mt-2 text-lg">No reports yet today. Check a message and press Report to add one.</p>}
          <ul className="mt-3 space-y-3">
            {topTypes.map((t) => (
              <li key={t.id}>
                <div className="flex justify-between text-lg"><span>{scamName(t.id)}</span><b className="font-sign">{t.count}</b></div>
                <div className="h-5 rounded-r bg-board transition-[width] duration-500" style={{ width: `${(t.count / most) * 100}%` }} />
              </li>
            ))}
          </ul>
        </section>
        <dl className="grid grid-cols-2 gap-4 self-start md:grid-cols-1">
          <div className="border-l-8 border-caution pl-4"><dt className="text-lg">Reports today</dt><dd className="font-sign text-5xl leading-tight">{total}</dd></div>
          <div className="border-l-8 border-caution pl-4"><dt className="text-lg">New reported IDs today</dt><dd className="font-sign text-5xl leading-tight">{newIds}</dd></div>
          {seeds > 0 && <p className="col-span-full text-base">{seeds} of today’s reports are demo data.</p>}
        </dl>
      </div>

      <section className="mt-10">
        <h2 className="font-sign text-2xl">Latest reports</h2>
        <ul className="mt-2" aria-live="polite">
          {rows.slice(0, 15).map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-4 border-t border-road/20 py-2 text-lg">
              <span className="min-w-44 font-sign">{scamName(r.scam_type)}</span>
              <span className="break-all">{r.masked_target ?? 'No ID given'}</span>
              {r.is_seed && <span className="rounded bg-kerb px-2 text-base">demo data</span>}
              <time dateTime={r.created_at} className="ml-auto text-base">{time(r.created_at)}</time>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-6 text-base">“Reported” means a user sent it to us. It is not proof that the ID belongs to a fraudster.</p>
      <Link to="/review" className="mt-2 flex min-h-12 items-center text-lg underline underline-offset-4">Review wrong answers saved on this phone</Link>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="font-sign text-4xl">Scams reported today</h1>
        <Link to="/" className="flex min-h-12 items-center text-lg underline underline-offset-4">Check something</Link>
      </header>
      {children}
    </main>
  )
}
