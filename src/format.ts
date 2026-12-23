const rubles = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatMoney(kopecks: number) {
  return rubles.format(kopecks / 100)
}

const plurals = new Intl.PluralRules('ru')

export function priceScope(count: number) {
  switch (plurals.select(count)) {
    case 'one': return `за ${count} позицию`
    case 'few': return `за ${count} позиции`
    default: return `за ${count} позиций`
  }
}
