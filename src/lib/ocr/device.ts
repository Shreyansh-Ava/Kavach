import type { Worker } from 'tesseract.js'

// The defaults load from a CDN. Our own copies also work offline.
const FILES = '/vendor/tesseract'
let ready: Promise<Worker> | undefined

/** Reads Hindi and English on the phone. The first call is slow because it loads about 7 MB. */
export async function readOnDevice(img: Blob): Promise<string> {
  ready ??= startWorker()
  try {
    const worker = await ready
    return (await worker.recognize(img)).data.text
  } catch (error) {
    ready = undefined // start fresh next time
    throw error
  }
}

async function startWorker(): Promise<Worker> {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  // English goes first: with Hindi first, the digit 1 is often lost from amounts and phone numbers.
  const worker = await createWorker('eng+hin', OEM.LSTM_ONLY, {
    workerPath: `${FILES}/worker.min.js`,
    corePath: `${FILES}/tesseract-core-simd-lstm.wasm.js`,
    langPath: FILES,
    workerBlobURL: false,
  })
  // The default layout mode drops a big amount standing alone on its line.
  await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO })
  return worker
}
