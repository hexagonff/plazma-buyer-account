import { eq } from 'drizzle-orm'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import { invoicePath, scenarioSchema, type OrderResponse, type ScenarioId } from '../shared/api'
import { invoiceSchema, itemSchema, payerSchema, summarizeItems, type OrderItem } from '../shared/order'
import { invoices, orderItems, orders, payers } from './schema'

export function processingStatus(processed: number, total: number, invoiceIssued: boolean) {
  if (processed === 0) return 'received'
  if (processed === total) return 'complete'
  return invoiceIssued ? 'partial' : 'matching'
}

function isVisible(item: OrderItem, scenario: ScenarioId) {
  return item.status === 'matched' &&
    (scenario === 'partial' || (scenario === 'matching' && item.id <= 3))
}

function pendingItem({ id, clientName, quantity, unit }: OrderItem): OrderItem {
  return {
    id, clientName, quantity, unit, status: 'pending', supplierName: null, supplierSku: null,
    unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null,
  }
}

export async function getOrder(db: DrizzleD1Database, number: string, scenario: ScenarioId): Promise<OrderResponse | null> {
  // Одним запросом получаем согласованное состояние заявки, позиций и счёта.
  const rows = await db.select({ order: orders, payer: payers, item: orderItems, bill: invoices })
    .from(orders)
    .innerJoin(payers, eq(orders.payerId, payers.id))
    .innerJoin(orderItems, eq(orderItems.orderNumber, orders.number))
    .leftJoin(invoices, eq(invoices.orderNumber, orders.number))
    .where(eq(orders.number, number))
    .orderBy(orderItems.id)
  const first = rows[0]
  if (!first) return null

  const allItems = rows.map(({ item }) => {
    const price = item.unitPriceKopecks
    return itemSchema.parse({
      ...item,
      status: price === null ? 'pending' : 'matched',
      lineTotalKopecks: price === null ? null : item.quantity * price,
    })
  })
  const items = allItems.map(item => isVisible(item, scenario) ? item : pendingItem(item))
  const summary = summarizeItems(items)
  const bill = scenario === 'partial' ? first.bill : null
  const invoice = bill && invoiceSchema.parse({ ...bill, url: invoicePath(number) })

  return {
    number,
    currency: first.order.currency,
    payer: payerSchema.parse(first.payer),
    items,
    ...summary,
    processingStatus: processingStatus(summary.processedCount, summary.totalCount, Boolean(invoice)),
    invoice,
    paymentStatus: bill?.paymentStatus ?? null,
    scenario,
    scenarios: scenarioSchema.options.map(id => ({
      id,
      processedCount: allItems.filter(item => isVisible(item, id)).length,
    })),
  }
}
