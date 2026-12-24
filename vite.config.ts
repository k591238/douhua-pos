import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** GitHub Pages 的子路徑，必須與倉庫名稱相同，否則會白屏 */
const PAGES_BASE = '/douhua-pos/'

export default defineConfig(({ command, isPreview }) => {
  const base = command === 'build' || isPreview ? PAGES_BASE : '/'
  return {
    base,
    define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // 不自動更新：由使用者按下按鈕才換新版，絕不在結帳中途重新整理
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['apple-touch-icon.png', 'favicon-48.png'],
        manifest: {
          id: base,
          name: '豆花收銀',
          short_name: '豆花收銀',
          description: '市集攤位離線收銀與記帳',
          lang: 'zh-Hant-TW',
          start_url: base,
          scope: base,
          display: 'standalone',
          theme_color: '#050505',
          background_color: '#eee9df',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // 圖示由 includeAssets 與 manifest 加入
          globPatterns: ['**/*.{js,css,html,woff2,webp}'],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
  }
})
