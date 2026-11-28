import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: [
        'favicon.svg',
        'logo-dbe.png',
        'logo-dbe-roteiros.png',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png'
      ],
      manifest: {
        name: 'DBE Apresentações',
        short_name: 'DBE Roteiros',
        description: 'Plataforma de apresentações e teleprompter profissional',
        theme_color: '#0090D0',
        background_color: '#0A0A0A',
        lang: 'pt-BR',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        shortcuts: [
          {
            name: 'Teleprompter Rápido',
            short_name: 'Rápido',
            url: '/teleprompter-rapido',
            icons: [{ src: 'pwa-192x192.png?v=dbe-roteiros-20261128', sizes: '192x192' }]
          },
          {
            name: 'Nova Apresentação',
            short_name: 'Nova',
            url: '/novo',
            icons: [{ src: 'pwa-192x192.png?v=dbe-roteiros-20261128', sizes: '192x192' }]
          }
        ],
        icons: [
          {
            src: 'pwa-192x192.png?v=dbe-roteiros-20261128',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: 'pwa-512x512.png?v=dbe-roteiros-20261128',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        // Pass ALL external requests (especially Google Apps Script / JSONP) straight to network
        runtimeCaching: [
          {
            // Google Apps Script must be NetworkOnly to allow JSONP to work.
            urlPattern: /^https:\/\/script\.google\.com\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            // Google Fonts
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    })
  ],
})
