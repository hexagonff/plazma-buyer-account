import { z } from 'zod'
import { invoiceSchema, itemSchema, payerSchema, paymentSchema, processingStatus, summarizeItems } from './order'

export const healthResponseSchema = z.strictObject({
  status: z.literal('ok'),
})

export const apiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
})

export type HealthResponse = z.infer<typeof healthResponseSchema>
export type ApiError = z.infer<typeof apiErrorSchema>

export const scenarioSchema = z.enum(['received', 'matching', 'partial'])
export type ScenarioId = z.infer<typeof scenarioSchema>

export const orderResponseSchema = z.strictObject({
  number: z.string().regex(/^\d+$/),
  currency: z.literal('RUB'),
  payer: payerSchema,
  scenario: scenarioSchema,
  scenarios: z.array(z.object({
    id: scenarioSchema,
    processedCount: z.int().nonnegative(),
  })).length(3),
  processingStatus: scenarioSchema.or(z.literal('complete')),
  items: z.array(itemSchema).nonempty(),
  processedCount: z.int().nonnegative(),
  totalCount: z.int().positive(),
  totalKopecks: z.int().nonnegative().nullable(),
  invoice: invoiceSchema.nullable(),
  paymentStatus: paymentSchema.nullable(),
}).refine(order => {
  const { scenarios, scenario, invoice, paymentStatus } = order
  if ((invoice === null) !== (paymentStatus === null)) return false
  if (invoice && (scenario !== 'partial' || invoice.url !== invoicePath(order.number))) return false
  if (order.processingStatus !== processingStatus(order.processedCount, order.totalCount, Boolean(invoice))) return false
  if (new Set(order.items.map(item => item.id)).size !== order.items.length) return false
  if (new Set(scenarios.map(option => option.id)).size !== scenarios.length) return false
  if (scenarios.some(option => option.processedCount > order.totalCount)) return false
  if (scenarios.find(option => option.id === scenario)?.processedCount !== order.processedCount) return false
  try {
    const summary = summarizeItems(order.items)
    return order.processedCount === summary.processedCount && order.totalCount === summary.totalCount &&
      order.totalKopecks === summary.totalKopecks
  } catch {
    return false
  }
}, 'Несогласованные данные заявки')

export function invoicePath(number: string) {
  return `/api/orders/${number}/invoice.pdf?scenario=partial`
}

export type OrderResponse = z.infer<typeof orderResponseSchema>
