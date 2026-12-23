import { readFile } from 'node:fs/promises'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { preview, type PreviewServer } from 'vite'
import { apiErrorSchema, healthResponseSchema } from '../shared/api'

const received = { title: 'Заявка получена', count: 0, total: null }
const matching = { title: 'Подбираем товары', count: 3, total: '50 184 ₽' }
const partial = { title: 'Часть предложения готова', count: 9, total: '131 786 ₽' }

// Каждый процесс Playwright запускает собранный Worker и сайт на свободном порту.
let server: PreviewServer
test.beforeAll(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
})

test.afterAll(async () => {
  await server?.close()
})

test.beforeEach(async ({ page }) => {
  const url = server.resolvedUrls?.local[0]
  if (!url) throw new Error('Не удалось получить адрес локальной сборки')
  await page.goto(url)
  await expect(page.getByRole('heading', { name: 'Заявка № 853933' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})

test.afterEach(async ({ page }) => {
  const errors = (await page.consoleMessages()).filter(message => message.type() === 'error')
  expect(errors.map(message => message.text())).toEqual([])
  expect(await page.pageErrors()).toEqual([])
})

async function selectScenario(page: Page, title: string) {
  await page.getByRole('button', { name: 'Демо' }).click()
  const options = page.getByRole('group', { name: 'Состояние заявки' })
  await options.getByRole('button', { name: title }).click()
  await expect(options).toBeHidden()
}

test('кабинет и API работают на одном адресе, неизвестный маршрут API возвращает JSON', async ({ page }) => {
  const { origin } = new URL(page.url())
  const health = await page.request.get(`${origin}/api/health`)
  expect(health.status()).toBe(200)
  expect(health.headers()['content-type']).toContain('application/json')
  expect(healthResponseSchema.parse(await health.json()).status).toBe('ok')

  const missing = await page.request.get(`${origin}/api/unknown`, { headers: { Accept: 'text/html' } })
  expect(missing.status()).toBe(404)
  expect(missing.headers()['content-type']).toContain('application/json')
  expect(apiErrorSchema.parse(await missing.json()).error.code).toBe('NOT_FOUND')
})

test('заявка меняется без перезагрузки и не показывает данные из другого состояния', async ({ page }) => {
  const initialLoad = await page.evaluate(() => performance.timeOrigin)
  const rows = page.locator('tbody').getByRole('row')
  const pending = rows.filter({ hasText: 'Ожидает подбора' })
  const download = page.getByRole('link', { name: 'Скачать счёт PDF' })

  for (const [index, state] of [partial, received, matching, partial].entries()) {
    if (index) await selectScenario(page, state.title)
    await expect(page.locator('[aria-current="step"] h2')).toHaveText(state.title)
    await expect(page.getByText(`Подобрано ${state.count} из 10 позиций`, { exact: true })).toBeVisible()
    await expect(rows).toHaveCount(10)
    await expect(pending).toHaveCount(10 - state.count)
    await expect(rows.filter({ hasText: 'после оплаты' })).toHaveCount(state.count)
    await expect(pending.filter({ hasText: /₽|DEMO-|после оплаты/ })).toHaveCount(0)
    await expect(rows.last()).toContainText('Тройник DN160/110 45°')
    await expect(rows.last()).toContainText('4 шт.')
    await expect(download).toHaveCount(state === partial ? 1 : 0)
    await expect(page.getByText('Не оплачен', { exact: true })).toHaveCount(state === partial ? 1 : 0)
    if (state.total) {
      await expect(page.locator('.estimate-price strong')).toHaveText(state.total)
      await expect(page.locator('.table-total strong')).toHaveText(state.total)
    } else {
      await expect(page.getByText('Ещё не рассчитана')).toBeVisible()
      await expect(page.locator('main')).not.toContainText('₽')
    }
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(initialLoad)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const clipped = await rows.evaluateAll(elements =>
      elements.flatMap(row => Array.from(row.querySelectorAll('td, th, .product div')))
        .filter(cell => cell.scrollWidth > cell.clientWidth + 1 || cell.scrollHeight > cell.clientHeight + 1)
        .map(cell => cell.textContent),
    )
    expect(clipped).toEqual([])
  }
})

test('счёт скачивается с клавиатуры и побайтно совпадает с исходным PDF', async ({ page }) => {
  await expect(page.getByText('Счёт № DEMO-853933')).toBeVisible()
  await expect(page.getByText('Учебный счёт. Не для реальных платежей.')).toBeVisible()
  const waiting = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Скачать счёт PDF' }).press('Enter')
  const download = await waiting
  expect(download.suggestedFilename()).toBe('invoice-demo.pdf')
  const original = await readFile('materials/invoice-demo.pdf')
  const actual = await readFile(await download.path())
  expect(actual.equals(original)).toBe(true)
})

test('клавиатура открывает реквизиты и демо, фокус возвращается к кнопкам', async ({ page }) => {
  const payer = page.getByRole('button', { name: /Плательщик ООО Учебный покупатель/ })
  const demo = page.getByRole('button', { name: 'Демо' })
  await page.keyboard.press('Tab')
  await expect(payer).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('button', { name: 'Закрыть' })).toBeFocused()
  await expect(dialog).toContainText('buyer@example.com')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Скопировать реквизиты' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(payer).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Скопировать номер заявки' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(demo).toBeFocused()
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: received.title })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(demo).toBeFocused()
  await expect(demo).toHaveAttribute('aria-expanded', 'false')
})

test('поиск и фильтры сбрасываются без потери фокуса и не переходят в другой сценарий', async ({ page }) => {
  const search = page.getByRole('searchbox')
  const rows = page.locator('tbody').getByRole('row')
  await page.getByRole('link', { name: /тройник DN160/ }).press('Enter')
  await expect(page.getByRole('region', { name: 'Позиции заявки' })).toBeFocused()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('Ожидает подбора')
  await search.fill('DEMO-009')
  await expect(rows).toHaveCount(0)
  await page.getByRole('button', { name: 'Сбросить фильтры' }).press('Enter')
  await expect(search).toBeFocused()
  await expect(rows).toHaveCount(10)
  await search.fill('sinikon')
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('DEMO-001')
  await selectScenario(page, matching.title)
  await expect(search).toHaveValue('')
  await page.getByRole('link', { name: 'первые предложения' }).click()
  await expect(rows).toHaveCount(3)
})

test('axe проверяет доступность трёх состояний, меню и реквизитов', async ({ page }) => {
  async function audit() {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(rule => [rule.id, rule.nodes.map(node => node.target)])).toEqual([])
  }
  await audit()
  await page.getByRole('button', { name: /Плательщик/ }).click()
  await audit()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Демо' }).click()
  await audit()
  await page.keyboard.press('Escape')
  for (const state of [received, matching]) {
    await selectScenario(page, state.title)
    await audit()
  }
})
