import { once } from 'node:events'
import { readFileSync, readdirSync } from 'node:fs'
import type { Server } from 'node:http'
import { drizzle } from 'drizzle-orm/d1'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { createLocalD1 } from '../scripts/local-d1'
import { readFixture } from '../scripts/fixture'
import { seed } from '../scripts/seed'
import { createApi } from '../server/api'
import { processingStatus } from '../server/orders'
import { invoices, orders, orderItems, payers } from '../server/schema'
import { apiErrorSchema, orderResponseSchema } from '../shared/api'

const pdf = readFileSync('materials/invoice-demo.pdf')
const fixture = readFixture()
const runtime = createLocalD1('test-orders')
let server: Server
let url: string

beforeAll(async () => {
  const d1 = await runtime.getD1Database('DB')
  for (const file of readdirSync('migrations').filter(name => name.endsWith('.sql')).sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8')
    const statements = sql.split(';').map(part => part.trim()).filter(Boolean)
    await d1.batch(statements.map(statement => d1.prepare(statement)))
  }
  const db = drizzle(d1)
  await seed(db)
  await seed(db)
  server = createApi(db, pdf).listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Не удалось запустить API')
  url = `http://127.0.0.1:${address.port}/api/orders`
})

afterAll(async () => {
  server?.close()
  await runtime.dispose()
})

async function requestOrder(query = '') {
  const response = await fetch(`${url}/853933${query}`)
  expect(response.status).toBe(200)
  return orderResponseSchema.parse(await response.json())
}

test('двойной импорт сохраняет единственную заявку и все исходные данные', async () => {
  const db = drizzle(await runtime.getD1Database('DB'))
  for (const table of [payers, orders, invoices]) expect(await db.select().from(table)).toHaveLength(1)
  expect(await db.select().from(orderItems)).toHaveLength(10)
  const current = await requestOrder()
  expect(current).toMatchObject({
    number: fixture.number, payer: fixture.payer, currency: 'RUB', processingStatus: 'partial',
    processedCount: 9, totalCount: 10, totalKopecks: 13_178_600, paymentStatus: 'unpaid',
    invoice: { number: fixture.invoice.number, filename: fixture.invoice.filename },
  })
  expect(current.items).toEqual(fixture.items)
  expect(current.scenarios).toEqual([
    { id: 'received', processedCount: 0 }, { id: 'matching', processedCount: 3 }, { id: 'partial', processedCount: 9 },
  ])
})

test.each([
  ['received', 0, null],
  ['matching', 3, 5_018_400],
] as const)('сценарий %s скрывает недоступные предложения без записи в базу', async (scenario, count, sum) => {
  const initial = await requestOrder()
  const order = await requestOrder(`?scenario=${scenario}`)
  expect(order).toMatchObject({
    scenario, processingStatus: scenario, processedCount: count, totalKopecks: sum,
    totalCount: 10, invoice: null, paymentStatus: null,
  })
  expect(order.items.slice(0, count)).toEqual(fixture.items.slice(0, count))
  for (const item of order.items.slice(count)) {
    const original = fixture.items[item.id - 1]!
    expect(item).toEqual({
      ...original, status: 'pending', supplierName: null, supplierSku: null,
      unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null,
    })
  }
  expect(await requestOrder()).toEqual(initial)
})

test('счёт выдаётся по ссылке заявки и совпадает с файлом из задания', async () => {
  const { invoice } = await requestOrder()
  expect(invoice?.url).toBe('/api/orders/853933/invoice.pdf?scenario=partial')
  const response = await fetch(new URL(invoice!.url, url))
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe('application/pdf')
  expect(response.headers.get('content-disposition')).toContain('invoice-demo.pdf')
  expect(Buffer.from(await response.arrayBuffer()).equals(pdf)).toBe(true)
})

test.each([
  ['853933?scenario=complete', 400, 'INVALID_REQUEST'],
  ['853933?scenario=matching&scenario=partial', 400, 'INVALID_REQUEST'],
  ['853933?other=value', 400, 'INVALID_REQUEST'],
  ['abc', 400, 'INVALID_REQUEST'],
  ['%FF', 400, 'INVALID_REQUEST'],
  ['999999', 404, 'ORDER_NOT_FOUND'],
  ['999999/invoice.pdf', 404, 'ORDER_NOT_FOUND'],
  ['853933/invoice.pdf?scenario=received', 404, 'INVOICE_NOT_FOUND'],
  ['853933/invoice.pdf?scenario=matching', 404, 'INVOICE_NOT_FOUND'],
  ['853933/invoice.pdf?scenario=wrong', 400, 'INVALID_REQUEST'],
] as const)('ошибка %s возвращает %i', async (path, status, code) => {
  const response = await fetch(`${url}/${path}`)
  expect(response.status).toBe(status)
  expect(apiErrorSchema.parse(await response.json()).error.code).toBe(code)
})

test('переход зависит от выставления счёта, оплата не меняет подбор', async () => {
  const db = drizzle(await runtime.getD1Database('DB'))
  try {
    await db.update(invoices).set({ paymentStatus: 'paid' })
    expect(await requestOrder()).toMatchObject({ processingStatus: 'partial', paymentStatus: 'paid' })
    await db.delete(invoices)
    expect(await requestOrder()).toMatchObject({
      processingStatus: 'matching', processedCount: 9, paymentStatus: null, invoice: null,
    })
    expect((await fetch(`${url}/853933/invoice.pdf`)).status).toBe(404)
    expect(processingStatus(10, 10, false)).toBe('complete')
  } finally {
    await seed(db)
  }
})

test('без таблиц D1 API возвращает безопасную ошибку 503', async () => {
  const empty = createLocalD1('empty')
  const db = drizzle(await empty.getD1Database('DB'))
  const unavailable = createApi(db, pdf).listen(0, '127.0.0.1')
  try {
    await once(unavailable, 'listening')
    const address = unavailable.address()
    if (!address || typeof address === 'string') throw new Error('Не удалось запустить API')
    const response = await fetch(`http://127.0.0.1:${address.port}/api/orders/853933`)
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({
      error: { code: 'ORDER_UNAVAILABLE', message: 'Данные заявки временно недоступны' },
    })
  } finally {
    unavailable.close()
    await empty.dispose()
  }
})
