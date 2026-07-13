import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  root: 'src/renderer',
  base: './',
  plugins: [react()],
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        login: resolve(__dirname, 'src/renderer/login.html'),
        popup: resolve(__dirname, 'src/renderer/popup.html'),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
})
