import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { z } from 'zod'
import { localDatabaseId } from '../cloudflare.config.ts'
import { seed } from './seed.ts'

const database = 'plazma-buyer-account-demo'
const cli = resolve('node_modules/cf/bin/cf')

function cf(args: string[], cwd = process.cwd()) {
  return execFileSync(process.execPath, [cli, ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, CI: 'true' }, stdio: ['ignore', 'pipe', 'inherit'],
  })
}

function demoDatabaseId() {
  const databases = z.array(z.object({ name: z.string(), uuid: z.uuid() }))
    .parse(JSON.parse(cf(['d1', 'list'])))
  const matches = databases.filter(db => db.name === database)
  if (matches.length !== 1) throw new Error(`Проверьте аккаунт и наличие отдельной D1 ${database}`)
  return matches[0]!.uuid
}

async function setup(id: string) {
  console.log(cf(['d1', 'migrations', 'apply', id]))
  const db = drizzle(
    async () => { throw new Error('Импорт выполняется только одной транзакцией') },
    async statements => {
      const batch = statements.map(({ sql, params }) => ({ sql, params }))
      const response = cf(['d1', 'query', id, '--batch', JSON.stringify(batch)])
      const results = z.array(z.object({ success: z.literal(true), results: z.array(z.unknown()) }))
        .length(batch.length).parse(JSON.parse(response))
      return results.map(result => ({ rows: result.results }))
    },
  )
  await seed(db)
  console.log(`Учебная заявка № 853933 загружена в ${database}`)
}

function deploy(source: string) {
  const config = 'workers/default/worker.config.json'
  const worker = JSON.parse(readFileSync(join(source, config), 'utf8'))
  if (worker.name !== 'plazma-buyer-account' || worker.env?.DB?.type !== 'd1' ||
      worker.env.DB.id !== localDatabaseId) throw new Error('Проверьте сборку и привязку DB')
  // Подменяем локальный идентификатор только в одноразовой копии проверенной сборки.
  worker.env.DB.id = demoDatabaseId()
  const release = mkdtempSync(join(tmpdir(), 'plazma-release-'))
  try {
    const output = join(release, '.cloudflare/output/v1')
    cpSync(source, output, { recursive: true })
    writeFileSync(join(output, config), JSON.stringify(worker))
    console.log(cf(['deploy', '--prebuilt', '--no-provision'], release))
  } finally {
    rmSync(release, { recursive: true, force: true })
  }
}

const [action, source = '.cloudflare/output/v1'] = process.argv.slice(2)
if (action === 'setup') await setup(demoDatabaseId())
else if (action === 'deploy') deploy(source)
else throw new Error('Выберите setup или deploy')
