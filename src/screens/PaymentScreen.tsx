import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bi, Button, Choice, Field, Page, type Option } from '../components/ui'
import { useCase } from '../store/case'
import type { PaymentDetails } from '../types'

const kinds: Option<PaymentDetails['kind']>[] = [
  { value: 'collect', hi: 'किसी ने मुझे रिक्वेस्ट भेजी', en: 'Someone sent me a request' },
  { value: 'pay_details', hi: 'मैं पैसे भेजने से पहले जाँच रहा/रही हूँ', en: 'I am checking before I pay' },
]
const started: Option<string>[] = [
  { value: 'yes', hi: 'हाँ, मैंने शुरू किया', en: 'Yes, I started it' },
  { value: 'no', hi: 'नहीं, यह अचानक आई', en: 'No, it came suddenly' },
  { value: 'unsure', hi: 'पता नहीं', en: 'I do not know' },
]

export default function PaymentScreen() {
  const go = useNavigate()
  const setPayment = useCase((s) => s.setPayment)
  // The screenshot screen may send details it has already read.
  const from = useLocation().state as PaymentDetails | null
  const [kind, setKind] = useState<PaymentDetails['kind'] | undefined>(from?.kind)
  const [mine, setMine] = useState<string>()
  const [upiId, setUpiId] = useState(from?.upiId ?? '')
  const [name, setName] = useState(from?.name ?? '')
  const [amount, setAmount] = useState(from?.amount?.toString() ?? '')
  const [note, setNote] = useState(from?.note ?? '')

  const ready = Boolean(kind && (upiId.trim() || name.trim()) && (kind === 'pay_details' || mine))

  function check() {
    if (!kind) return
    const value = Number(amount.replace(/,/g, ''))
    setPayment({
      kind,
      upiId: upiId.trim() || undefined,
      name: name.trim() || undefined,
      amount: amount.trim() && Number.isFinite(value) && value >= 0 ? value : undefined,
      note: note.trim() || undefined,
      userStarted: kind === 'collect' && mine !== 'unsure' ? mine === 'yes' : undefined,
    })
    go('/verdict')
  }

  return (
    <Page hi="UPI की जानकारी" en="UPI details">
      <Choice hi="क्या हुआ?" en="What happened?" options={kinds} value={kind} onPick={setKind} />
      {kind === 'collect' && (
        <Choice hi="क्या यह पेमेंट अभी आपने खुद शुरू किया?" en="Did you start this payment just now?" options={started} value={mine} onPick={setMine} />
      )}
      <Field hi="UPI ID" en="Like name@bank" value={upiId} onChange={(e) => setUpiId(e.target.value)} inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      <Field hi="दिखने वाला नाम" en="Name shown" value={name} onChange={(e) => setName(e.target.value)} />
      <Field hi="रकम (₹)" en="Amount" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} inputMode="decimal" />
      <Field hi="नोट" en="Note" value={note} onChange={(e) => setNote(e.target.value)} />
      <Button hi="जाँचें" en="Check it" disabled={!ready} onClick={check} />
      {!ready && <Bi hi="UPI ID या नाम लिखें और ऊपर के सवाल का जवाब दें।" en="Enter a UPI ID or name, and answer the question above." className="text-base" />}
    </Page>
  )
}
