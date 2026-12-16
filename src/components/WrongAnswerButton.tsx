import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useReview } from '../store/review'
import type { CaseInput, Verdict } from '../types'
import { Bi } from './ui'

// Keeps a wrong answer on this phone for the review page. It never changes the score.
export function WrongAnswerButton({ input, verdict }: { input: CaseInput; verdict: Verdict }) {
  const add = useReview((s) => s.add)
  const [saved, setSaved] = useState(false)
  const quiet = verdict.band === 'no_signs'

  if (saved) {
    return (
      <p role="status" className="rounded-xl bg-kerb p-4 text-lg">
        <Bi hi="इसी फ़ोन में सेव हो गया। जवाब नहीं बदला।" en="Saved on this phone only. The answer has not changed." />
        <Link to="/review" className="flex min-h-12 items-center underline underline-offset-4">देखें <span lang="en" className="ml-2">See review page</span></Link>
      </p>
    )
  }
  return (
    <button type="button" onClick={() => { add(input, verdict); setSaved(true) }} className="min-h-12 self-start text-left text-lg underline underline-offset-4">
      <Bi hi={quiet ? 'जवाब गलत है? यह ठगी थी' : 'जवाब गलत है? यह असली था'} en={quiet ? 'Wrong answer? This was a scam' : 'Wrong answer? This was genuine'} />
    </button>
  )
}
