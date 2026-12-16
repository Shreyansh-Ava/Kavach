import { describe, expect, test } from 'vitest'
import type { CaseInput } from '../types'
import { analyze } from './index'
import testMessages from './test_messages.json'
import { cleanText } from './text'
import { SLOTS } from './model/features'
import { CUT_OFF, wordingChance } from './model'
import templates from './model/templates.json'
import file from './model/weights.json'

const say = (text: string): CaseInput => ({ messages: [{ text }] })
const onlyModel = (text: string) => {
  const v = analyze(say(text))
  return v.flags.some((f) => f.id === 'model_wording') ? v : undefined
}
// No rule fires on this one, but the wording is like known scams.
const REWORDED = 'Dear customer your reward points worth 5899 expire today. Redeem in cash by installing SBI Rewards apk'

test('the weights fit the features', () => expect(atob(file.weights)).toHaveLength(SLOTS))

describe('the model alone', () => {
  test('says not sure when no rule fires', () => {
    expect(analyze(say(REWORDED))).toMatchObject({ score: 50, band: 'not_sure' })
    expect(analyze(say(REWORDED)).flags.map((f) => f.id)).toEqual(['model_wording'])
  })

  test('never reaches danger, on every scam sentence it learned from', () => {
    const heard = templates.scam.map(onlyModel).filter((v) => v !== undefined)
    expect(heard.length).toBeGreaterThan(0)
    for (const v of heard) expect(v).toMatchObject({ score: 50, band: 'not_sure' })
  })

  test('stays quiet when the message asks for nothing', () => {
    const text = 'Lottery winner announced, lucky customer gets prize'
    expect(wordingChance(cleanText(text))).toBeGreaterThan(CUT_OFF)
    expect(onlyModel(text)).toBeUndefined()
  })

  test('stays quiet on our genuine messages', () => {
    for (const m of testMessages.messages.filter((m) => m.expected === 'no_signs')) expect(onlyModel(m.text), m.text).toBeUndefined()
  })
})

test('adding more to a case never lowers the score', () => {
  const first = analyze(say(REWORDED)).score
  const more: CaseInput[] = [
    { ...say(REWORDED), knowsSender: false },
    { ...say(REWORDED), payment: { kind: 'collect', name: 'Ravi' } },
    { messages: [{ text: REWORDED }, { text: 'Act immediately, reply within 2 hours' }] },
  ]
  for (const input of more) expect(analyze(input).score).toBeGreaterThanOrEqual(first)
})
