import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { studioProxy } from './scripts/studio-proxy.mjs'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/studio.llm.config.mjs'] },
  },
  plugins: [vue(), {
    name: 'aigokey-studio-api',
    configureServer(server) { server.middlewares.use(studioProxy) },
    configurePreviewServer(server) { server.middlewares.use(studioProxy) },
  }],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
