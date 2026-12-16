import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AskPerson } from '../components/AskPerson'
import { MoneyCard } from '../components/MoneyCard'
import { Reasons } from '../components/Reasons'
import { ReportButton } from '../components/ReportButton'
import { Sign } from '../components/Sign'
import { speak } from '../components/speak'
import { bandText, rupees, sayThen } from '../components/text'
import { Bi, Button, Choice } from '../components/ui'
import { WrongAnswerButton } from '../components/WrongAnswerButton'
import { analyze } from '../parts'
import { isEmpty, useCase } from '../store/case'
import type { CaseInput } from '../types'

const WAVE = [10, 18, 30, 22, 38, 26, 14, 32, 40, 24, 12, 28, 36, 18, 30, 12] // a picture of sound on the Listen button

export default function VerdictScreen() {
  const go = useNavigate()
  const { input, answerClaim, answerKnown, startNew } = useCase()
  const verdict = useMemo(() => analyze(input), [input])
  const [noVoice, setNoVoice] = useState(false)

  const { money, flags } = verdict
  const conflict = money?.claim === 'receive'
  const say = sayThen(verdict.scamType)
  const spoken = [verdict.actionHi, conflict && `इससे आपके खाते से ${money.amount === undefined ? 'पैसे' : rupees(money.amount)} जाएँगे।`].filter(Boolean).join(' ')
  // A QR on its own does not say what the caller promised, so ask.
  const askClaim = input.qr && input.qr.kind !== 'url' && !conflict && !input.claimTap
  const askKnown = verdict.askKnownSender && input.knowsSender === undefined
  // With a question still open, "No warning signs" would speak too soon.
  const waiting = Boolean(askKnown || askClaim) && verdict.band === 'no_signs'

  // Someone who spoke to the app hears the answer too, without finding a button.
  const readAloud = (useLocation().state as { readAloud?: boolean } | null)?.readAloud === true
  const aloud = waiting
    ? askClaim ? 'एक सवाल बाकी है। उन्होंने आपसे क्या कहा?' : 'एक सवाल बाकी है। क्या आप इन्हें जानते हैं, और आपको इसका इंतज़ार था?'
    : `${bandText[verdict.band].hi}। ${spoken}`
  useEffect(() => {
    if (readAloud) void speak(aloud).then((ok) => setNoVoice(!ok))
  }, [readAloud, aloud])

  // The answer can change the score, so go back up to it.
  const answered = (save: () => void) => {
    save()
    window.scrollTo(0, 0)
  }

  if (isEmpty(input)) return <Navigate to="/" replace />

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-5 pb-10">
      <Sign verdict={verdict} waiting={waiting} />

      {/* Questions come straight after the score, so nobody has to scroll to find them. */}
      {askClaim && (
        <Choice
          hi="उन्होंने आपसे क्या कहा?" en="What did they tell you?" value={input.claimTap} onPick={(v: CaseInput['claimTap']) => answered(() => answerClaim(v))}
          options={[
            { value: 'receive', hi: 'मुझे पैसे मिलेंगे', en: 'I will get money' },
            { value: 'fee_to_receive', hi: 'पैसे पाने के लिए पहले फ़ीस दो', en: 'Pay a fee first to get money' },
            { value: 'pay', hi: 'मैं खुद पैसे दे रहा/रही हूँ', en: 'I am the one paying' },
            { value: 'not_sure', hi: 'पता नहीं', en: 'I do not know' },
          ]}
        />
      )}
      {askKnown && (
        <Choice
          hi="क्या आप इन्हें जानते हैं, और आपको इसका इंतज़ार था?" en="Do you know this person and expect this?"
          onPick={(v: string) => answered(() => answerKnown(v === 'yes'))}
          options={[
            { value: 'yes', hi: 'हाँ', en: 'Yes' },
            { value: 'no', hi: 'नहीं', en: 'No' },
            { value: 'unsure', hi: 'पक्का नहीं', en: 'Not sure' },
          ]}
        />
      )}

      {!waiting && <section>
        <button type="button" onClick={async () => setNoVoice(!(await speak(spoken, verdict.scamType)))} className="flex min-h-20 w-full items-center gap-4 rounded-full bg-caution p-2 pr-6 text-left font-sign text-2xl leading-tight active:translate-y-px">
          <svg viewBox="0 0 72 72" className="h-16 w-16 shrink-0" aria-hidden="true"><circle cx="36" cy="36" r="36" fill="var(--color-road)" /><path d="M28 20l26 16-26 16z" fill="var(--color-caution)" /></svg>
          <Bi hi="सुनें" en="Listen" />
          <svg viewBox="0 0 142 40" className="ml-auto h-9 w-28 shrink-0" aria-hidden="true">{WAVE.map((h, i) => <rect key={i} x={i * 9} y={20 - h / 2} width="5" height={h} rx="2.5" fill="currentColor" />)}</svg>
        </button>
        {noVoice && <Bi hi="इस फ़ोन में हिंदी आवाज़ नहीं है" en="This phone has no Hindi voice" className="mt-1 text-base" />}
        <p lang="hi" className="mt-4 font-sign text-2xl leading-snug">{verdict.actionHi}</p>
        <p lang="en" className="mt-1 text-lg">{verdict.actionEn}</p>
      </section>}

      {money && <MoneyCard money={money} fromQR={Boolean(input.qr)} />}
      {input.qr?.kind === 'url' && (
        <section className="rounded-xl bg-caution p-4 text-xl">
          <Bi hi="यह QR पेमेंट का नहीं है। यह एक वेबसाइट खोलता है।" en="This QR is not for payment. It opens a website." />
          <p className="mt-1 text-base break-all">{input.qr.raw}</p>
        </section>
      )}

      {input.call && verdict.band !== 'no_signs' && (
        <section className="rounded-xl bg-kerb p-4">
          <Bi hi="बस इतना कहें, फिर फ़ोन काट दें" en="Say only this, then hang up" className="text-lg" />
          <Bi hi={`“${say.hi}”`} en={`“${say.en}”`} className="mt-1 font-sign text-2xl leading-snug" />
        </section>
      )}

      <AskPerson verdict={verdict} />
      <Link to="/paid" className={`flex min-h-16 items-center rounded-xl px-4 py-2 font-sign text-xl leading-tight ${verdict.band === 'no_signs' ? 'border-2 border-road' : 'bg-stop text-white'}`}><Bi hi="मैंने पैसे भेज दिए" en="I already paid" /></Link>
      {verdict.band !== 'no_signs' && <ReportButton key={JSON.stringify(input)} input={input} verdict={verdict} />}

      <details className="rounded-xl border-2 border-road" open={verdict.band === 'danger'}>
        <summary className="flex min-h-14 cursor-pointer items-center justify-between px-4 font-sign text-xl">क्यों? <span lang="en" className="font-body text-base">Why?{flags.length > 0 && ` ${flags.length} ${flags.length === 1 ? 'reason' : 'reasons'}`}</span></summary>
        <div className="px-4 pb-2">
          {flags.length > 0 ? <Reasons verdict={verdict} /> : <div className="py-2 text-lg">
              {verdict.band === 'no_signs'
                ? <Bi hi="कोई पहचाना हुआ संकेत नहीं मिला।" en="No known warning sign was found." />
                : <Bi hi="यह आपसे कुछ करने को कहता है, और हम भेजने वाले को नहीं जानते।" en="It asks you to do something, and we do not know who sent it." />}
            </div>}
        </div>
      </details>
      {!waiting && <WrongAnswerButton key={`wrong-${JSON.stringify(input)}`} input={input} verdict={verdict} />}

      <section>
        <Bi hi="इन्होंने और क्या भेजा?" en="What else did the same person send?" className="text-xl" />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button look="plain" hi="Message" en={`${input.messages.length} added`} onClick={() => go('/message')} />
          <Button look="plain" hi="Call" en={input.call ? 'Added' : 'Not added'} onClick={() => go('/call')} />
          <Button look="plain" hi="QR" en={input.qr ? 'Added' : 'Not added'} onClick={() => go('/qr')} />
          <Button look="plain" hi="रिक्वेस्ट" en={input.payment ? 'Request added' : 'Payment request'} onClick={() => go('/payment')} />
        </div>
      </section>

      <Button hi="नई जाँच" en="Start new case" onClick={() => { startNew(); go('/') }} />
      <p lang="en" className="text-base">Checked in {verdict.ms < 1 ? 'under 1' : Math.round(verdict.ms)} ms on this phone</p>
    </main>
  )
}
