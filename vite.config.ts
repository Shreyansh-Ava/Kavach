import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // The app, fonts, Hindi audio, and the QR and OCR files in public/vendor
        globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2,mp3,wasm,gz}'],
        importScripts: ['/share-sw.js'], // catches what other apps share with Kavach
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024, // the OCR engine is 3.9 MB; the default stops at 2
      },
      manifest: {
        name: 'Kavach',
        short_name: 'Kavach',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffc53d',
        theme_color: '#c2255c',
        // Puts Kavach in the Android share list. public/share-sw.js receives it on the phone.
        share_target: {
          action: '/share',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { title: 'title', text: 'text', url: 'url', files: [{ name: 'image', accept: ['image/*'] }] },
        },
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
