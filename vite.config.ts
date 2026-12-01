import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'github' ? '/ATLAS/' : './',
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 2500
  }
}))