// Trains the small wording model and writes weights.json. Run: node src/engine/model/train.mjs
// Data sources and licences are in DATA.md. No outside data is kept in this repo, only the finished weights.
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const here = new URL('.', import.meta.url)
const INDIA = { url: 'https://raw.githubusercontent.com/AradhayVij/ScamShield/52fb5e920f361edd2b4871780258e4dd0dafdb38/data/labeled.json', sha: '5f1e13fa93e0a9cf8d9cdc11c5678e313b34ad115a61ce6d9e5579a93aa61d97' }
const UCI = { url: 'https://raw.githubusercontent.com/justmarkham/pycon-2016-tutorial/master/data/sms.tsv', sha: '7d039a24a6083ed9ef0f806ebad56bbb976e3aeb8de05669173bfdc4996c239d' }
const UCI_COUNT = 1500
const ROUNDS = 40, STEP = 0.5, SHRINK = 1e-5

// The same "random" numbers every time, so the result can be repeated.
let seed = 7
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
const pick = (list) => list[Math.floor(random() * list.length)]
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

async function download({ url, sha }) {
  const bytes = Buffer.from(await (await fetch(url)).arrayBuffer())
  if (createHash('sha256').update(bytes).digest('hex') !== sha) throw new Error(`${url} is not the file we checked`)
  return bytes.toString('utf8')
}

/** Every row is { text, scam: 1 or 0, group }. Near-copies share a group. */
async function loadRows() {
  // 1. Sentences written by an AI assistant for this project, with the blanks filled in
  const { copies, slots, scam, genuine } = JSON.parse(readFileSync(new URL('templates.json', here), 'utf8'))
  const fill = (line) => line.replace(/\{(\w+)\}/g, (_, name) => pick(slots[name]))
  const written = [[scam, 1], [genuine, 0]].flatMap(([lines, label]) =>
    lines.flatMap((line) => Array.from({ length: copies }, () => ({ text: fill(line), scam: label, group: line }))))
  // 2. Indian SMS. Only the half marked "tune"; the other half belongs to our final test.
  const india = JSON.parse(await download(INDIA)).filter((r) => r.split === 'tune')
    .map((r) => ({ text: r.text, scam: r.kind === 'scam' ? 1 : 0, group: r.group, india: true }))
  // 3. Everyday genuine texts
  const uci = (await download(UCI)).split('\n').filter((l) => l.startsWith('ham\t'))
    .map((l) => ({ text: l.slice(4).trim(), scam: 0, group: l }))
  return [...written, ...india, ...shuffle(uci).slice(0, UCI_COUNT)]
}

/** Logistic regression: learn one weight per slot. Scams and genuine messages count equally in total. */
function train(rows, size) {
  const w = new Float64Array(size), speed = new Float64Array(size).fill(1e-8)
  const scams = rows.filter((r) => r.scam).length
  const share = [rows.length / 2 / (rows.length - scams), rows.length / 2 / scams]
  let bias = 0
  for (let round = 0; round < ROUNDS; round++) {
    for (const { slots, scam } of shuffle([...rows])) {
      const x = 1 / Math.sqrt(slots.length)
      const guess = 1 / (1 + Math.exp(-(bias + x * slots.reduce((sum, s) => sum + w[s], 0))))
      const miss = (guess - scam) * share[scam]
      bias -= 0.05 * miss
      for (const s of slots) {
        const slope = miss * x + SHRINK * w[s]
        speed[s] += slope * slope
        w[s] -= (STEP * slope) / Math.sqrt(speed[s])
      }
    }
  }
  return { w, bias }
}

const vite = await createServer({ configFile: false, appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
const { features, SLOTS } = await vite.ssrLoadModule('/src/engine/model/features.ts')
const { cleanText } = await vite.ssrLoadModule('/src/engine/text.ts')
const rows = (await loadRows()).map((r) => ({ ...r, slots: features(cleanText(r.text)) }))
console.log(`${rows.length} messages, ${rows.filter((r) => r.scam).length} scams`)

if (process.argv.includes('--check')) {
  // Train on 4 parts, test on the 5th, five times. Groups stay together. This is how we chose the cut-off.
  const groups = shuffle([...new Set(rows.map((r) => r.group))])
  const part = new Map(groups.map((g, i) => [g, i % 5]))
  const tested = [0, 1, 2, 3, 4].flatMap((k) => {
    const { w, bias } = train(rows.filter((r) => part.get(r.group) !== k), SLOTS)
    return rows.filter((r) => part.get(r.group) === k).map((r) => ({
      ...r, chance: 1 / (1 + Math.exp(-(bias + r.slots.reduce((sum, s) => sum + w[s], 0) / Math.sqrt(r.slots.length)))),
    }))
  })
  for (const cut of [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
    const rate = (keep) => { const set = tested.filter(keep); return `${((100 * set.filter((r) => r.chance >= cut).length) / set.length).toFixed(1)}%` }
    console.log(`cut ${cut}: scams caught ${rate((r) => r.scam)}, genuine flagged ${rate((r) => !r.scam)}, genuine Indian SMS flagged ${rate((r) => !r.scam && r.india)}`)
  }
} else {
  const { w, bias } = train(rows, SLOTS)
  // Store each weight as one whole number from -127 to 127, to keep the file small
  const scale = w.reduce((top, v) => Math.max(top, Math.abs(v)), 0) / 127
  const small = Int8Array.from(w, (v) => Math.round(v / scale))
  writeFileSync(new URL('weights.json', here), JSON.stringify({ bias, scale, weights: Buffer.from(small.buffer).toString('base64') }) + '\n')
  console.log('wrote weights.json')
}
await vite.close()
