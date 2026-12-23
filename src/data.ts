import { useEffect, useState } from 'react'
import { orderResponseSchema, type OrderResponse, type ScenarioId } from '../shared/api'

export const orderNumber = '853933'

async function fetchOrder(id: ScenarioId, signal: AbortSignal) {
  const response = await fetch(`/api/orders/${orderNumber}?scenario=${id}`, { signal })
  if (!response.ok) throw new Error('Не удалось получить заявку')
  const order = orderResponseSchema.parse(await response.json())
  if (order.number !== orderNumber || order.scenario !== id) {
    throw new Error('Ответ не соответствует запрошенной заявке')
  }
  return order
}

interface OrderState {
  id: ScenarioId
  phase: 'loading' | 'ready' | 'error'
  data: OrderResponse | null
}

export function useOrder() {
  const [state, setState] = useState<OrderState>({ id: 'partial', phase: 'loading', data: null })

  useEffect(() => {
    if (state.phase !== 'loading') return
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)])

    function finish(next: OrderState) {
      // Даже ответ, пришедший одновременно с новым выбором, не должен менять экран.
      if (!controller.signal.aborted) setState(current => current === state ? next : current)
    }

    fetchOrder(state.id, signal)
      .then(data => finish({ id: state.id, phase: 'ready', data }))
      .catch(() => finish({ ...state, phase: 'error' }))

    return () => controller.abort()
  }, [state])

  function load(id: ScenarioId) {
    setState(current => ({ id, phase: 'loading', data: current.data }))
  }

  return { ...state, load }
}
