import { Link } from 'react-router-dom'
import { Bi } from './ui'

export function QRUnreadable() {
  return (
    <section role="alert" className="rounded-xl bg-caution p-4 text-xl">
      <Bi hi="मैं यह QR पढ़ नहीं पाया" en="I could not read this" className="font-sign" />
      <Bi hi="इसका मतलब यह नहीं कि QR ठीक है। साफ़ फ़ोटो से फिर कोशिश करें।" en="That does not mean the QR is fine. Try again with a clear photo." className="mt-1 text-lg" />
      <Link to="/payment" className="mt-2 flex min-h-12 items-center underline underline-offset-4">UPI ID खुद लिखें <span lang="en" className="ml-2">Type the UPI ID</span></Link>
    </section>
  )
}
