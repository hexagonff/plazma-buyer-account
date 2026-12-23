import { useState } from 'react'
import { ArrowUp, Printer } from 'lucide-react'
import mark from './assets/mark.svg'
import { order } from './data'
import { DemoSwitch } from './DemoSwitch'
import { OrderOverview } from './OrderOverview'
import { CopyButton, PayerDetails } from './PayerDetails'
import { Positions, type Filters } from './Positions'
import { initialScenario, type Scenario } from './scenarios'

export function App() {
  const [scenario, setScenario] = useState<Scenario>(initialScenario)
  const [filters, setFilters] = useState<Filters>({ status: 'all', query: '' })

  function changeScenario(next: Scenario) {
    setScenario(next)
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
          <PayerDetails payer={order.payer} />
        </div>
      </header>

      <main className="wrap">
        <div className="order-heading">
          <h1>Заявка №&nbsp;{order.number}</h1>
          <CopyButton text={order.number} label="Скопировать номер заявки" iconOnly />
          <DemoSwitch current={scenario} onChange={changeScenario} />
          <button
            type="button"
            className="button print-button"
            aria-label="Распечатать заявку"
            title="Распечатать всю заявку"
            onClick={() => window.print()}
          >
            <Printer size={18} />
            <span>Распечатать</span>
          </button>
        </div>

        <OrderOverview
          scenario={scenario}
          onShowItems={status => setFilters({ status, query: '' })}
        />
        <Positions proposal={scenario.proposal} filters={filters} onChange={setFilters} />
      </main>
      <footer className="wrap page-footer">
        <span>Учебная заявка. Данные вымышлены.</span>
        <a href="#top">Наверх <ArrowUp size={16} /></a>
      </footer>
    </>
  )
}
