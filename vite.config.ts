import { cloudflare } from '@cloudflare/vite-plugin'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode, isPreview }) => ({
  plugins: [
    react(),
    mode !== 'test' && cloudflare({
      inspectorPort: isPreview ? false : undefined,
      persistState: isPreview && process.env.PLAYWRIGHT_D1_DIR
        ? { path: process.env.PLAYWRIGHT_D1_DIR }
        : true,
    }),
  ],
  base: './',
}))
