import source from '../materials/order.json'
import invoiceUrl from '../materials/invoice-demo.pdf?url'
import { payerSchema, summarizeItems, type OrderItem } from '../shared/order'

function readItem(item: (typeof source.items)[number]): OrderItem {
  if (
    item.status === 'matched' &&
    item.supplierName !== null &&
    item.supplierSku !== null &&
    item.unitPriceKopecks !== null &&
    item.lineTotalKopecks !== null
  ) {
    return { ...item, status: 'matched' }
  }
  if (
    item.status === 'pending' &&
    item.supplierName === null &&
    item.supplierSku === null &&
    item.unitPriceKopecks === null &&
    item.lineTotalKopecks === null &&
    item.shippingEta === null
  ) {
    return { ...item, status: 'pending' }
  }

  throw new Error(`Данные предложения не соответствуют статусу позиции № ${item.id}`)
}

function readOrder() {
  const { currency, paymentStatus } = source
  if (currency !== 'RUB' || (paymentStatus !== 'unpaid' && paymentStatus !== 'paid')) {
    throw new Error('Неизвестная валюта или статус оплаты заявки')
  }

  const items = source.items.map(readItem)
  const summary = summarizeItems(items)
  if (
    summary.totalCount !== source.totalCount ||
    summary.processedCount !== source.processedCount ||
    summary.totalKopecks !== source.totalKopecks
  ) {
    throw new Error('Итоговые данные заявки не совпадают с расчётом по позициям')
  }

  // Vite добавляет PDF в сборку и формирует путь относительно места публикации.
  const invoice = { ...source.invoice, url: invoiceUrl }
  return { ...source, ...summary, payer: payerSchema.parse(source.payer), items, currency, paymentStatus, invoice }
}

export const order = readOrder()
