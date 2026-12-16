import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Bi, Button, Page } from '../components/ui'
import { isEmpty, useCase } from '../store/case'
import { passPicture, takeShared, type Shared } from '../store/shared'

let taking: Promise<Shared> | undefined // React may start this screen twice; the box can be emptied only once

// Opens when the user presses Share in WhatsApp or SMS and picks Kavach.
export default function ShareScreen() {
  const go = useNavigate()
  const { input, addMessage, startNew } = useCase()
  const [shared, setShared] = useState<Shared>()
  const openCase = !isEmpty(input)

  useEffect(() => {
    taking ??= takeShared().catch(() => ({}))
    void taking.then((s) => { taking = undefined; setShared((old) => old ?? s) })
  }, [])

  const check = useCallback(({ text, image }: Shared) => {
    if (image) {
      passPicture(image)
      go('/screenshot', { replace: true })
    } else if (text) {
      addMessage({ text, sender: 'unknown' })
      go('/verdict', { replace: true })
    }
  }, [addMessage, go])

  const found = shared && Boolean(shared.text || shared.image)
  // One tap: with no check open, go straight to the answer.
  useEffect(() => {
    if (found && !openCase) check(shared)
  }, [found, openCase, shared, check])

  if (shared && !found) return <Navigate to="/" replace />
  if (!found || !openCase) return <p className="p-6 text-xl">खुल रहा है… Loading</p>
  return (
    <Page hi="क्या यह उसी व्यक्ति ने भेजा?" en="Did the same person send this?" back={false}>
      {shared.text && <p className="rounded-xl bg-kerb p-4 text-lg break-words whitespace-pre-wrap">{shared.text}</p>}
      <Bi hi="एक जाँच पहले से खुली है।" en="You already have a check open." className="text-lg" />
      <Button hi="हाँ, उसी में जोड़ें" en="Yes, add it to that check" onClick={() => check(shared)} />
      <Button look="plain" hi="नहीं, नई जाँच" en="No, start a new check" onClick={() => startNew()} />
    </Page>
  )
}
