import type { Verdict } from '../types'
import { explain } from './explain'
import { Bi } from './ui'

// Every reason, the words that set it off, and how many points it added to the score.
export function Reasons({ verdict }: { verdict: Verdict }) {
  const { reasons, floor } = explain(verdict)
  return (
    <ul>
      {reasons.map(({ flag, points, repeat, byModel }) => (
        <li key={flag.id} className="flex items-start gap-3 border-t border-road/20 py-3 text-lg">
          <Points n={points} />
          <div className="min-w-0">
            <Bi hi={flag.hi} en={flag.en} />
            {flag.matched && <p className="mt-1 w-fit bg-caution px-1 break-words">“{flag.matched}”</p>}
            {repeat && <Bi hi="ऊपर जैसी ही वजह है, इसलिए एक बार गिनी" en="Same kind as a reason above, so it counts once" className="mt-1 text-base opacity-80" />}
            {byModel && <Bi hi="यह छोटे मॉडल ने पहचाना, नियम ने नहीं। यह अकेला खतरा नहीं बता सकता।" en="Found by the small model, not a rule. It can never say Danger by itself." className="mt-1 text-base opacity-80" />}
            {flag.source && <p lang="en" className="mt-1 text-base opacity-80">Source: {flag.source}</p>}
          </div>
        </li>
      ))}
      {floor > 0 && (
        <li className="flex items-start gap-3 border-t border-road/20 py-3 text-lg">
          <Points n={floor} />
          <Bi hi="ऊपर की एक वजह पक्की निशानी है, इसलिए स्कोर कम से कम 85" en="One reason above is a certain sign, so the score is at least 85" />
        </li>
      )}
      <li className="flex items-center gap-3 border-t-2 border-road py-3 text-lg">
        <b className="w-14 shrink-0 text-center font-sign text-2xl">{verdict.score}</b>
        <Bi hi="कुल स्कोर, 100 में से" en="Total score, out of 100" />
      </li>
    </ul>
  )
}

const Points = ({ n }: { n: number }) => (
  <span className={`w-14 shrink-0 rounded-lg py-1 text-center font-sign text-xl ${n > 0 ? 'bg-road text-white' : 'bg-kerb'}`}>+{n}</span>
)
