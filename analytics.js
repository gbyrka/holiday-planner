// Use the mod-it.games GA4 stream, with a choice and cookies specific to this tool.
const stream = 'G-WTPHWDLQ7K'
const key = 'holiday-planner:analytics-consent:v1'
const lifetime = 180 * 86400 * 1000
const disable = 'ga-disable-' + stream
const cookiePath = '/holiday-planner/'
const production = location.hostname === 'mod-it.games' && location.pathname.startsWith(cookiePath)
const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

function storedChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved?.expires > Date.now() && typeof saved.allowed === 'boolean') return saved.allowed
  } catch {
    // When storage is blocked, the choice only lasts for this page.
  }
  return null
}

let choice = storedChoice()
let started = false
let expanded = choice === null

function gtag() {
  window.dataLayer.push(arguments)
}

function start() {
  window[disable] = false
  const granted = { ...denied, analytics_storage: 'granted' }
  if (started) {
    gtag('consent', 'update', granted)
    return
  }
  started = true
  window.dataLayer = window.dataLayer || []
  window.gtag = gtag
  gtag('consent', 'default', denied)
  gtag('consent', 'update', granted)
  gtag('js', new Date())
  // Keep campaign attribution. Never include a shared trip or a free-text query.
  const page = new URL(cookiePath, location.origin)
  const params = new URLSearchParams(location.search)
  for (const name of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id']) {
    if (params.get(name)) page.searchParams.set(name, params.get(name))
  }
  gtag('config', stream, {
    page_location: page.href,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    page_title: document.title,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_prefix: 'holidayplanner',
    cookie_path: cookiePath,
    cookie_domain: 'none',
    cookie_expires: 90 * 86400,
    cookie_update: false,
  })
  const tag = document.createElement('script')
  tag.async = true
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + stream
  document.head.append(tag)
}

function stop() {
  window[disable] = true
  if (started) gtag('consent', 'update', denied)
  try {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0]
      if (/^holidayplanner_ga(?:_[a-zA-Z0-9]+)?$/.test(name)) {
        document.cookie = `${name}=; Max-Age=0; Path=${cookiePath}; SameSite=Lax`
      }
    }
  } catch {
    // Browser policies may block cookie access.
  }
}

function show(open) {
  expanded = open
  document.getElementById('analytics-consent').hidden = !open
  document.getElementById('analytics-settings').setAttribute('aria-expanded', String(open))
}

function apply(value) {
  choice = value
  show(choice === null)
  if (choice) start()
  else stop()
}

function choose(allowed) {
  try {
    localStorage.setItem(key, JSON.stringify({ allowed, expires: Date.now() + lifetime }))
  } catch {
    // No persistent choice in private browsing.
  }
  apply(allowed)
  document.getElementById('analytics-settings').focus({ preventScroll: true })
}

if (production) {
  window.addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) apply(storedChoice())
  })
}

// The rest of the interface is rebuilt on language changes. Configure GA only once.
export function mountAnalytics() {
  if (!production) return
  const settings = document.getElementById('analytics-settings')
  const panel = document.getElementById('analytics-consent')
  settings.hidden = false
  settings.onclick = () => {
    show(!expanded)
    if (expanded) {
      panel.scrollIntoView({ block: 'center' })
      panel.focus({ preventScroll: true })
    }
  }
  document.getElementById('analytics-accept').onclick = () => choose(true)
  document.getElementById('analytics-reject').onclick = () => choose(false)
  show(expanded)
  if (choice === true && !started) start()
  if (choice !== true && window[disable] !== true) stop()
}
