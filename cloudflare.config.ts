import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'plazma-buyer-account',
    entrypoint: './server/index.ts',
    compatibilityDate: '2026-12-17',
    compatibilityFlags: ['nodejs_compat'],
    assets: {
      runWorkerFirst: ['/api', '/api/*'],
    },
  },
})
