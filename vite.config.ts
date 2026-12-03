import { defineConfig } from 'vite'

export default defineConfig({
  build: { rollupOptions: { input: 'cafe-demo.html' } },
})
