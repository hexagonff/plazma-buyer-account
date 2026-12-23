import type { OrderResponse } from '../shared/api'

export const statusTitles = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  partial: 'Часть предложения готова',
  complete: 'Подбор завершён',
} satisfies Record<OrderResponse['processingStatus'], string>

export const processingSteps = ['received', 'matching', 'partial', 'complete'] as const
