import { httpServerHandler } from 'cloudflare:node'
import { env } from 'cloudflare:workers'
import { Buffer } from 'node:buffer'
import { drizzle } from 'drizzle-orm/d1'
import invoiceData from '../materials/invoice-demo.pdf?inline'
import { createApi } from './api'

const invoicePdf = Buffer.from(invoiceData.slice(invoiceData.indexOf(',') + 1), 'base64')
const app = createApi(drizzle(env.DB), invoicePdf)

// Workers резервирует внутренний порт. При перезагрузке Vite старый ещё может быть занят.
const server = app.listen(0)
const address = server.address()
if (!address || typeof address === 'string') throw new Error('Express не получил порт Workers')
import.meta.hot?.dispose(() => { server.close() })
export default httpServerHandler({ port: address.port })
