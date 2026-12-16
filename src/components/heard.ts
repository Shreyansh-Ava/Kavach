import type { CallInfo } from '../types'

// People do not repeat the caller word for word. They say "they are asking for my OTP".
// This turns such a story into answers to the same questions the call screen asks. The user can correct them.
const HEARD: [keyof CallInfo, RegExp][] = [
  ['askedPinOtp', /\b(?:otp|o t p|pin(?! ?code)|cvv|password|(?<!(?:qr|pin|delivery) ?)code)\b|ओटीपी|ओ टी पी|पिन(?! ?कोड)|पासवर्ड|सीवीवी|(?<!(?:क्यूआर|पिन|डिलीवरी) ?)कोड/i],
  ['scanToReceive', /(?:scan|qr|स्कैन|क्यूआर).*(?:receive|get|refund|cashback|milega|milenge|paise aa|मिल|पाने|रिफंड|कैशबैक|आएंगे|आ जाए)|(?:receive|get|refund|cashback|milega|milenge|मिल|पाने|रिफंड|कैशबैक).*(?:scan|qr|स्कैन|क्यूआर)/i],
  ['askedApp', /any ?desk|team ?viewer|screen ?shar|(?:install|download|daal).*\bapp\b|\bapp\b.*(?:install|download|daal)|एनीडेस्क|एनी डेस्क|टीमव्यूअर|स्क्रीन (?:शेयर|दिखा)|(?:ऐप|एप|ऐप्प).*(?:डाउनलोड|डाल|इंस्टॉल)|(?:डाउनलोड|इंस्टॉल).*(?:ऐप|एप)/i],
  ['police', /\b(?:arrest(?:ed)?|warrant|jail|giraftar\w*|illegal|drugs)\b|(?:police|cbi|court).*\bcase\b|गिरफ्तार|गिरफ़्तार|वारंट|जेल|अरेस्ट|ड्रग्स|गैरकानूनी|(?:पुलिस|सीबीआई|कोर्ट|कस्टम).*(?:केस|मामला)/i],
  ['claimedOfficial', /\b(?:bank|police|cbi|customs|electricity|bijli|government|sarkar\w*|rbi|officer|customer care)\b|बैंक|पुलिस|बिजली|सरकार|अधिकारी|अफसर|अफ़सर|कस्टमर केयर|सीबीआई|कस्टम/i],
]
// "They did not ask for an OTP" is a no. "If you don't tell the OTP, then..." is still a yes.
const NOT = /\b(?:not|never|didn't|don't|nahi|nahin|no)\b|नहीं/i
const THEN = /नहीं.*(?:तो|वरना)(?:\s|$)|\bnahi.*\b(?:to|toh|warna)\b|\b(?:if|otherwise|or else)\b/i
// "I did not tell them" is about the user. The caller still asked.
const REFUSED = /मैंने.*नहीं|\bmaine\b.*\bnahin?\b|\bi (?:did not|didn't|never|refused)\b/i

export function answersFrom(story: string): CallInfo {
  const answers: CallInfo = { claimedOfficial: false, fromMobile: false, askedPinOtp: false, askedApp: false, police: false, scanToReceive: false }
  for (const part of story.split(/[.,;!?।\n]|\b(?:but|lekin|(?<!(?:naam|number|phone|link|app|account) )par)\b|लेकिन|मगर/i)) {
    if (NOT.test(part) && !THEN.test(part) && !REFUSED.test(part)) continue
    for (const [key, words] of HEARD) if (words.test(part)) answers[key] = true
  }
  return answers
}
