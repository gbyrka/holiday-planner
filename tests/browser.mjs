// Run with Playwright installed, or set PLAYWRIGHT_MODULE to its index.mjs.
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = fileURLToPath(new URL('../', import.meta.url))
const base = 'http://127.0.0.1:8953/'
const count = JSON.parse(await readFile(path.join(root, 'data/places.json'))).length

async function run(browser, width, height, mobile) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'pl-PL',
    reducedMotion: 'reduce',
  })
  const errors = [],
    files = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7500)
  await page.route(base + '**', async (route) => {
    const url = new URL(route.request().url())
    const file = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    assert.ok(file.startsWith(root))
    files.add(url.pathname)
    await route.fulfill({ path: file })
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data) => {
        window.link = data.url
        window.shareTitle = data.title
      },
    })
  })
  const click = (selector) => page.locator(selector).first().click()
  const text = (selector) => page.locator(selector).first().textContent()
  const choose = (selector, value) => page.selectOption(selector, value)
  const wait = (selector) => page.waitForSelector(selector, { state: 'attached' })
  const ready = () => page.waitForSelector('#loading[hidden]', { state: 'attached' })
  const checkWidth = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  await page.goto(base)
  await ready()
  await wait('.hm-pin')
  await checkWidth()
  assert.equal(await text('h1'), 'Gdzie na wakacje?')
  assert.equal(await text('.brand'), 'Holiday Planner')
  assert.equal(await page.locator('#analytics-consent').isVisible(), false)
  assert.deepEqual(
    [...files].filter((p) => p.endsWith('.bin')),
    ['/data/weather-EU.bin']
  )
  const firstDates = await text('#dates')
  await click('#later')
  assert.notEqual(await text('#dates'), firstDates)
  await click('#earlier')
  assert.equal(await text('#dates'), firstDates)
  for (const lang of ['en', 'pl', 'cs', 'de', 'it', 'es']) {
    await choose('#lang', lang)
    await ready()
    assert.equal(await page.getAttribute('html', 'lang'), lang)
    await checkWidth()
    assert.ok((await page.title()).startsWith('Holiday Planner — '))
    assert.equal(await text('.brand'), 'Holiday Planner')
    assert.match(await text('footer .byline'), /Grzegorz Byrka · LinkedIn/)
    assert.equal(
      await page.getAttribute('.byline a', 'href'),
      'https://www.linkedin.com/in/grzegorz-byrka-81175515/'
    )
    assert.doesNotMatch(await text('#app'), /undefined|\{count\}|\{n\}/)
    await click('[data-edit="dates"]')
    assert.ok((await page.locator('.days button').count()) >= 28)
    await click('#close')
  }
  await choose('#lang', 'pl')
  await choose('#region', 'all')
  await ready()
  assert.equal(await text('#rank-title small'), String(count))
  await click(mobile ? '#find' : '#search-toggle')
  await page.fill('#query', 'Madryt')
  await wait('[data-id="madrid"].row')
  await click('[data-edit=temp]')
  await click('#minimumDown')
  await click('#minimumDown')
  await click('#maximumDown')
  await click('#maximumDown')
  await click('#apply')
  assert.equal(await text('#temp'), '22–28 °C')
  await click('#later')
  assert.equal(await text('.score strong'), '0%')
  await click('#later')
  assert.equal(await text('.score strong'), '15%')
  await click('#later')
  assert.equal(await text('.score strong'), '40%')
  await click('.row .heart')
  await click('.place')
  assert.equal(await text('#dialog-title'), 'Madryt')
  assert.equal(await page.locator('.day').count(), 140)
  await click('.day')
  assert.match(await text('#inspect'), /2025.*°C.*mm/)
  await click('#share-detail')
  const link = await page.evaluate(() => window.link)
  assert.ok(link.includes('place=madrid'))
  assert.equal(await page.evaluate(() => window.shareTitle), 'Holiday Planner · Madryt')
  await click('[data-panel="best"]')
  const year = Number(firstDates.match(/20\d\d/)[0])
  const day = (m, d) => '[data-start="' + Date.UTC(year, m, d) + '"]'
  const calendarSize = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
  assert.equal(await page.locator('[data-zoom]').count(), 12)
  assert.equal(await page.locator('.heat-cell').count(), calendarSize)
  assert.equal(await page.locator('.heat-cell[aria-pressed=true]').count(), 1)
  assert.equal(await text('#trip-score'), '50%')
  assert.ok(await page.locator('#best-trip').isDisabled())
  assert.ok(await page.locator('dialog').evaluate((d) => d.scrollWidth === d.clientWidth))
  await click('[data-zoom="8"]')
  assert.equal(await page.locator('.zoomed .heat-cell').count(), 30)
  assert.equal(await text(day(8, 22) + ' span'), '8')
  await click(day(8, 22))
  assert.match(await text('#day-count'), /22 wrz.*8 z 20 lat/)
  assert.equal(await text('#trip-score'), '40%')
  await click('#day-forward')
  assert.equal(await text('#trip-score'), '45%')
  await click('#day-back')
  await page.locator(day(8, 22)).press('ArrowDown')
  assert.equal(await page.getAttribute(day(8, 29), 'aria-pressed'), 'true')
  await click('#month-forward')
  assert.equal(await page.locator('.zoomed .heat-cell').count(), 31)
  await click('#month-back')
  await click('#whole-year')
  assert.equal(await page.locator('.heat-cell').count(), calendarSize)
  await click('#best-trip')
  assert.equal(await text('#trip-score'), '50%')
  await click(day(0, 31))
  await page.locator(day(0, 31)).press('ArrowDown')
  assert.equal(await page.getAttribute(day(1, calendarSize === 365 ? 28 : 29), 'aria-pressed'), 'true')
  await click(day(0, 1))
  assert.ok(await page.locator('#day-back').isDisabled())
  await click('[data-panel="history"]')
  assert.equal(await text('.stats strong'), '40%')
  await click('[data-panel="best"]')
  assert.equal(await page.getAttribute(day(0, 1), 'aria-pressed'), 'true')
  await click('#use-dates')
  await wait('#history-panel')
  assert.match(await text('#dates'), /sty/)
  await click('#close')
  await page.goto('about:blank')
  await page.goto(link)
  await wait('dialog[open].detail')
  assert.equal(await text('#dialog-title'), 'Madryt')
  assert.equal(await text('.stats strong'), '40%')
  assert.equal(await page.getAttribute('dialog .heart', 'aria-pressed'), 'true')
  await click('#close')
  await click(mobile ? '#my-places' : '#saved')
  assert.equal(await text('#rank-title small'), '1')
  await click('.row .heart')
  await wait('.empty')
  await click(mobile ? '#my-places' : '#saved')
  await click('[data-edit=dates]')
  await click('[data-date="' + Date.UTC(year, 8, 28) + '"]')
  if (mobile) await click('#next')
  await click('[data-date="' + Date.UTC(year, 9, 6) + '"]')
  assert.equal(await text('#duration output'), '9')
  await click('#apply')
  await click('[data-edit=rain]')
  await click('[data-rain=Infinity]')
  await click('#apply')
  assert.equal(await text('#rain'), 'Bez limitu')
  await click('[data-edit=good]')
  await click('#targetUp')
  await click('#apply')
  assert.equal(await text('#good'), 'Min. 7 z 9')
  await click('#credits')
  assert.equal(await page.locator('.credits li').count(), count)
  await click('#close')
  await checkWidth()
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Passed', browser.browserType().name(), width, height)
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    await run(browser, 1366, 850, false)
    await run(browser, 375, 812, true)
  } finally {
    await browser.close()
  }
}
