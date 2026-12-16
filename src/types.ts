export interface ParsedQR {
  kind: 'upi_pay' | 'upi_mandate' | 'emv' | 'url' | 'unknown'
  raw: string
  pa?: string; pn?: string; am?: number; tn?: string; mc?: string
  recur?: string; validityEnd?: string
}
export interface Message { text: string; sender?: 'mobile' | 'header' | 'unknown' }
export interface PaymentDetails {
  kind: 'collect' | 'pay_details'   // collect = someone asks for money; pay_details = typed UPI ID form
  upiId?: string; name?: string; amount?: number; note?: string
  userStarted?: boolean             // collect only
}
export interface CallInfo {
  claimedOfficial: boolean; fromMobile: boolean
  askedPinOtp: boolean; askedApp: boolean; police: boolean; scanToReceive: boolean
}
export interface CaseInput {
  messages: Message[]; qr?: ParsedQR; payment?: PaymentDetails; call?: CallInfo
  claimTap?: 'receive' | 'pay' | 'fee_to_receive' | 'not_sure'
  knowsSender?: boolean
}
export interface Flag { id: string; category: string; weight: number; en: string; hi: string; source?: string; matched?: string }
export interface Verdict {
  score: number; band: 'no_signs' | 'not_sure' | 'danger'
  scamType?: string; scamNameEn?: string; scamNameHi?: string
  flags: Flag[]; actionEn: string; actionHi: string
  askKnownSender: boolean
  money?: { claim: 'receive' | 'none'; direction: 'out'; amount?: number; payee?: string; repeats?: boolean }
  ms: number
}
export interface Report { target?: string; targetType: 'upi' | 'phone' | 'none'; scamType: string; score: number; deviceId: string }
