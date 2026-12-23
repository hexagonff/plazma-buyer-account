import { bindings, defineConfig } from 'cf/config'

// Фиксированный UUID связывает локальные миграции, импорт и эмулятор Workers.
export const localDatabaseId = '00000000-0000-4000-8000-000000853933'

export default defineConfig({
  worker: {
    name: 'plazma-buyer-account',
    entrypoint: './server/index.ts',
    compatibilityDate: '2026-12-17',
    compatibilityFlags: ['nodejs_compat'],
    env: { DB: bindings.d1({ id: localDatabaseId }) },
    assets: {
      runWorkerFirst: ['/api', '/api/*'],
    },
  },
})
