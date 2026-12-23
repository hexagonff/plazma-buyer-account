import { order } from './data'
import { summarizeItems, type OrderItem } from '../shared/order'

// В ранних состояниях оставляем исходный запрос, скрывая ещё не подобранные товары.
function beforeInvoice(matchedCount: number) {
  const items = order.items.map((item, index): OrderItem => {
    if (index < matchedCount) return item
    return {
      ...item,
      status: 'pending',
      supplierName: null,
      supplierSku: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    }
  })

  return { items, ...summarizeItems(items), invoice: null, paymentStatus: null }
}

export const initialScenario = {
  id: 'partial',
  title: 'Часть предложения готова',
  proposal: order,
} as const

export const scenarios = [
  { id: 'received', title: 'Заявка получена', proposal: beforeInvoice(0) },
  { id: 'matching', title: 'Подбираем товары', proposal: beforeInvoice(3) },
  initialScenario,
] as const

export type Scenario = (typeof scenarios)[number]
