import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Choice, Page, yesNo } from '../components/ui'
import { useCase } from '../store/case'
import type { CallInfo } from '../types'

const questions: { key: keyof CallInfo; hi: string; en: string }[] = [
  { key: 'claimedOfficial', hi: 'क्या उसने खुद को बैंक, बिजली दफ्तर, पुलिस या सरकार का बताया?', en: 'Did they say they are from a bank, electricity office, police or government?' },
  { key: 'fromMobile', hi: 'क्या कॉल 10 अंकों वाले आम नंबर से आई?', en: 'Did the call come from an ordinary 10-digit number?' },
  { key: 'scanToReceive', hi: 'क्या पैसे पाने के लिए QR scan करने को कहा?', en: 'Did they ask you to scan a QR to GET money?' },
  { key: 'askedPinOtp', hi: 'क्या PIN या OTP माँगा?', en: 'Did they ask for your PIN or OTP?' },
  { key: 'askedApp', hi: 'क्या कोई ऐप डालने या स्क्रीन दिखाने को कहा?', en: 'Did they ask you to install an app or share your screen?' },
  { key: 'police', hi: 'क्या पुलिस, गिरफ़्तारी या पार्सल का डर दिखाया?', en: 'Did they threaten you with police, arrest or a parcel?' },
]

export default function CallScreen() {
  const go = useNavigate()
  const { input, setCall } = useCase()
  const [answers, setAnswers] = useState<Partial<CallInfo>>(input.call ?? {})

  return (
    <Page hi="कॉल में क्या कहा?" en="What did the caller say?">
      {questions.map((q) => (
        <Choice key={q.key} hi={q.hi} en={q.en} options={yesNo} value={answers[q.key]} onPick={(v) => setAnswers({ ...answers, [q.key]: v })} />
      ))}
      <Button
        hi="जाँचें" en="Check it" disabled={Object.keys(answers).length === 0}
        onClick={() => {
          // A question left blank counts as "no".
          const on = (k: keyof CallInfo) => answers[k] ?? false
          setCall({
            claimedOfficial: on('claimedOfficial'), fromMobile: on('fromMobile'), askedPinOtp: on('askedPinOtp'),
            askedApp: on('askedApp'), police: on('police'), scanToReceive: on('scanToReceive'),
          })
          go('/verdict')
        }}
      />
    </Page>
  )
}
