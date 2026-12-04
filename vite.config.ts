import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import { chatMiddleware } from './server/chat.mjs'

function attachChat(server: ViteDevServer | PreviewServer) {
  server.middlewares.use(chatMiddleware)
}

export default defineConfig({
  plugins: [{ name: 'quqyq-chat', configureServer: attachChat, configurePreviewServer: attachChat }],
  build: { rollupOptions: { input: ['index.html', 'cafe-demo.html', 'preview.html'] } },
})
