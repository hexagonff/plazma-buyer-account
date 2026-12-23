import type { DrizzleD1Database } from 'drizzle-orm/d1'
import express, { type ErrorRequestHandler, type RequestHandler, type Response } from 'express'
import { z } from 'zod'
import { scenarioSchema, type ApiError, type HealthResponse } from '../shared/api'
import { getOrder } from './orders'

const querySchema = z.strictObject({ scenario: scenarioSchema.default('partial') })
const numberSchema = z.string().regex(/^\d{1,20}$/)

function sendError(response: Response, status: number, code: string, message: string) {
  response.status(status).json({ error: { code, message } } satisfies ApiError)
}

export function createApi(db: DrizzleD1Database, invoicePdf: Buffer) {
  const app = express()
  app.disable('x-powered-by')
  app.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store')
    next()
  })

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' } satisfies HealthResponse)
  })

  function orderRoute(download: boolean): RequestHandler {
    return async (request, response) => {
      const number = numberSchema.safeParse(request.params.number)
      const query = querySchema.safeParse(request.query)
      if (!number.success || !query.success) {
        return sendError(response, 400, 'INVALID_REQUEST', 'Проверьте номер заявки и выбранное состояние')
      }

      try {
        const order = await getOrder(db, number.data, query.data.scenario)
        if (!order) return sendError(response, 404, 'ORDER_NOT_FOUND', 'Заявка не найдена')
        if (!download) {
          response.json(order)
          return
        }

        if (order.number !== '853933' || order.invoice?.number !== 'DEMO-853933') {
          return sendError(response, 404, 'INVOICE_NOT_FOUND', 'Счёт недоступен')
        }
        response.attachment(order.invoice.filename).type('application/pdf').send(invoicePdf)
      } catch {
        sendError(response, 503, 'ORDER_UNAVAILABLE', 'Данные заявки временно недоступны')
      }
    }
  }

  app.get('/api/orders/:number', orderRoute(false))
  app.get('/api/orders/:number/invoice.pdf', orderRoute(true))
  app.use((_request, response) => sendError(response, 404, 'NOT_FOUND', 'Ресурс не найден'))
  // Express отклоняет некорректное кодирование URL ещё до проверки параметров.
  const handleError: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error instanceof URIError) return sendError(response, 400, 'INVALID_REQUEST', 'Неверный адрес запроса')
    sendError(response, 500, 'INTERNAL_ERROR', 'Не удалось обработать запрос')
  }
  app.use(handleError)
  return app
}
