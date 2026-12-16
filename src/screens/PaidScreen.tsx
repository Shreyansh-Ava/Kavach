import { useState } from 'react'
import { complaintSummary } from '../components/text'
import { Bi, Button, Page } from '../components/ui'
import { analyze } from '../parts'
import { isEmpty, useCase } from '../store/case'

export default function PaidScreen() {
  const input = useCase((s) => s.input)
  const [copied, setCopied] = useState<boolean>()
  const summary = isEmpty(input) ? undefined : complaintSummary(input, analyze(input))

  return (
    <Page hi="अभी 1930 पर कॉल करें" en="Call 1930 now">
      <Bi hi="जितनी जल्दी बताएंगे, पैसे रुकने की उम्मीद उतनी ज़्यादा है।" en="The sooner you tell them, the better the chance of stopping the money." className="text-xl" />
      <a href="tel:1930" className="flex min-h-24 items-center justify-center rounded-xl bg-stop font-sign text-5xl text-white">1930</a>
      <ol className="list-decimal space-y-3 pl-6 text-xl">
        <li><Bi hi="अपने बैंक को भी फ़ोन करें।" en="Call your bank as well." /></li>
        <li><Bi hi="UPI ऐप से UTR नंबर लिख लें।" en="Write down the UTR number from your UPI app." /></li>
        <li><Bi hi="ठग से और बात न करें। और पैसे न भेजें।" en="Stop talking to the scammer. Send nothing more." /></li>
      </ol>
      <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="flex min-h-16 items-center rounded-xl border-2 border-road px-4 font-sign text-xl leading-tight"><Bi hi="cybercrime.gov.in पर शिकायत करें" en="File a complaint online" /></a>
      {summary && (
        <section className="flex flex-col gap-2">
          <Bi hi="शिकायत के लिए जानकारी" en="Details for your complaint" className="font-sign text-xl" />
          <pre lang="en" className="max-h-64 overflow-auto rounded-xl bg-kerb p-3 font-body text-base whitespace-pre-wrap break-words">{summary}</pre>
          <Button
            look="plain" hi={copied ? 'कॉपी हो गया' : 'कॉपी करें'} en={copied ? 'Copied' : 'Copy'}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(summary) // missing when the page is not on https
                setCopied(true)
              } catch {
                setCopied(false)
              }
            }}
          />
          {copied === false && <Bi hi="कॉपी नहीं हुआ। ऊपर लिखे शब्दों को दबाकर चुनें।" en="Could not copy. Press and hold the text above to select it." className="text-lg text-stop" />}
        </section>
      )}
    </Page>
  )
}
