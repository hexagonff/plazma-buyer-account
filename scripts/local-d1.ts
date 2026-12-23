import { Miniflare } from 'miniflare'

// Без каталога хранения каждый тест получает отдельную временную D1.
export function createLocalD1(id: string, resourcePersistencePath?: string) {
  return new Miniflare({
    cf: false,
    enableDevRegistry: false,
    resourcePersistencePath,
    workers: [{
      config: {
        name: 'buyer-data',
        compatibilityDate: '2026-12-17',
        env: { DB: { type: 'd1', id } },
        manifest: {
          mainModule: 'local.js',
          modules: { 'local.js': { type: 'esm', contents: 'export default {}' } },
        },
      },
    }],
  })
}
