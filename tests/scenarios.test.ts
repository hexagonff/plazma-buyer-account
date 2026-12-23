import { expect, test } from 'vitest'
import { readFixture } from '../scripts/fixture'
import { invoicePath, orderResponseSchema } from '../shared/api'

const fixture = readFixture()
const response = {
  ...fixture,
  processingStatus: 'partial',
  invoice: { ...fixture.invoice, url: invoicePath(fixture.number) },
  scenario: 'partial',
  scenarios: [
    { id: 'received', processedCount: 0 },
    { id: 'matching', processedCount: 3 },
    { id: 'partial', processedCount: 9 },
  ],
}

test('клиент принимает согласованные данные по девяти предложениям', () => {
  expect(orderResponseSchema.parse(response)).toEqual(response)
})

test.each([
  { totalKopecks: 0 },
  { processingStatus: 'complete' },
  { invoice: null },
  { paymentStatus: null },
  { invoice: { ...response.invoice, url: 'https://example.com/other.pdf' } },
  { scenarios: response.scenarios.slice(0, 2) },
  { items: response.items.map(item => item.id === 1 ? { ...item, lineTotalKopecks: 0 } : item) },
])('клиент отклоняет противоречивый ответ API, пример %#', changes => {
  expect(orderResponseSchema.safeParse({ ...response, ...changes }).success).toBe(false)
})
