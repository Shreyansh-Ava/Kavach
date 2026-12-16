import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bi, Button, Page } from '../components/ui'
import { decodeImage, extractPayment, readScreenshot } from '../parts'
import { useCase } from '../store/case'
import { clearSharedPicture, sharedPicture } from '../store/shared'
import type { ParsedQR } from '../types'

export default function ScreenshotScreen() {
  const go = useNavigate()
  const { addMessage, setQR } = useCase()
  // A picture shared from another app waits for a tap, so the note below is read first.
  const [shared, setShared] = useState(sharedPicture)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [codes, setCodes] = useState<ParsedQR[]>([])
  const [read, setRead] = useState<{ text: string; ms: number; via: 'cloud' | 'device' }>()

  const useCode = (qr: ParsedQR) => {
    setQR(qr)
    go('/verdict')
  }

  // Look for a QR first, because it is faster and more exact. Read the text only if there is none.
  async function open(file?: Blob) {
    if (!file) return
    setBusy(true)
    setError(false)
    setCodes([])
    setRead(undefined)
    try {
      const found = (await decodeImage(file).catch(() => [])).filter((q) => q.kind !== 'unknown')
      if (found.length === 1) return useCode(found[0])
      if (found.length > 1) return setCodes(found)
      const result = await readScreenshot(file)
      if (result.text.trim()) setRead(result)
      else setError(true)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const payment = read && extractPayment(read.text)

  return (
    <Page hi="फ़ोटो या Screenshot चुनें" en="Choose a photo or screenshot">
      {shared && (
        <Button
          hi="शेयर की हुई फ़ोटो पढ़ें" en="Read the picture you shared" disabled={busy}
          onClick={() => { void open(shared); clearSharedPicture(); setShared(undefined) }}
        />
      )}
      <label className="flex min-h-20 cursor-pointer items-center rounded-xl bg-road px-4 font-sign text-xl text-white focus-within:outline-4 focus-within:outline-offset-2 focus-within:outline-board">
        <Bi hi={busy ? 'पढ़ रहा हूँ…' : 'फ़ोटो चुनें'} en={busy ? 'Reading…' : 'Choose a picture'} />
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      <Bi hi="फ़ोटो इसी फ़ोन पर पढ़ी जाती है। कहीं भेजी नहीं जाती।" en="The picture is read on this phone. It is not sent anywhere." className="text-base" />

      {error && (
        <p role="alert" className="rounded-xl bg-caution p-4 text-xl">
          <Bi hi="मैं यह फ़ोटो पढ़ नहीं पाया। मैसेज खुद लिखें या साफ़ फ़ोटो लें।" en="I could not read this. Type the message, or try a clearer picture." />
        </p>
      )}

      {codes.length > 0 && (
        <section className="flex flex-col gap-2">
          <Bi hi="इस फ़ोटो में एक से ज़्यादा QR हैं। कौन सा जाँचें?" en="This picture has more than one QR. Which one?" className="text-xl" />
          {codes.map((q) => <Button key={q.raw} look="plain" hi={q.pn ?? q.pa ?? 'QR'} en={q.pa ?? q.raw.slice(0, 40)} onClick={() => useCode(q)} />)}
        </section>
      )}

      {read && (
        <section className="flex flex-col gap-3">
          <label className="text-xl">
            <Bi hi="क्या यह सही पढ़ा? गलती हो तो ठीक करें।" en="Is this right? Correct any mistakes." />
            <textarea rows={6} value={read.text} onChange={(e) => setRead({ ...read, text: e.target.value })} className="mt-2 w-full rounded-xl border-2 border-road p-3 text-lg" />
          </label>
          <p lang="en" className="text-base">Read in {Math.round(read.ms)} ms {read.via === 'cloud' ? 'online' : 'on this phone'}</p>
          <Button hi="यह मैसेज है, जाँचें" en="This is a message. Check it" disabled={!read.text.trim()} onClick={() => { addMessage({ text: read.text.trim(), sender: 'unknown' }); go('/verdict') }} />
          {payment && <Button look="plain" hi="यह पेमेंट की स्क्रीन है" en="This is a payment screen. Check the details" onClick={() => go('/payment', { state: payment })} />}
        </section>
      )}
    </Page>
  )
}
