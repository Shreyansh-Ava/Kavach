import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Marigold } from '../components/Art'
import { answersFrom } from '../components/heard'
import { canListen, listen, type ListenProblem } from '../components/listen'
import { Bi, Button, Page } from '../components/ui'
import { useCase } from '../store/case'
import type { CallInfo } from '../types'

const points: { key: keyof CallInfo; hi: string; en: string }[] = [
  { key: 'claimedOfficial', hi: 'खुद को बैंक, पुलिस या सरकार बताया', en: 'Said they are a bank, police or government' },
  { key: 'askedPinOtp', hi: 'PIN या OTP माँगा', en: 'Asked for PIN or OTP' },
  { key: 'scanToReceive', hi: 'पैसे पाने के लिए QR scan करने को कहा', en: 'Asked to scan a QR to GET money' },
  { key: 'askedApp', hi: 'ऐप डालने या स्क्रीन दिखाने को कहा', en: 'Asked to install an app or share the screen' },
  { key: 'police', hi: 'पुलिस या गिरफ़्तारी का डर दिखाया', en: 'Threatened police or arrest' },
]
const problems: Record<ListenProblem, { hi: string; en: string }> = {
  blocked: { hi: 'माइक बंद है। ब्राउज़र की सेटिंग में माइक चालू करें।', en: 'The microphone is blocked. Allow it in your browser settings.' },
  offline: { hi: 'आवाज़ समझने के लिए इंटरनेट चाहिए। नीचे लिखकर बताएँ।', en: 'Voice needs the internet. Type it below instead.' },
  nothing: { hi: 'कुछ सुनाई नहीं दिया। फिर से दबाकर बोलें।', en: 'I did not hear anything. Press and speak again.' },
}

export default function SpeakScreen() {
  const go = useNavigate()
  const { input, addMessage, setCall } = useCase()
  const [lang, setLang] = useState<'hi-IN' | 'en-IN'>('hi-IN')
  const [story, setStory] = useState('')
  const [changed, setChanged] = useState<Partial<CallInfo>>({})
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<ListenProblem>()
  const ear = useRef<ReturnType<typeof listen>>(undefined)
  useEffect(() => () => ear.current?.cancel(), [])

  const answers = { ...answersFrom(story), ...changed }
  const supported = canListen()

  function press() {
    if (listening) return ear.current?.stop()
    const before = story ? `${story}. ` : ''
    setProblem(undefined)
    setListening(true)
    ear.current = listen(lang, (text) => setStory(before + text), (p) => { setListening(false); setProblem(p) })
  }

  return (
    <Page hi="उन्होंने क्या कहा? बोलकर बताएँ" en="What did they say? Tell me by voice">
      {supported ? (
        <>
          <button type="button" onClick={press} aria-pressed={listening} className="relative mx-auto flex aspect-square w-72 items-center justify-center rounded-full text-center text-white active:scale-[0.98]">
            <Marigold on={listening} />
            <span className="relative flex w-36 flex-col items-center font-sign text-xl leading-tight">
              <Mic />
              {listening ? <Bi hi="सुन रहा हूँ…" en="Press to stop" /> : <Bi hi="दबाकर बोलें" en="Press and speak" />}
            </span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            {([['hi-IN', 'हिंदी', 'Hindi'], ['en-IN', 'अंग्रेज़ी', 'English']] as const).map(([code, hi, en]) => (
              <button key={code} type="button" disabled={listening} aria-pressed={lang === code} onClick={() => setLang(code)} className={`min-h-14 rounded-xl border-2 border-road px-3 text-left text-lg leading-tight ${lang === code ? 'bg-road text-white' : 'bg-white'}`}>
                <Bi hi={hi} en={en} />
              </button>
            ))}
          </div>
          <Bi hi="आवाज़ को शब्दों में बदलने के लिए ब्राउज़र उसे इंटरनेट पर भेजता है, जैसे Google को। जवाब इसी फ़ोन पर बनता है।" en="To turn speech into words, your browser sends the sound online, for example to Google. The answer is made on this phone." className="text-base" />
        </>
      ) : (
        <Bi hi="यह ब्राउज़र आवाज़ नहीं समझता। नीचे लिखें, या कीबोर्ड का माइक दबाएँ।" en="This browser cannot listen. Type below, or use the microphone on your keyboard." className="rounded-xl bg-caution p-4 text-lg" />
      )}
      {problem && <p role="alert" className="rounded-xl bg-caution p-4 text-xl"><Bi {...problems[problem]} /></p>}

      <label className="text-lg">
        <Bi hi="मैंने यह सुना। गलती हो तो ठीक करें।" en="This is what I heard. Correct any mistakes." />
        <textarea value={story} onChange={(e) => setStory(e.target.value)} rows={4} className="mt-1 w-full rounded-xl border-2 border-road p-3 text-xl" />
      </label>

      {story.trim() && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-xl leading-snug"><Bi hi="क्या उन्होंने यह किया? दबाकर बदलें।" en="Did they do this? Press to change." /></legend>
          {points.map((p) => (
            <button key={p.key} type="button" aria-pressed={answers[p.key]} onClick={() => setChanged({ ...changed, [p.key]: !answers[p.key] })} className={`flex min-h-14 items-center gap-3 rounded-xl border-2 border-road px-3 py-1.5 text-left text-lg leading-tight ${answers[p.key] ? 'bg-road text-white' : 'bg-white'}`}>
              <span aria-hidden="true" className="w-6 shrink-0 text-center font-sign text-2xl">{answers[p.key] ? '✓' : ''}</span>
              <Bi hi={p.hi} en={p.en} />
            </button>
          ))}
        </fieldset>
      )}

      <Button
        hi="जाँचें और जवाब सुनें" en="Check it and hear the answer" disabled={!story.trim() || listening}
        onClick={() => {
          addMessage({ text: story.trim(), sender: 'unknown' })
          // Keep what an earlier call already told us. A new story never removes a warning.
          const old = input.call
          const on = (k: keyof CallInfo) => answers[k] || (old?.[k] ?? false)
          if (points.some((p) => on(p.key)) || old) {
            setCall({
              claimedOfficial: on('claimedOfficial'), fromMobile: on('fromMobile'), askedPinOtp: on('askedPinOtp'),
              askedApp: on('askedApp'), police: on('police'), scanToReceive: on('scanToReceive'),
            })
          }
          go('/verdict', { state: { readAloud: true } })
        }}
      />
      <Link to="/call" className="flex min-h-12 items-center text-lg underline underline-offset-4">बिना बोले जवाब दें <span lang="en" className="ml-2">Answer by tapping instead</span></Link>
    </Page>
  )
}

const Mic = () => (
  <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0 text-caution" aria-hidden="true">
    <rect x="22" y="4" width="20" height="34" rx="10" fill="currentColor" />
    <path d="M12 28c0 12 8 20 20 20s20-8 20-20M32 48v12M20 60h24" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
  </svg>
)
