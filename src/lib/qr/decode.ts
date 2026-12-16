import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill'
import type { ParsedQR } from '../../types'
import { parseQR } from './parse'

// The default loads this file from a CDN. Our own copy also works offline.
prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) =>
      path.endsWith('.wasm') ? '/vendor/zxing_reader.wasm' : prefix + path,
  },
})

const detector = new BarcodeDetector({ formats: ['qr_code'] })
const MAX_SIDE = 4096 // a bigger canvas can crash a cheap phone

/** Finds every QR in a photo or screenshot. An empty list means "I could not read this". */
export async function decodeImage(img: Blob): Promise<ParsedQR[]> {
  const bitmap = await createImageBitmap(img).catch(() => null)
  if (!bitmap) return [] // broken file or a format this phone cannot open
  try {
    const found = await decodeSource(draw(bitmap, 1))
    return found.length > 0 ? found : await decodeSource(draw(bitmap, 2))
  } finally {
    bitmap.close()
  }
}

/** Reads one canvas or one camera frame. */
export async function decodeSource(source: HTMLCanvasElement | HTMLVideoElement): Promise<ParsedQR[]> {
  const codes = await detector.detect(source)
  return codes.map((code) => parseQR(code.rawValue))
}

function draw(bitmap: ImageBitmap, scale: number): HTMLCanvasElement {
  const fit = Math.min(scale, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * fit)
  canvas.height = Math.round(bitmap.height * fit)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // a see-through PNG would otherwise turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}
