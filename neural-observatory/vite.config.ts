import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@huggingface/transformers', '@mediapipe/tasks-vision'],
  },
  build: {
    chunkSizeWarningLimit: 4000,
  },
})
