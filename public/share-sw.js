// Runs inside the service worker. Android sends what the user shared as a form to /share.
// We catch it here, keep it on the phone, and open the app, so sharing itself sends nothing to a server.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share') {
    event.respondWith(keep(event.request))
  }
})

async function keep(request) {
  const form = await request.formData()
  const text = String(form.get('text') || '')
  const link = String(form.get('url') || '')
  // Many apps put the link inside the text as well, so add it only once.
  const message = (text.includes(link) ? text : `${text} ${link}`).trim() || String(form.get('title') || '').trim()
  const image = form.get('image')

  const box = await caches.open('kavach-shared')
  if (message) await box.put('/shared/text', new Response(message))
  if (image && image.size) await box.put('/shared/image', new Response(image, { headers: { 'Content-Type': image.type } }))
  return Response.redirect('/share', 303)
}
