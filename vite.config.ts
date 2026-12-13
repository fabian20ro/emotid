import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { catalogStartupGuard } from './scripts/catalog-startup-guard'
import en from './src/i18n/en.json'
import ro from './src/i18n/ro.json'

let outputDir: string

export default defineConfig({
  plugins: [
    {
      name: 'offline-assets',
      configResolved(config) {
        outputDir = resolve(config.root, config.build.outDir)
      },
      transformIndexHtml(html) {
        const messages = [en, ro].map(({ routeLoading }) => [routeLoading.startupError, routeLoading.retry])
        return html.replace('__STARTUP_MESSAGES__', () => JSON.stringify(messages).replaceAll('<', '\\u003c'))
      },
    },
    catalogStartupGuard(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png'],
      workbox: {
        // Keep each open tab's lazy graph usable; activate updates after all app tabs close.
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{css,html,ico,js,png,svg,webmanifest}'],
        // HTTP 200 can still be empty. Change the cache key too, so old unchecked
        // entries cannot satisfy installation without a verified fetch.
        manifestTransforms: [async entries => ({
          manifest: await Promise.all(entries.map(async entry => {
            if (!/^assets\/.*\.(js|css)$/.test(entry.url)) return entry
            const bytes = await readFile(resolve(outputDir, entry.url))
            if (!bytes.length) throw new Error(`Empty build asset: ${entry.url}`)
            const integrity = 'sha256-' + createHash('sha256').update(bytes).digest('base64')
            return { ...entry, integrity, revision: integrity }
          })),
        })],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'Emot-ID',
        short_name: 'Emot-ID',
        description: 'Explore emotions through words, body sensations, and affect mapping.',
        id: '/emotid/',
        theme_color: '#f7f7f3',
        background_color: '#f7f7f3',
        display: 'standalone',
        orientation: 'portrait',
        categories: ['lifestyle', 'utilities'],
        scope: '/emotid/',
        start_url: '/emotid/',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  base: '/emotid/',
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react'
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'vendor-motion'
          }
          return undefined
        },
      },
    },
  },
})
