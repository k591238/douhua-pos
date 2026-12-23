import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages 的 base 與 PWA scope 於 Phase 4 設定
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
