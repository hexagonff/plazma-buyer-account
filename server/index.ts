import { httpServerHandler } from 'cloudflare:node'
import express from 'express'
import type { ApiError, HealthResponse } from '../shared/api'

const app = express()
app.disable('x-powered-by')

app.get('/api/health', (_request, response) => {
  response.set('Cache-Control', 'no-store').json({ status: 'ok' } satisfies HealthResponse)
})

app.use((_request, response) => {
  response.status(404).json({
    error: { code: 'NOT_FOUND', message: 'Ресурс не найден' },
  } satisfies ApiError)
})

// Этот порт связывает Express с адаптером Workers внутри одного процесса.
const port = 3000
app.listen(port)
export default httpServerHandler({ port })
