import type { Verdict } from '../types'
import { rupees } from './text'
import { Bi } from './ui'

const Arrow = ({ out }: { out?: boolean }) => (
  <svg viewBox="0 0 80 40" className={`h-10 w-20 shrink-0 ${out ? 'money-leaves' : ''}`} aria-hidden="true">
    <path d={out ? 'M4 14h44V4l28 16-28 16V26H4z' : 'M76 14H32V4L4 20l28 16V26h44z'} fill="currentColor" />
  </svg>
)

// Puts the scammer's story beside what the QR or request really does.
export function MoneyCard({ money, fromQR }: { money: NonNullable<Verdict['money']>; fromQR: boolean }) {
  const amount = money.amount === undefined ? null : rupees(money.amount)
  const heading = fromQR
    ? { hi: 'यह QR असल में करता है', en: 'What this QR really does' }
    : { hi: 'यह रिक्वेस्ट असल में करती है', en: 'What this request really does' }

  if (money.claim !== 'receive') {
    return (
      <section className="rounded-xl bg-kerb p-4 text-xl">
        <Bi
          hi={`आप ${money.payee ?? 'किसी'} को ${amount ?? 'पैसे'} दे रहे हैं`}
          en={`You are paying ${amount ?? 'money'}${money.payee ? ` to ${money.payee}` : ''}`}
          className="break-words"
        />
        {!amount && <Bi hi="रकम लिखी नहीं है" en="Amount not set" className="mt-2 text-lg" />}
        {money.repeats && <Bi hi="पैसे बार-बार कटेंगे" en="Money will be taken again and again" className="mt-2 font-sign" />}
      </section>
    )
  }

  return (
    <section className="overflow-hidden rounded-2xl border-4 border-road" aria-label="Story and reality">
      <div className="bg-white p-4">
        <Bi hi="उन्होंने कहा" en="They told you" className="text-base" />
        <div className="mt-1 flex items-center justify-between gap-3">
          <Bi hi="आपको पैसे मिलेंगे" en="You GET money" className="font-sign text-2xl leading-tight" />
          <Arrow />
        </div>
      </div>
      <div className="bg-road p-4 text-white">
        <Bi {...heading} className="text-base" />
        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="min-w-0">
            {amount && <p className="font-sign text-5xl leading-tight break-words text-caution">{amount}</p>}
            <Bi
              hi={amount ? 'आपके खाते से जाएँगे' : 'आपके खाते से पैसे जाएँगे'}
              en={amount ? 'goes OUT of your account' : 'Money goes OUT of your account'}
              className="font-sign text-2xl leading-tight"
            />
          </div>
          <span className="text-caution"><Arrow out /></span>
        </div>
        {money.payee && <p className="mt-2 text-lg break-words">किसे <span lang="en">To</span>: {money.payee}</p>}
        {!amount && <Bi hi="रकम लिखी नहीं है" en="Amount not set" className="mt-2 text-lg" />}
        {money.repeats && <Bi hi="पैसे बार-बार कटेंगे" en="Money will be taken again and again" className="mt-2 font-sign text-xl" />}
      </div>
    </section>
  )
}
