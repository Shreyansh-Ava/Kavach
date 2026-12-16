import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QRUnreadable } from '../components/QRUnreadable'
import { Bi, Button, Page } from '../components/ui'
import { QRScanner } from '../parts'
import { useCase } from '../store/case'
import type { ParsedQR } from '../types'

export default function QRScreen() {
  const go = useNavigate()
  const setQR = useCase((s) => s.setQR)
  const [failed, setFailed] = useState(false)
  const [tries, setTries] = useState(0)

  const use = (qr: ParsedQR) => {
    if (qr.kind === 'unknown') return setFailed(true)
    setQR(qr)
    go('/verdict')
  }

  return (
    <Page hi="QR को कैमरे के सामने रखें" en="Hold the QR in front of the camera">
      {/* The scanner stops after one code, so a new key starts it again. */}
      {!failed && <QRScanner key={tries} onResult={use} />}
      {failed && (
        <>
          <QRUnreadable />
          <Button hi="फिर से scan करें" en="Scan again" onClick={() => { setFailed(false); setTries(tries + 1) }} />
        </>
      )}
      <Bi hi="यहाँ scan करने से पैसे नहीं कटते।" en="Scanning here does not take any money." className="text-lg" />
      <Link to="/screenshot" className="flex min-h-12 items-center text-lg underline underline-offset-4">QR की फ़ोटो है <span lang="en" className="ml-2">I have a photo of the QR</span></Link>
    </Page>
  )
}
