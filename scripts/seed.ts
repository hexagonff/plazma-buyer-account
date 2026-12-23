import { eq } from 'drizzle-orm'
import type { DrizzleD1Database } from 'drizzle-orm/d1'
import type { SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy'
import { invoices, orderItems, orders, payers } from '../server/schema.ts'
import { readFixture } from './fixture.ts'

export async function seed(db: DrizzleD1Database | SqliteRemoteDatabase) {
  const { number, currency, payer, items, invoice, paymentStatus } = readFixture()
  const payerId = 1
  const rows = items.map(({ id, clientName, quantity, unit, supplierName, supplierSku, unitPriceKopecks, shippingEta }) => ({
    orderNumber: number, id, clientName, quantity, unit, supplierName, supplierSku, unitPriceKopecks, shippingEta,
  }))
  const bill = {
    number: invoice.number, orderNumber: number, filename: invoice.filename,
    isTraining: invoice.isTraining, note: invoice.note, paymentStatus,
  }

  // Все изменения учебной заявки выполняются в одной транзакции D1.
  await db.batch([
    db.insert(payers).values({ id: payerId, ...payer }).onConflictDoUpdate({ target: payers.id, set: payer }),
    db.insert(orders).values({ number, currency, payerId })
      .onConflictDoUpdate({ target: orders.number, set: { currency, payerId } }),
    db.delete(orderItems).where(eq(orderItems.orderNumber, number)),
    db.insert(orderItems).values(rows),
    db.insert(invoices).values(bill).onConflictDoUpdate({ target: invoices.orderNumber, set: bill }),
  ])
}
