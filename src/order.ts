export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  filename: string
  url: string
  isTraining: boolean
  note: string
}

interface RequestedItem {
  id: number
  clientName: string
  quantity: number
  unit: string
}

export type OrderItem = RequestedItem & (
  | {
      status: 'matched'
      supplierName: string
      supplierSku: string
      unitPriceKopecks: number
      lineTotalKopecks: number
      shippingEta: string | null
    }
  | {
      status: 'pending'
      supplierName: null
      supplierSku: null
      unitPriceKopecks: null
      lineTotalKopecks: null
      shippingEta: null
    }
)

export interface OrderSummary {
  processedCount: number
  totalCount: number
  totalKopecks: number | null
}

export interface Proposal extends OrderSummary {
  items: readonly OrderItem[]
}

export interface Order extends Proposal {
  number: string
  currency: 'RUB'
  paymentStatus: 'unpaid' | 'paid'
  payer: Payer
  invoice: Invoice
  processingNote: string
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
    if (!Number.isSafeInteger(lineTotalKopecks) || quantity * unitPriceKopecks !== lineTotalKopecks) {
      throw new Error(`Сумма позиции № ${item.id} не соответствует количеству и цене`)
    }

    processedCount++
    totalKopecks += lineTotalKopecks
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
