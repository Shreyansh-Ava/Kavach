import { useState } from 'react'
import { toWhatsAppNumber, usePerson } from '../store/person'
import type { Verdict } from '../types'
import { familyMessage } from './text'
import { Bi, Button, Field } from './ui'

// Sends the answer to one trusted person before any money moves.
export function AskPerson({ verdict }: { verdict: Verdict }) {
  const { person, save } = usePerson()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(person?.name ?? '')
  const [phone, setPhone] = useState(person?.phone ?? '')
  const number = toWhatsAppNumber(phone)
  const text = familyMessage(verdict)

  if (editing) {
    return (
      <section className="flex flex-col gap-3 rounded-xl bg-kerb p-4">
        <Bi hi="भरोसे का एक व्यक्ति" en="One person you trust" className="font-sign text-xl" />
        <Field hi="नाम" en="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field hi="WhatsApp नंबर" en="WhatsApp number" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
        {phone && !number && <Bi hi="10 अंकों का नंबर लिखें" en="Enter a 10-digit number" className="text-lg text-stop" />}
        <Button hi="इस फ़ोन में सेव करें" en="Save on this phone" disabled={!name.trim() || !number} onClick={() => { save({ name: name.trim(), phone: number! }); setEditing(false) }} />
      </section>
    )
  }

  return (
    <div>
      {person ? (
        <a href={`https://wa.me/${person.phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="flex min-h-16 items-center rounded-xl bg-board px-4 py-2 font-sign text-xl leading-tight text-white">
          <Bi hi={`${person.name} से पूछें`} en={`Ask ${person.name} on WhatsApp`} />
        </a>
      ) : (
        <Button
          className="!bg-board" hi="घर वालों से पूछें" en="Ask my family"
          onClick={() => {
            if (navigator.share) navigator.share({ text }).catch(() => undefined) // closing the share sheet is fine
            else setEditing(true)
          }}
        />
      )}
      <button type="button" onClick={() => setEditing(true)} className="min-h-12 text-base underline underline-offset-4">
        {person ? 'व्यक्ति बदलें' : 'एक व्यक्ति सेव करें'} <span lang="en">{person ? 'Change person' : 'Save one person'}</span>
      </button>
    </div>
  )
}
