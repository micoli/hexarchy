import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  plugins: [
    // Phones on the LAN need HTTPS: crypto.randomUUID and crypto.subtle only exist in a secure context.
    mode === 'lan' && basicSsl(),
    react(),
    VitePWA({
      // A new version waits for every tab to close: reloading would interrupt a running match.
      registerType: 'prompt',
      manifest: {
        name: 'Hexarchy',
        short_name: 'Hexarchy',
        description: 'Isometric 3D space RTS on a hex grid',
        lang: 'fr',
        display: 'standalone',
        background_color: '#05080d',
        theme_color: '#05080d',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,glb,woff2}'] },
    }),
  ],
  worker: { format: 'es' },
  build: { sourcemap: 'hidden' },
  test: { exclude: ['e2e/**', 'node_modules/**'], server: { deps: { inline: ['@micoli/p2p-game'] } } },
}))
