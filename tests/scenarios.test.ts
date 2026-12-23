import { expect, test } from 'vitest'
import { order } from '../src/data'
import { initialScenario, scenarios } from '../src/scenarios'

const [received, matching] = scenarios

test('по умолчанию видна исходная заявка со счётом за девять позиций', () => {
  expect(initialScenario.proposal).toBe(order)
  expect(order.invoice.number).toBe('DEMO-853933')
  expect(order.invoice.filename).toBe('invoice-demo.pdf')
  expect(order.paymentStatus).toBe('unpaid')
  expect(scenarios.filter(scenario => scenario.proposal.invoice)).toEqual([initialScenario])
})

test('в полученной заявке нет цен, суммы и статуса оплаты', () => {
  expect(received.proposal).toMatchObject({
    processedCount: 0,
    totalCount: 10,
    totalKopecks: null,
    invoice: null,
    paymentStatus: null,
  })
})

test('при подборе учитываются только первые три предложения на 50 184 ₽', () => {
  expect(matching.proposal).toMatchObject({
    processedCount: 3,
    totalCount: 10,
    totalKopecks: 5_018_400,
    invoice: null,
    paymentStatus: null,
  })
  expect(matching.proposal.items.slice(0, 3)).toEqual(order.items.slice(0, 3))
})

test.each([received, matching])('$title — сохранены все запросы, скрыты данные будущих предложений', ({ proposal }) => {
  const { items, processedCount } = proposal
  expect(items).toHaveLength(order.items.length)
  for (const [index, item] of items.entries()) {
    if (index < processedCount) continue
    expect(item).toEqual({
      ...order.items[index],
      status: 'pending',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    })
  }
})
