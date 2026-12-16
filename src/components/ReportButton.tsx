import { useState } from 'react'
import { submitReport } from '../lib/reports'
import { reportFromCase } from '../lib/reports/build'
import type { CaseInput, Verdict } from '../types'
import { Bi, Button } from './ui'

export function ReportButton({ input, verdict }: { input: CaseInput; verdict: Verdict }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const report = reportFromCase(input, verdict)

  if (state === 'sent') {
    return <p role="status" className="rounded-xl bg-kerb p-4 text-xl"><Bi hi="रिपोर्ट भेज दी। धन्यवाद।" en="Report sent. Thank you." /></p>
  }
  return (
    <div>
      <Button
        look="plain" disabled={state === 'sending'}
        hi={state === 'sending' ? 'भेज रहा हूँ…' : 'इसकी रिपोर्ट करें'} en={state === 'sending' ? 'Sending…' : 'Report this'}
        onClick={async () => {
          setState('sending')
          setState((await submitReport(report)).ok ? 'sent' : 'failed')
        }}
      />
      {state === 'failed' && <Bi hi="रिपोर्ट नहीं गई। इंटरनेट देखकर फिर दबाएं।" en="The report was not sent. Check the internet and press again." className="mt-1 text-lg text-stop" />}
      <Bi
        hi={`सिर्फ़ ${report.target ? `${report.target} और ` : ''}ठगी का प्रकार जाएगा, मैसेज नहीं।`}
        en={`Only ${report.target ? `${report.target} and ` : ''}the scam type is sent, not your message.`}
        className="mt-1 text-base break-words"
      />
    </div>
  )
}
