// Plays the recorded line for this scam type. If there is no recording, the phone's own Hindi voice reads the text.
let playing: HTMLAudioElement | undefined

export function speak(text: string, scamType?: string): Promise<boolean> {
  playing?.pause()
  if ('speechSynthesis' in window) speechSynthesis.cancel()
  if (!scamType) return Promise.resolve(readAloud(text))
  return new Promise((done) => {
    const clip = new Audio(`/audio/${scamType}.mp3`)
    playing = clip
    let fellBack = false
    const fallback = () => {
      if (fellBack) return
      fellBack = true
      done(readAloud(text))
    }
    clip.onerror = fallback
    clip.play().then(() => done(true), fallback)
  })
}

function readAloud(text: string): boolean {
  if (!('speechSynthesis' in window)) return false
  const line = new SpeechSynthesisUtterance(text)
  line.lang = 'hi-IN'
  line.rate = 0.9
  const voices = speechSynthesis.getVoices()
  const hindi = voices.find((v) => v.lang.replace('_', '-').startsWith('hi'))
  if (hindi) line.voice = hindi
  speechSynthesis.speak(line)
  // Chrome fills the voice list late, so an empty list is not proof that Hindi is missing.
  return voices.length === 0 || Boolean(hindi)
}
