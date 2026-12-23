import { z } from 'zod'

export const payerSchema = z.object({
  name: z.string().min(1),
  inn: z.string().regex(/^\d{10}$/),
  kpp: z.string().regex(/^\d{9}$/),
  address: z.string().min(1),
  email: z.email(),
  isFictional: z.literal(true),
  note: z.string().min(1),
})

export const invoiceSchema = z.object({
  number: z.string().min(1),
  filename: z.literal('invoice-demo.pdf'),
  url: z.string().min(1),
  isTraining: z.literal(true),
  note: z.string().min(1),
})

export const paymentSchema = z.enum(['unpaid', 'paid'])
const requestSchema = z.object({
  id: z.int().positive(),
  clientName: z.string().min(1),
  quantity: z.int().positive(),
  unit: z.string().min(1),
})

export const itemSchema = z.discriminatedUnion('status', [
  requestSchema.extend({
    status: z.literal('matched'),
    supplierName: z.string().min(1),
    supplierSku: z.string().min(1),
    unitPriceKopecks: z.int().nonnegative(),
    lineTotalKopecks: z.int().nonnegative(),
    shippingEta: z.string().min(1).nullable(),
  }),
  requestSchema.extend({
    status: z.literal('pending'),
    supplierName: z.null(),
    supplierSku: z.null(),
    unitPriceKopecks: z.null(),
    lineTotalKopecks: z.null(),
    shippingEta: z.null(),
  }),
])

export type Payer = z.infer<typeof payerSchema>
export type OrderItem = z.infer<typeof itemSchema>

export interface OrderSummary {
  processedCount: number
  totalCount: number
  totalKopecks: number | null
}

export interface Proposal extends OrderSummary {
  items: readonly OrderItem[]
}

export function processingStatus(processed: number, total: number, invoiceIssued: boolean) {
  if (processed === 0) return 'received'
  if (processed === total) return 'complete'
  return invoiceIssued ? 'partial' : 'matching'
}

export function summarizeItems(items: readonly OrderItem[]): OrderSummary {
  let processedCount = 0
  let totalKopecks = 0

  for (const item of items) {
    if (!Number.isSafeInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Позиция № ${item.id} содержит некорректное количество`)
    }
    if (item.status === 'pending') continue

    const { quantity, unitPriceKopecks, lineTotalKopecks } = item
    if (!Number.isSafeInteger(unitPriceKopecks) || unitPriceKopecks < 0) {
      throw new Error(`Позиция № ${item.id} содержит некорректную цену`)
    }
    const calculated = quantity * unitPriceKopecks
    if (!Number.isSafeInteger(calculated) || calculated !== lineTotalKopecks) {
      throw new Error(`Сумма позиции № ${item.id} не соответствует количеству и цене`)
    }

    processedCount++
    totalKopecks += calculated
  }

  if (!Number.isSafeInteger(totalKopecks)) {
    throw new Error('Итог превышает диапазон точных целочисленных расчётов')
  }

  return {
    processedCount,
    totalCount: items.length,
    totalKopecks: processedCount === 0 ? null : totalKopecks,
  }
}
