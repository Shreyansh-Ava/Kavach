import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bi, Button, Choice, Page } from '../components/ui'
import { useCase } from '../store/case'
import type { Message } from '../types'

export default function MessageScreen() {
  const go = useNavigate()
  const addMessage = useCase((s) => s.addMessage)
  const [text, setText] = useState('')
  const [sender, setSender] = useState<Message['sender']>()

  return (
    <Page hi="मैसेज यहाँ डालें" en="Paste the message here">
      <label className="text-lg">
        <Bi hi="SMS या WhatsApp का मैसेज" en="SMS or WhatsApp message" />
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="mt-1 w-full rounded-xl border-2 border-road p-3 text-xl" />
      </label>
      <Choice
        hi="क्या यह 10 अंकों वाले नंबर से आया?"
        en="Did it come from a 10-digit number?"
        value={sender}
        onPick={setSender}
        options={[
          { value: 'mobile', hi: 'हाँ, जैसे 98765 43210', en: 'Yes, like 98765 43210' },
          { value: 'header', hi: 'नहीं, नाम से, जैसे VM-SBIBNK-S', en: 'No, from a name like VM-SBIBNK-S' },
          { value: 'unknown', hi: 'पता नहीं', en: 'I do not know' },
        ]}
      />
      <Button
        hi="जाँचें" en="Check it" disabled={!text.trim()}
        onClick={() => {
          addMessage({ text: text.trim(), sender: sender ?? 'unknown' })
          go('/verdict')
        }}
      />
      <Bi hi="मैसेज इसी फ़ोन पर जाँचा जाता है।" en="The message is checked on this phone." className="text-base" />
    </Page>
  )
}
