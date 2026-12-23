import { expect, test } from 'vitest'
import { summarizeItems, type OrderItem } from '../shared/order'

const matched = {
  id: 1,
  clientName: 'Труба',
  quantity: 2,
  unit: 'шт.',
  status: 'matched',
  supplierName: 'Труба DN110',
  supplierSku: 'A-1',
  unitPriceKopecks: 125,
  lineTotalKopecks: 250,
  shippingEta: null,
} satisfies OrderItem

const pending = {
  ...matched,
  id: 2,
  status: 'pending',
  supplierName: null,
  supplierSku: null,
  unitPriceKopecks: null,
  lineTotalKopecks: null,
} satisfies OrderItem

test('все позиции входят в количество, только подобранные — в сумму', () => {
  const second = { ...matched, id: 3, quantity: 1, lineTotalKopecks: 125 }
  expect(summarizeItems([matched, pending, second])).toStrictEqual({
    processedCount: 2,
    totalCount: 3,
    totalKopecks: 375,
  })
})

test('без оценённых позиций сумма неизвестна', () => {
  expect(summarizeItems([])).toStrictEqual({ processedCount: 0, totalCount: 0, totalKopecks: null })
  expect(summarizeItems([pending])).toStrictEqual({ processedCount: 0, totalCount: 1, totalKopecks: null })
})

test('явная нулевая цена даёт нулевой итог', () => {
  const free = { ...matched, unitPriceKopecks: 0, lineTotalKopecks: 0 }
  expect(summarizeItems([free])).toStrictEqual({ processedCount: 1, totalCount: 1, totalKopecks: 0 })
})

test.each([
  [2, 125, 249],
  [2, -1, -2],
  [2, 1.5, 3],
  [1, 1.5, 1.5],
  [2, 2 ** 52, 2 ** 53],
  [1, 2 ** 53, 2 ** 53],
])('отклоняет некорректную строку %i × %s = %s коп.', (quantity, unitPriceKopecks, lineTotalKopecks) => {
  const item = { ...matched, quantity, unitPriceKopecks, lineTotalKopecks }
  expect(() => summarizeItems([item])).toThrow(Error)
})

test('отклоняет небезопасный итог даже при корректных суммах строк', () => {
  const item = { ...matched, quantity: 1, unitPriceKopecks: 2 ** 52, lineTotalKopecks: 2 ** 52 }
  expect(() => summarizeItems([item, { ...item, id: 2 }])).toThrow(Error)
})
