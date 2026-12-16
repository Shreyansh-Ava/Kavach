// Turns speech into text with the browser's own speech service. In Chrome the sound usually goes to Google, so the
// screen says so, and nothing is recorded until the user presses the button.
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void; stop(): void; abort(): void
}
type Maker = new () => Recognition
export type ListenProblem = 'blocked' | 'offline' | 'nothing'

const maker = (): Maker | undefined => {
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canListen = () => maker() !== undefined

/** Starts listening. `onText` gets everything heard so far. `onDone` runs once, when it stops. */
export function listen(lang: 'hi-IN' | 'en-IN', onText: (text: string) => void, onDone: (problem?: ListenProblem) => void) {
  const Recognizer = maker()!
  const ear = new Recognizer()
  let problem: ListenProblem | undefined
  let heard = false
  ear.lang = lang
  ear.interimResults = true
  ear.continuous = false
  ear.onresult = ({ results }) => {
    const text = Array.from(results, (r) => r[0].transcript.trim()).join(' ').trim()
    heard ||= text !== ''
    onText(text)
  }
  ear.onerror = ({ error }) => {
    if (error === 'not-allowed' || error === 'service-not-allowed' || error === 'audio-capture') problem = 'blocked'
    else if (error === 'network' || error === 'language-not-supported') problem = 'offline'
  }
  ear.onend = () => onDone(problem ?? (heard ? undefined : 'nothing'))
  ear.start()
  return { stop: () => ear.stop(), cancel: () => { ear.onend = null; ear.abort() } }
}
