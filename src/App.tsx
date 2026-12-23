import { useState } from 'react'
import { ArrowUp, CircleAlert, LoaderCircle, Printer, RefreshCw } from 'lucide-react'
import type { ScenarioId } from '../shared/api'
import mark from './assets/mark.svg'
import { orderNumber, useOrder } from './data'
import { DemoSwitch } from './DemoSwitch'
import { OrderOverview } from './OrderOverview'
import { CopyButton, PayerDetails } from './PayerDetails'
import { Positions, type Filters } from './Positions'

export function App() {
  const { id, phase, data, load } = useOrder()
  const order = phase === 'ready' ? data : null
  const [filters, setFilters] = useState<Filters>({ status: 'all', query: '' })

  function changeScenario(next: ScenarioId) {
    load(next)
    setFilters({ status: 'all', query: '' })
  }

  return (
    <>
      <header className="topbar" id="top" tabIndex={-1}>
        <div className="wrap topbar-inner">
          <div className="brand">
            <img src={mark} alt="" width="34" height="32" />
            Плазма
          </div>
          <span className="area-title">Кабинет покупателя</span>
          {order && <PayerDetails payer={order.payer} />}
        </div>
      </header>

      <main className="wrap">
        <div className="order-heading">
          <h1>Заявка №&nbsp;{orderNumber}</h1>
          <CopyButton text={orderNumber} label="Скопировать номер заявки" iconOnly />
          {data && (
            <DemoSwitch
              current={id}
              scenarios={data.scenarios}
              totalCount={data.totalCount}
              onChange={changeScenario}
            />
          )}
          <button
            type="button"
            className="button print-button"
            aria-label="Распечатать заявку"
            title="Распечатать всю заявку"
            disabled={!order}
            onClick={() => window.print()}
          >
            <Printer size={18} />
            <span>Распечатать</span>
          </button>
        </div>

        {phase === 'loading' && (
          <div className="order-message" role="status">
            <LoaderCircle aria-hidden="true" size={28} />
            Загружаем заявку…
          </div>
        )}
        {phase === 'error' && (
          <div className="order-message">
            <CircleAlert aria-hidden="true" size={30} />
            <div role="alert"><h2>Не удалось загрузить заявку</h2></div>
            <p>Проверьте подключение к интернету или попробуйте ещё раз через минуту.</p>
            <button type="button" className="button" onClick={() => load(id)}>
              <RefreshCw size={16} aria-hidden="true" /> Повторить
            </button>
          </div>
        )}
        {order && (
          <>
            <OrderOverview order={order} onShowItems={status => setFilters({ status, query: '' })} />
            <Positions proposal={order} filters={filters} onChange={setFilters} />
          </>
        )}
      </main>
      <footer className="wrap page-footer">
        <span>Учебная заявка. Данные вымышлены.</span>
        <a href="#top">Наверх <ArrowUp size={16} /></a>
      </footer>
    </>
  )
}
