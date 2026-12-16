// Production hostname with local assets and an intercepted Google tag. Never send test visits.
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = fileURLToPath(new URL('../', import.meta.url))
const base = 'https://mod-it.games/holiday-planner/'
const id = 'G-WTPHWDLQ7K'
const tag = 'https://www.googletagmanager.com/gtag/js?id=' + id
const key = 'holiday-planner:analytics-consent:v1'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ serviceWorkers: 'block', locale: 'en-GB' })
  const errors = []
  let requests = 0
  page.setDefaultTimeout(7500)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url === tag) {
      requests++
      return route.fulfill({ contentType: 'application/javascript', body: 'window.tagLoaded = true' })
    }
    if (!url.startsWith(base)) {
      errors.push('Unexpected request ' + url)
      return route.abort()
    }
    const filename = new URL(url).pathname.slice(new URL(base).pathname.length) || 'index.html'
    const file = path.resolve(root, filename)
    assert.ok(file.startsWith(root))
    return route.fulfill({ path: file })
  })
  const checkChoice = async (allowed) => {
    const choice = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
    assert.equal(choice.allowed, allowed)
    assert.ok(choice.expires > Date.now())
  }
  const checkTag = async (count) => {
    await page.waitForFunction(() => window.tagLoaded)
    assert.equal(requests, count)
    const commands = await page.evaluate(() => window.dataLayer.map((item) => Array.from(item)))
    const configs = commands.filter(([name]) => name === 'config')
    assert.equal(configs.length, 1)
    assert.equal(configs[0][1], id)
    assert.equal(configs[0][2].page_location, base)
    assert.notEqual(configs[0][2].send_page_view, false)
    assert.ok(!commands.some(([name, event]) => name === 'event' && event === 'page_view'))
    assert.equal(await page.evaluate((id) => window['ga-disable-' + id], id), false)
  }
  const panel = page.locator('#analytics-consent')
  await page.goto(base + '?private=secret#q=Madrid')
  await panel.waitFor()
  assert.equal(requests, 0)
  await page.click('#analytics-reject')
  await checkChoice(false)
  await page.reload()
  await page.waitForSelector('#analytics-settings')
  assert.equal(await panel.isVisible(), false)
  assert.equal(requests, 0)

  await page.click('#analytics-settings')
  await page.click('#analytics-accept')
  await checkChoice(true)
  await checkTag(1)
  await page.selectOption('#lang', 'pl')
  await checkTag(1)
  await page.reload()
  await checkTag(2)
  await page.click('#analytics-settings')
  await page.click('#analytics-reject')
  await checkChoice(false)
  assert.equal(await page.evaluate((id) => window['ga-disable-' + id], id), true)
  await page.reload()
  assert.equal(requests, 2)

  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError')
      },
    })
  })
  await page.reload()
  await panel.waitFor()
  assert.equal(requests, 2)
  await page.click('#analytics-accept')
  await checkTag(3)
  await page.reload()
  await panel.waitFor()
  assert.equal(requests, 3)
  assert.deepEqual(errors, [])
  console.log('Passed GA4 consent, revocation, deduplication, URL privacy and blocked storage')
} finally {
  await browser.close()
}
