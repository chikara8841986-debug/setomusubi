import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ケアタク（事業所向けの業務管理アプリ）。せとむすび（5173番）と同時に開発できるよう 5174番を使う。
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
  },
})
