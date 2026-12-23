import { drizzle } from 'drizzle-orm/d1'
import { createLocalD1 } from './local-d1.ts'
import { localDatabaseId } from '../cloudflare.config.ts'
import { seed } from './seed.ts'

const runtime = createLocalD1(localDatabaseId, '.cloudflare/state/v3')

try {
  const db = await runtime.getD1Database('DB')
  await seed(drizzle(db))
  console.log('Учебная заявка № 853933 загружена в локальную D1')
} finally {
  await runtime.dispose()
}
