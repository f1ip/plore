import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      input: {
        app: path.resolve(__dirname, 'index.html'),
        // Desktop showcase that frames the app in a phone: /preview/
        preview: path.resolve(__dirname, 'preview/index.html'),
        // Pitch site: the Phase 1 deck as a web page, with the prototype embedded in order
        pitch: path.resolve(__dirname, 'pitch/index.html'),
        // Classroom demo: phones play at /play/, the projector runs /host/
        play: path.resolve(__dirname, 'play/index.html'),
        host: path.resolve(__dirname, 'host/index.html'),
      },
    },
  },
})
