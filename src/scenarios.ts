import type { OrderResponse } from '../shared/api'

export const statusTitles = {
  received: 'Заявка получена',
  matching: 'Подбираем товары и готовим счёт',
  partial: 'Выставили счёт на часть заявки',
  complete: 'Подбор завершён',
} satisfies Record<OrderResponse['processingStatus'], string>

export const processingSteps = [
  { id: 'received', done: statusTitles.received },
  { id: 'matching', done: 'Подбор начат', upcoming: 'Начнём подбор товаров' },
  { id: 'partial', done: statusTitles.partial, upcoming: 'Выставим счёт' },
  { id: 'complete', upcoming: statusTitles.complete },
] satisfies { id: keyof typeof statusTitles, done?: string, upcoming?: string }[]
