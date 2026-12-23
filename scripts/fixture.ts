import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { parse } from 'csv-parse/sync'
import { z } from 'zod'
import { invoiceSchema, itemSchema, payerSchema, paymentSchema, summarizeItems } from '../shared/order.ts'

const sourceSchema = z.object({
  number: z.literal('853933'),
  payer: payerSchema,
  currency: z.literal('RUB'),
  invoice: invoiceSchema.extend({ number: z.literal('DEMO-853933') }),
  paymentStatus: paymentSchema,
  processedCount: z.int(),
  totalCount: z.int(),
  totalKopecks: z.int(),
  items: z.array(itemSchema).length(10),
})

export function parseFixture(input: unknown, csv: string) {
  const parsed = sourceSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!
    const [field, index] = issue.path
    const where = field === 'items' && typeof index === 'number' ? `позиция № ${index + 1}` : issue.path.join('.')
    throw new Error(`Некорректные данные order.json — ${where}`)
  }
  const order = parsed.data
  const summary = summarizeItems(order.items)
  const rows: Record<string, string>[] = parse(csv, { columns: true, bom: true, skip_empty_lines: true })
  if (rows.length !== order.items.length) throw new Error('В CSV и JSON разное количество позиций')
  for (const [index, item] of order.items.entries()) {
    const row = rows[index]!
    if (item.id !== index + 1 || Object.keys(row).length !== Object.keys(item).length) {
      throw new Error(`Неверная структура позиции № ${index + 1}`)
    }
    for (const [key, value] of Object.entries(item)) {
      if (row[key] !== String(value ?? '')) {
        throw new Error(`Позиция № ${item.id} отличается от CSV в поле ${key}`)
      }
    }
  }
  if (order.processedCount !== summary.processedCount || order.totalCount !== summary.totalCount ||
      order.totalKopecks !== summary.totalKopecks) {
    throw new Error('Итоговые данные заявки не совпадают с расчётом по позициям')
  }
  return order
}

export function readFixture() {
  return parseFixture(
    JSON.parse(readFileSync(new URL('../materials/order.json', import.meta.url), 'utf8')),
    readFileSync(new URL('../materials/positions.csv', import.meta.url), 'utf8'),
  )
}
