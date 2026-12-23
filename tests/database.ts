import { readdirSync, readFileSync } from 'node:fs'
import { drizzle } from 'drizzle-orm/d1'
import type { Miniflare } from 'miniflare'
import { seed } from '../scripts/seed'

export async function prepareTestDatabase(runtime: Miniflare) {
  const d1 = await runtime.getD1Database('DB')
  for (const file of readdirSync('migrations').filter(name => name.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8')
    const statements = sql.split(';').map(part => part.trim()).filter(Boolean)
    await d1.batch(statements.map(statement => d1.prepare(statement)))
  }
  const db = drizzle(d1)
  await seed(db)
  return db
}
