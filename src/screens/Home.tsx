import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Marigold, Scallop } from '../components/Art'
import { Bi } from '../components/ui'
import { isEmpty, useCase } from '../store/case'

const actions: { to: string; hi: string; en: string; art: ReactNode }[] = [
  { to: '/qr', hi: 'QR', en: 'Scan a code', art: <><g fill="none" stroke="currentColor" strokeWidth="6"><path d="M7 7h18v18H7zM39 7h18v18H39zM7 39h18v18H7z" /></g><path d="M36 36h9v9h-9zM48 48h12v12H48zM48 36h12v6H48zM36 50h7v10h-7z" fill="currentColor" /></> },
  { to: '/message', hi: 'मैसेज', en: 'I got a message', art: <><path d="M6 10h52v36H30L16 58V46H6z" fill="none" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" /><path d="M17 23h30M17 33h20" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></> },
  { to: '/call', hi: 'कॉल', en: 'I got a call', art: <><path d="M14 6l12 3 3 14-8 6c3 7 7 11 14 14l6-8 14 3 3 12c-2 6-7 8-13 8C23 56 8 41 6 19c0-6 2-11 8-13z" fill="currentColor" /></> },
]

export default function Home() {
  const { input, startNew } = useCase()
  return (
    <div className="min-h-dvh overflow-x-clip bg-caution">
      <div className="h-4 bg-rani" />
      <Scallop className="text-rani" />
      <main className="mx-auto flex max-w-md flex-col px-4 pb-6">
        <header className="flex items-center gap-4">
          <h1 className="shrink-0"><img src="/logo.png" width={640} height={636} alt="कवच Kavach" className="h-auto w-36" /></h1>
          <Bi hi="पैसे भेजने से पहले जाँचो" en="Check before you send money" className="font-sign text-2xl leading-snug" />
        </header>

        {/* Voice comes first, for people who find reading hard. */}
        <Link to="/speak" className="relative mx-auto mt-3 flex aspect-square w-[min(80vw,19.5rem)] items-center justify-center rounded-full text-center text-white active:scale-[0.98]">
          <Marigold />
          <span className="relative flex flex-col items-center">
            <svg viewBox="0 0 64 64" className="h-12 w-12 text-caution" aria-hidden="true"><rect x="22" y="4" width="20" height="34" rx="10" fill="currentColor" /><path d="M12 28c0 12 8 20 20 20s20-8 20-20M32 48v12M20 60h24" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" /></svg>
            <Bi hi="बोलकर बताएँ" en="Tell me by voice" className="mt-1 font-sign text-xl leading-tight" />
          </span>
        </Link>

        <nav className="mt-3 grid grid-cols-3 gap-2.5">
          {actions.map((a) => (
            <Link key={a.to} to={a.to} className="flex min-h-32 flex-col items-center justify-center gap-1 rounded-2xl bg-road px-1 text-center text-white active:translate-y-px">
              <svg viewBox="0 0 64 64" className="h-12 w-12 text-caution" aria-hidden="true">{a.art}</svg>
              <Bi hi={a.hi} en={a.en} className="font-sign text-xl leading-tight" />
            </Link>
          ))}
        </nav>

        {!isEmpty(input) && (
          <section className="mt-3 rounded-2xl bg-paper p-4 text-lg">
            <Bi hi="एक जाँच अभी खुली है" en="You have a check open" />
            <div className="mt-2 flex flex-wrap gap-x-6">
              <Link to="/verdict" className="flex min-h-12 items-center font-sign underline underline-offset-4">जवाब देखें <span lang="en" className="ml-2">See the answer</span></Link>
              <button type="button" onClick={startNew} className="min-h-12 underline underline-offset-4">नई जाँच <span lang="en">Start new</span></button>
            </div>
          </section>
        )}

        <div className="mt-3 grid grid-cols-2 gap-x-4 px-1 text-lg leading-snug">
          <Link to="/screenshot" className="flex min-h-14 items-center underline underline-offset-4"><Bi hi="फ़ोटो या Screenshot" en="Photo or screenshot" /></Link>
          <Link to="/payment" className="flex min-h-14 items-center underline underline-offset-4"><Bi hi="UPI ID या रिक्वेस्ट" en="UPI ID or request" /></Link>
          <Link to="/dashboard" className="flex min-h-14 items-center underline underline-offset-4"><Bi hi="आज की ठगी" en="Scams reported today" /></Link>
          <Link to="/paid" className="my-1 flex min-h-14 items-center rounded-xl bg-stop px-3 text-white"><Bi hi="पैसे भेज दिए?" en="Already paid?" /></Link>
        </div>
      </main>
    </div>
  )
}
