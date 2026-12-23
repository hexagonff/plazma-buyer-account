import { Check, Download, FileClock } from 'lucide-react'
import fitting from './assets/fitting.svg'
import { formatMoney, priceScope } from './format'
import type { OrderItem } from '../shared/order'
import type { OrderResponse } from '../shared/api'
import { processingSteps, statusTitles } from './scenarios'

interface OverviewProps {
  order: OrderResponse
  onShowItems: (status: OrderItem['status']) => void
}

const steps = processingSteps.map(id => ({ id, title: statusTitles[id] }))

function CurrentStep({ order, onShowItems }: OverviewProps) {
  const { items, processedCount, totalCount } = order
  const pending = items.find(item => item.status === 'pending')

  return (
    <>
      <h2>{statusTitles[order.processingStatus]}</h2>
      <div className="progress">
        <span className="segments" aria-hidden="true">
          {items.map((item, index) => (
            <span key={item.id} className={index < processedCount ? 'filled' : ''} />
          ))}
        </span>
        <span>Подобрано <strong>{processedCount} из {totalCount}</strong> позиций</span>
      </div>
      <p className="next-step">
        {order.processingStatus === 'received' && 'Проверим заявку и начнём подбор.'}
        {order.processingStatus === 'matching' && (
          <>Можно изучить <a href="#positions" onClick={() => onShowItems('matched')}>первые предложения</a>.</>
        )}
        {order.processingStatus === 'partial' && pending && (
          <>Подбираем{' '}
            <a href="#positions" onClick={() => onShowItems('pending')}>
              {pending.clientName.charAt(0).toLowerCase() + pending.clientName.slice(1)}
            </a>.
          </>
        )}
        {order.processingStatus === 'complete' && 'Все позиции подобраны.'}
        <br />
        От вас пока ничего не требуется.
      </p>
    </>
  )
}

function Processing({ order, onShowItems }: OverviewProps) {
  const currentIndex = steps.findIndex(step => step.id === order.processingStatus)
  return (
    <div className="processing">
      <img className="blueprint" src={fitting} alt="" />
      <ol className="steps" aria-label="Ход обработки заявки">
        {steps.map((step, index) => {
          const done = index < currentIndex
          const active = index === currentIndex
          return (
            <li
              key={step.id}
              className={done ? 'done' : active ? 'current' : 'upcoming'}
              aria-current={active ? 'step' : undefined}
            >
              <span className="marker" aria-hidden="true">{done && <Check size={13} />}</span>
              {active ? (
                <CurrentStep order={order} onShowItems={onShowItems} />
              ) : (
                <>
                  {done && <span className="visually-hidden">Пройдено. </span>}
                  {done && step.id === 'matching' ? 'Подбор начат' : step.title}
                  {index === currentIndex + 1 && <span className="next-label">Далее</span>}
                </>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const estimateNotes = {
  received: 'Сумма появится, когда подберём первый товар.',
  matching: 'Сумма может измениться после подбора остальных позиций.',
  partial: 'Сумма может измениться после подбора последней позиции.',
  complete: 'В сумму входят все позиции заявки.',
}

function Estimate({ order }: { order: OrderResponse }) {
  const { totalKopecks, processedCount, invoice, paymentStatus } = order
  return (
    <div className="estimate">
      <h2>Предварительная сумма</h2>
      {totalKopecks === null ? (
        <p className="unpriced">Ещё не рассчитана</p>
      ) : (
        <p className="estimate-price">
          <strong>{formatMoney(totalKopecks)}</strong> {priceScope(processedCount)}
        </p>
      )}
      <p className="estimate-note">{estimateNotes[order.processingStatus]}</p>

      {invoice ? (
        <div className="invoice">
          <div className="invoice-heading">
            <h3>Счёт № {invoice.number}</h3>
            <span className="payment-status">{paymentStatus === 'paid' ? 'Оплачен' : 'Не оплачен'}</span>
          </div>
          <a className="invoice-download" href={invoice.url} download={invoice.filename} aria-describedby="invoice-note">
            <Download size={18} />
            Скачать счёт PDF
          </a>
          <p id="invoice-note">{invoice.note}</p>
        </div>
      ) : (
        <div className="invoice invoice-waiting">
          <FileClock size={23} />
          <div>
            <h3>{order.processingStatus === 'received' ? 'Счёт ещё не выставлен' : 'Готовим счёт'}</h3>
            <p>Когда счёт будет готов, его можно будет скачать здесь.</p>
          </div>
        </div>
      )}
    </div>
  )
}

export function OrderOverview({ order, onShowItems }: OverviewProps) {
  return (
    <section className="overview" aria-label="Сводка по заявке">
      <Processing order={order} onShowItems={onShowItems} />
      <Estimate order={order} />
      <span className="visually-hidden" role="status">
        {statusTitles[order.processingStatus]}. Подобрано {order.processedCount} из {order.totalCount} позиций.
      </span>
    </section>
  )
}
