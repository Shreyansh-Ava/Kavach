import { useEffect, useRef, useState } from 'react'
import type { ParsedQR } from '../../types'
import { decodeSource } from './decode'

const MESSAGES = {
  denied: {
    hi: 'कैमरा बंद है। फ़ोन की सेटिंग में इस साइट को कैमरा चलाने दीजिए, फिर दोबारा कोशिश कीजिए।',
    en: 'The camera is blocked. Allow the camera for this site in your settings, then try again.',
  },
  failed: {
    hi: 'कैमरा नहीं खुला। QR की फ़ोटो या स्क्रीनशॉट डालिए।',
    en: 'The camera did not open. Add a photo or screenshot of the QR instead.',
  },
}

/** Mount this only after the user taps "QR scan". It reads one QR, then stops the camera. */
export function QRScanner({ onResult }: { onResult: (qr: ParsedQR) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onResultRef = useRef(onResult)
  onResultRef.current = onResult
  const [problem, setProblem] = useState<keyof typeof MESSAGES>()

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | undefined
    let timer = 0

    const stop = () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }

    const look = async () => {
      const [qr] = await decodeSource(videoRef.current!)
      if (stopped) return
      if (!qr) {
        timer = window.setTimeout(() => look().catch(fail), 150)
        return
      }
      stop()
      onResultRef.current(qr)
    }

    const fail = (error: unknown) => {
      if (stopped) return
      stop()
      setProblem(error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'failed')
    }

    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      if (stopped) return stop() // the user left while the permission box was open
      videoRef.current!.srcObject = stream
      await videoRef.current!.play()
      await look()
    }

    start().catch(fail)
    return stop
  }, [])

  if (problem) {
    return (
      <div role="alert" className="rounded border-2 border-amber-500 p-4 text-lg">
        <p lang="hi">{MESSAGES[problem].hi}</p>
        <p className="mt-2 text-base">{MESSAGES[problem].en}</p>
      </div>
    )
  }
  return <video ref={videoRef} playsInline muted aria-label="QR camera" className="w-full rounded bg-black" />
}
