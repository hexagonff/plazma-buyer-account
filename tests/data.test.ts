import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'
import { expect, test } from 'vitest'
import { parseFixture, readFixture } from '../scripts/fixture'
import { summarizeItems } from '../shared/order'

const order = readFixture()
const csv = readFileSync(new URL('../materials/positions.csv', import.meta.url), 'utf8')

test('заявка № 853933 содержит девять предложений на 131 786 ₽', () => {
  expect(order.number).toBe('853933')
  expect(new Set(order.items.map(item => item.id)).size).toBe(10)
  expect(summarizeItems(order.items)).toEqual({
    processedCount: 9,
    totalCount: 10,
    totalKopecks: 13_178_600,
  })
})

test('четыре тройника из позиции № 10 ожидают подбора', () => {
  expect(order.items.find(item => item.id === 10)).toEqual({
    id: 10,
    clientName: 'Тройник DN160/110 45°',
    quantity: 4,
    unit: 'шт.',
    status: 'pending',
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  })
})

test('все поля каждой позиции совпадают с positions.csv', () => {
  const rows = parse(csv, { columns: true, bom: true, skip_empty_lines: true })
  const expected = order.items.map(item =>
    Object.fromEntries(Object.entries(item).map(([key, value]) => [key, String(value ?? '')])),
  )

  expect(rows).toEqual(expected)
})

test('импорт указывает позицию с ошибкой суммы или несовпадением полей CSV', () => {
  const incorrect = structuredClone(order)
  incorrect.items[1]!.lineTotalKopecks = 0
  expect(() => parseFixture(incorrect, csv)).toThrow(/позиции № 2/)
  expect(() => parseFixture(order, csv.replace('DEMO-003', 'TEST-003'))).toThrow(/№ 3.*supplierSku/)
})

test('импорт сохраняет ведущие нули ИНН и КПП и отклоняет неверный итог', () => {
  expect(order.payer).toMatchObject({ inn: '0000000000', kpp: '000000000' })
  expect(() => parseFixture({ ...order, totalKopecks: 0 }, csv)).toThrow(/Итоговые данные/)
})
