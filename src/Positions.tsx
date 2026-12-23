import { ArrowRight, Clock3, Search, SearchX, Truck, X } from 'lucide-react'
import { useRef } from 'react'
import { formatMoney, priceScope } from './format'
import type { OrderItem, Proposal } from '../shared/order'
import products from './assets/products.svg?no-inline'

export interface Filters {
  status: 'all' | OrderItem['status']
  query: string
}

interface PositionsProps {
  proposal: Proposal
  filters: Filters
  onChange: (filters: Filters) => void
}

const illustrations: Record<string, string> = {
  'DEMO-001': 'pipe',
  'DEMO-002': 'pipe-short',
  'DEMO-003': 'elbow-45',
  'DEMO-004': 'elbow-87',
  'DEMO-005': 'tee',
  'DEMO-006': 'coupling',
  'DEMO-007': 'cap',
  'DEMO-008': 'pipe-wide',
  'DEMO-009': 'valve',
}

function ShippingTime({ eta }: { eta: string | null }) {
  if (!eta) return <span className="unknown-eta">Уточняется</span>
  const suffix = ' после оплаты'
  if (!eta.endsWith(suffix)) return eta
  return (
    <>
      {eta.slice(0, -suffix.length).replace('-', '–')}{' '}
      <span className="payment-term">после оплаты</span>
    </>
  )
}

function Amount({ kopecks }: { kopecks: number | null }) {
  if (kopecks !== null) return formatMoney(kopecks)
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="visually-hidden">Ещё не определена</span>
    </>
  )
}

function PositionRow({ item, visible }: { item: OrderItem, visible: boolean }) {
  const image = item.supplierSku && illustrations[item.supplierSku]
  return (
    <tr className={visible ? undefined : 'filtered-out'}>
      <th scope="row" className="line-id"><span className="compact-label">№ </span>{item.id}</th>
      <td className="request">
        <span className="compact-label">Вы запросили</span>
        {item.clientName}
      </td>
      <td className="offer">
        <ArrowRight className="match-arrow" size={17} aria-hidden="true" />
        <span className="compact-label">{item.status === 'matched' ? 'Мы подобрали' : 'Статус'}</span>
        {item.status === 'matched' ? (
          <div className="product">
            {image && (
              <svg className="product-illustration" aria-hidden="true" viewBox="0 0 64 64">
                <use href={`${products}#${image}`} />
              </svg>
            )}
            <div>
              {item.supplierName}
              <span className="sku">{item.supplierSku}</span>
            </div>
          </div>
        ) : (
          <span className="pending"><Clock3 size={15} />Ожидает подбора</span>
        )}
      </td>
      <td className="quantity">
        <span className="compact-label">Кол-во</span>
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td className="unit-price">
        <span className="compact-label">Цена за шт.</span>
        <Amount kopecks={item.unitPriceKopecks} />
      </td>
      <td className="line-price">
        <span className="compact-label">Сумма</span>
        <Amount kopecks={item.lineTotalKopecks} />
      </td>
      <td className="shipping">
        <Truck className="delivery-icon" size={17} aria-hidden="true" />
        <span className="compact-label">Срок отгрузки </span>
        <ShippingTime eta={item.shippingEta} />
      </td>
    </tr>
  )
}

export function Positions({ proposal, filters, onChange }: PositionsProps) {
  const search = useRef<HTMLInputElement>(null)
  const { items, processedCount, totalCount, totalKopecks } = proposal
  const statuses = [
    { status: 'all', label: 'Все', count: totalCount },
    { status: 'matched', label: 'Подобраны', count: processedCount },
    { status: 'pending', label: processedCount ? 'В подборе' : 'Ожидают', count: totalCount - processedCount },
  ] as const
  const query = filters.query.trim().toLowerCase()
  const matches = new Set(items.filter(item =>
    (filters.status === 'all' || filters.status === item.status) &&
    [item.clientName, item.supplierName, item.supplierSku].some(name => name?.toLowerCase().includes(query)),
  ))

  return (
    <section id="positions" className="positions" aria-labelledby="positions-heading" tabIndex={-1}>
      <div className="toolbar">
        <h2 id="positions-heading">Позиции заявки</h2>
        <div className="filters" role="group" aria-label="Фильтр по статусу подбора">
          {statuses.map(({ status, label, count }) => (
            <button
              type="button"
              key={status}
              aria-pressed={status === filters.status}
              disabled={count === 0}
              onClick={() => onChange({ ...filters, status })}
            >
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={search}
            type="search"
            aria-label="Поиск по названию или артикулу"
            placeholder="Название или артикул"
            value={filters.query}
            onChange={event => onChange({ ...filters, query: event.target.value })}
          />
          {filters.query && (
            <button
              type="button"
              className="icon-button"
              aria-label="Очистить поиск"
              onClick={() => {
                onChange({ ...filters, query: '' })
                search.current?.focus()
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <span className="visually-hidden" role="status">Найдено позиций — {matches.size}</span>
      </div>
      {/* Печатаем все позиции заявки, даже если на экране включён фильтр. */}
      <table className={matches.size ? undefined : 'filtered-out'} aria-labelledby="positions-heading">
        <thead>
          <tr>
            <th scope="col" className="line-id">№</th>
            <th scope="col" className="request">Вы запросили</th>
            <th scope="col" className="offer">{processedCount ? 'Мы подобрали' : 'Статус подбора'}</th>
            <th scope="col" className="quantity">Кол-во</th>
            <th scope="col" className="unit-price">Цена за шт.</th>
            <th scope="col" className="line-price">Сумма</th>
            <th scope="col" className="shipping">Срок отгрузки</th>
          </tr>
        </thead>
        <tbody>
          {items.map(item => <PositionRow key={item.id} item={item} visible={matches.has(item)} />)}
        </tbody>
      </table>
      {!matches.size && (
        <div className="empty">
          <SearchX size={30} aria-hidden="true" />
          <p>Подходящих позиций нет</p>
          <button
            type="button"
            className="button"
            onClick={() => {
              onChange({ query: '', status: 'all' })
              search.current?.focus()
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
      {totalKopecks !== null && (
        <div className={`table-total${matches.size === totalCount ? '' : ' filtered-out'}`}>
          Предварительный итог {priceScope(processedCount)}
          <strong>{formatMoney(totalKopecks)}</strong>
        </div>
      )}
    </section>
  )
}
