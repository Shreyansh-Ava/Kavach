// What another app shared with Kavach. The service worker (public/share-sw.js) puts it in this box.
const BOX = 'kavach-shared'

export interface Shared { text?: string; image?: Blob }

/** Takes the shared item out of the box, so it is used once and not kept. */
export async function takeShared(): Promise<Shared> {
  if (!('caches' in window)) return {}
  const box = await caches.open(BOX)
  const [text, image] = await Promise.all([box.match('/shared/text'), box.match('/shared/image')])
  const shared = { text: await text?.text(), image: await image?.blob() }
  await caches.delete(BOX)
  return shared
}

// Carries a shared picture from the share screen to the screenshot screen.
let picture: Blob | undefined
export const passPicture = (image: Blob) => { picture = image }
export const sharedPicture = () => picture
export const clearSharedPicture = () => { picture = undefined }
