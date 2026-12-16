import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Reasons } from '../components/Reasons'
import { bandText } from '../components/text'
import { analyze } from '../parts'
import { useReview, type WrongAnswer } from '../store/review'
import type { CaseInput } from '../types'

// For a reviewer: which answers were wrong, and which rule caused them.
export default function Review() {
  const { items, decide, remove, clear } = useReview()
  const [copied, setCopied] = useState<boolean>()
  const [sure, setSure] = useState(false)

  const falseAlarms = items.filter((i) => i.userSays === 'genuine')
  const open = items.filter((i) => !i.decision).length
  const causes = topCauses(falseAlarms.filter((i) => i.decision !== 'answer_was_right'))

  return (
    <main lang="en" className="mx-auto max-w-3xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6">
        <h1 className="font-sign text-4xl leading-tight">Wrong answers to review</h1>
        <Link to="/" className="flex min-h-12 items-center text-lg underline underline-offset-4">Check something</Link>
      </header>

      {items.length === 0 ? (
        <p className="rounded-xl bg-kerb p-4 text-lg">Nothing to review on this phone. After a check, press “Wrong answer?” and it will appear here with every rule that fired.</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-4">
            <Count label="False alarms" n={falseAlarms.length} />
            <Count label="Missed scams" n={items.length - falseAlarms.length} />
            <Count label="Not decided" n={open} />
          </dl>

          {causes.length > 0 && (
            <section className="mt-8">
              <h2 className="font-sign text-2xl">Reasons behind the false alarms</h2>
              <ul className="mt-2">
                {causes.map((c) => (
                  <li key={c.id} className="flex gap-4 border-t border-road/20 py-2 text-lg">
                    <b className="w-8 shrink-0 text-right font-sign">{c.count}</b>
                    <span>{c.en} <code className="text-base opacity-70">{c.id}</code></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ul className="mt-8 space-y-6">
            {items.map((i) => <Item key={i.id} item={i} onDecide={(d) => decide(i.id, d)} onRemove={() => remove(i.id)} />)}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Small
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(JSON.stringify(items.map(({ input, score, userSays, decision }) => ({ input, score, userSays, decision })), null, 2))
                  setCopied(true)
                } catch {
                  setCopied(false)
                }
              }}
            >
              {copied ? 'Copied' : 'Copy all as test cases'}
            </Small>
            <Small onClick={() => { if (sure) clear(); setSure(!sure) }}>{sure ? 'Press again to delete all' : 'Delete all'}</Small>
          </div>
          {copied === false && <p role="alert" className="mt-2 text-lg text-stop">Could not copy on this phone.</p>}
          {copied && <p className="mt-2 text-base">The copy includes the full messages. Remove names and numbers before sharing it.</p>}
        </>
      )}
      <p className="mt-8 text-base">These stay on this phone until you delete them. Nothing is uploaded, and pressing “Wrong answer?” never changes a score.</p>
    </main>
  )
}

function Item({ item, onDecide, onRemove }: { item: WrongAnswer; onDecide: (d: WrongAnswer['decision']) => void; onRemove: () => void }) {
  const now = analyze(item.input) // today's rules, so a fixed rule shows up at once
  const changed = now.band !== item.band
  return (
    <li className="rounded-xl border-2 border-road p-4">
      <p className="text-lg">
        Kavach said <b>{bandText[item.band].en}</b> ({item.score}). The user says it was <b>{item.userSays === 'genuine' ? 'genuine' : 'a scam'}</b>.
      </p>
      {changed && <p className="mt-1 w-fit bg-board px-2 text-lg text-white">With today’s rules: {bandText[now.band].en} ({now.score})</p>}
      <p className="mt-3 rounded-lg bg-kerb p-3 text-lg break-words whitespace-pre-wrap">{describe(item.input)}</p>
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center text-lg underline underline-offset-4">Why it scored {now.score}</summary>
        <Reasons verdict={now} />
      </details>
      <div className="mt-2 flex flex-wrap gap-3">
        <Small pressed={item.decision === 'fix_rule'} onClick={() => onDecide('fix_rule')}>Fix the rules</Small>
        <Small pressed={item.decision === 'answer_was_right'} onClick={() => onDecide('answer_was_right')}>Kavach was right</Small>
        <Small onClick={onRemove}>Delete</Small>
      </div>
    </li>
  )
}

function Small({ pressed, ...rest }: { pressed?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" aria-pressed={pressed} {...rest} className={`min-h-12 rounded-xl border-2 border-road px-4 text-lg ${pressed ? 'bg-road text-white' : 'bg-white'}`} />
}

const Count = ({ label, n }: { label: string; n: number }) => (
  <div className="border-l-8 border-caution pl-3"><dt className="text-lg leading-tight">{label}</dt><dd className="font-sign text-5xl leading-tight">{n}</dd></div>
)

/** One short text for everything in the case. */
function describe({ messages, call, qr, payment }: CaseInput): string {
  return [
    ...messages.map((m) => m.text),
    call && 'Phone call',
    qr && `QR: ${[qr.pn, qr.pa ?? qr.raw].filter(Boolean).join(', ')}`,
    payment && `Payment: ${[payment.name, payment.upiId, payment.note].filter(Boolean).join(', ')}`,
  ].filter(Boolean).join('\n')
}

/** Counts how often each rule fired in a false alarm. */
function topCauses(items: WrongAnswer[]) {
  const counts = new Map<string, { id: string; en: string; count: number }>()
  for (const { id, en } of items.flatMap((i) => analyze(i.input).flags)) {
    counts.set(id, { id, en, count: (counts.get(id)?.count ?? 0) + 1 })
  }
  return [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 5)
}
