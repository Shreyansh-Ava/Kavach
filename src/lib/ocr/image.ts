const WIDTH = 1000
const MAX_BYTES = 300 * 1024 // ocr-proxy refuses anything bigger

/** Makes a JPEG at most 1000 px wide and, when possible, under 300 KB. */
export async function shrinkImage(img: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(img)
  const scale = Math.min(1, WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff' // JPEG has no transparency
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  let jpeg = await toJpeg(canvas, 0.8)
  for (const quality of [0.6, 0.4]) {
    if (jpeg.size > MAX_BYTES) jpeg = await toJpeg(canvas, quality)
  }
  return jpeg
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make a JPEG'))), 'image/jpeg', quality),
  )
}
