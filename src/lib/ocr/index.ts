import { shrinkImage } from './image'
import { readOnDevice } from './device'
import { readInCloud } from './cloud'

/** Cloud first, if it is switched on. If it is off, offline, slow or broken, the phone reads the picture itself. */
export async function readScreenshot(
  img: Blob,
): Promise<{ text: string; ms: number; via: 'cloud' | 'device' }> {
  const start = performance.now()
  const small = await shrinkImage(img)
  let via: 'cloud' | 'device' = 'cloud'
  let text = await readInCloud(small).catch(() => null)
  if (text === null) {
    via = 'device'
    text = await readOnDevice(small)
  }
  return { text: text.trim(), ms: Math.round(performance.now() - start), via }
}
