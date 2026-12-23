import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const payers = sqliteTable('payers', {
  id: integer().primaryKey(),
  name: text().notNull(),
  inn: text().notNull(),
  kpp: text().notNull(),
  address: text().notNull(),
  email: text().notNull(),
  isFictional: integer('is_fictional', { mode: 'boolean' }).notNull(),
  note: text().notNull(),
})

export const orders = sqliteTable('orders', {
  number: text().primaryKey(),
  payerId: integer('payer_id').notNull().references(() => payers.id),
  currency: text({ enum: ['RUB'] }).notNull(),
})

export const orderItems = sqliteTable('order_items', {
  orderNumber: text('order_number').notNull().references(() => orders.number),
  id: integer().notNull(),
  clientName: text('client_name').notNull(),
  quantity: integer().notNull(),
  unit: text().notNull(),
  supplierName: text('supplier_name'),
  supplierSku: text('supplier_sku'),
  unitPriceKopecks: integer('unit_price_kopecks'),
  shippingEta: text('shipping_eta'),
}, table => [primaryKey({ columns: [table.orderNumber, table.id] })])

export const invoices = sqliteTable('invoices', {
  number: text().primaryKey(),
  orderNumber: text('order_number').notNull().unique().references(() => orders.number),
  filename: text().notNull(),
  isTraining: integer('is_training', { mode: 'boolean' }).notNull(),
  note: text().notNull(),
  paymentStatus: text('payment_status', { enum: ['unpaid', 'paid'] }).notNull(),
})
