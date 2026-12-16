import { languages } from './i18n.js?v=planner2'
import { $, $$, icon, esc, btn, tone, locale, picture, credit, popup, dialog } from './ui.js?v=planner2'
import { regionalData } from './regions.js?v=planner2'
import { parsePlan, encodePlan, startsFor, compare, DAY, yearOf, monthOf } from './weather.js?v=planner2'
import { createMap } from './map.js'
import { edit } from './controls.js'
import { detail } from './detail.js?v=planner2'

function read(key) {
  try {
    const current = localStorage.getItem('holiday-planner:' + key)
    if (current !== null) return current
    // Keep saved places and language from the original release.
    const previous = localStorage.getItem('holiday-replay:' + key)
    if (previous !== null) store(key, previous)
    return previous
  } catch {
    return null
  }
}
function store(key, value) {
  try {
    localStorage.setItem('holiday-planner:' + key, value)
  } catch {
    /* private browsing */
  }
}

const params = new URLSearchParams(location.hash.slice(1))
const regions = ['all', 'EU', 'AS', 'AF', 'NA', 'SA', 'OC']
let region = regions.includes(params.get('region')) ? params.get('region') : 'EU'
let plan = parsePlan(params.get('trip'))
const saved = new Set((read('saved') || '').split(',').filter(Boolean))
const browser = (navigator.languages || [navigator.language]).map((code) => code.split('-')[0])
let ui = locale(
  [params.get('lang'), read('lang'), ...browser].find((code) => Object.hasOwn(languages, code)) || 'en'
)
let weather,
  places = [],
  map,
  results = [],
  query = (params.get('q') || '').slice(0, 100),
  favourites = false,
  tab = 'map'
let loadedCount,
  noticeTimer,
  slideFrame,
  revision = 0,
  indexError
let linkedPlace = params.get('place')
const fold = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replaceAll('ł', 'l')
    .replaceAll('ß', 'ss')
    .trim()
const sources =
  '<a href="https://power.larc.nasa.gov/docs/services/api/temporal/daily/" target="_blank" rel="noopener">NASA POWER</a>'

function message(text) {
  clearTimeout(noticeTimer)
  $('#notice').textContent = text
  noticeTimer = setTimeout(() => ($('#notice').textContent = ''), 2500)
}

function render() {
  const { t, lang } = ui
  map?.destroy()
  cancelAnimationFrame(slideFrame)
  document.documentElement.lang = lang
  document.title = 'Holiday Planner — ' + t('title')
  const fields = [
    ['dates', 'calendar-days'],
    ['temp', 'thermometer'],
    ['rain', 'cloud-rain'],
    ['good', 'sun'],
  ]
  $('#app').innerHTML = `
    <header><div class="wrap bar">
      <a class="brand" href="./"><img src="assets/sun.svg" width="46" height="41" alt="">Holiday Planner</a>
      <nav>
        <button id="about" aria-label="${t('about')}">${icon('circle-help')}<span>${t(
    'about'
  )}</span></button>
        <label class="picker language">${icon('globe', 19)}<b>${
    lang === 'cs' ? 'CZ' : lang.toUpperCase()
  }</b>${icon('chevron-down', 15)}
          <select aria-label="${t('language')}" id="lang">${Object.entries(languages)
    .map(([v, name]) => `<option value="${v}" lang="${v}" ${lang === v ? 'selected' : ''}>${name}</option>`)
    .join('')}</select>
        </label>
        <button class="primary" id="share" aria-label="${t('share')}">${icon('share-2', 17)}<span>${t(
    'share'
  )}</span></button>
      </nav>
    </div></header>
    <main>
      <div class="hero"><div class="wrap">
        <h1>${t('title')}</h1>
        <p>${t('intro', { count: places?.length || 332 })}</p>
      </div></div>
      <div class="wrap">
        <section class="filters">
          <div class="fields">${fields
            .map(
              ([id, glyph]) => `
            <button type="button" class="field ${id}" data-edit="${id}" aria-haspopup="dialog">
              <span class="glyph">${icon(glyph, 24)}</span>
              <span><span class="label">${t(id)}</span><strong id="${id}"></strong></span>
              ${icon('chevron-down', 17)}
            </button>`
            )
            .join('')}
          </div>
          <div class="timeline">
            ${btn(t('earlier'), 'chevron-left', 'earlier', 18)}
            <div class="scrub">
              <input aria-label="${t('slide')}" id="slider" type="range" min="0" step="1">
              <div class="months">${ui.months
                .map((m, i) => `<button data-month="${i}" data-letter="${m[0]}">${m}</button>`)
                .join('')}</div>
            </div>
            ${btn(t('later'), 'chevron-right', 'later', 18)}
          </div>
        </section>
        <aside id="analytics-consent" tabindex="-1" aria-label="${t('analyticsSettings')}" hidden>
          <p>${t('analyticsInfo')} <a href="https://policies.google.com/technologies/partner-sites?hl=${lang}" target="_blank" rel="noopener noreferrer">${t('privacy')}</a></p>
          <div>
            <button type="button" id="analytics-reject">${t('decline')}</button>
            <button type="button" id="analytics-accept">${t('allow')}</button>
          </div>
        </aside>
        <div class="mobile-tabs">
          <button data-tab="map">${icon('map', 17)}${t('map')}</button>
          <button data-tab="list">${icon('list', 19)}${t('list')}</button>
          ${btn(t('search'), 'search', 'find')}
          ${btn(t('saved'), 'heart', 'my-places')}
        </div>
        <div id="results" data-tab="${tab}">
          <section id="map" aria-label="${t('map')}">
            <label class="picker region">${icon('globe', 18)}<b></b>${icon('chevron-down', 16)}
              <select aria-label="${t('region')}" id="region">${regions
    .map((r) => `<option value="${r}" ${r === region ? 'selected' : ''}>${t(r)}</option>`)
    .join('')}</select>
            </label>
            <button id="filtered" hidden><span></span>${icon('x', 16)}</button>
            <button class="legend" id="legend" aria-label="${t('fit')} · ${t('about')}">
              <b>${t('fit')}</b><span>0%</span><i></i><span>100%</span>
            </button>
          </section>
          <section class="ranking">
            <div class="list-head">
              <h2 id="rank-title"></h2>
              ${btn(t('search'), 'search', 'search-toggle', 19)}
              ${btn(t('saved'), 'heart', 'saved', 19)}
            </div>
            <div class="finder" hidden>
              ${icon('search', 18)}
              <input id="query" type="search" enterkeyhint="search" autocomplete="off" aria-label="${t(
                'search'
              )}" placeholder="${t('placeholder')}">
              ${btn(t('close'), 'x', 'clear', 17)}
            </div>
            <div class="list" id="list"></div>
          </section>
          <div id="loading" role="status"><i></i>${t('load')}</div>
        </div>
      </div>
    </main>
    <footer class="wrap">
      <span>${t('data')} · ${sources} · 2006–2025</span>
      <button id="method">${t('disclaimer')} ${icon('info', 15)}</button>
      <button id="credits">${t('credits')}</button>
      <button id="analytics-settings" aria-controls="analytics-consent" hidden>${t('analyticsSettings')}</button>
      <span class="byline">${t('createdBy')} <a href="https://www.linkedin.com/in/grzegorz-byrka-81175515/" target="_blank" rel="noopener noreferrer">Grzegorz Byrka · LinkedIn ${icon('arrow-up-right', 14)}</a></span>
    </footer>`
  // Optional statistics should never delay or block the planner.
  import('./analytics.js')
    .then(({ mountAnalytics }) => mountAnalytics())
    .catch(() => { /* An extension may block analytics scripts. */ })
  map = createMap($('#map'), {
    lang,
    onSelect: showDetail,
    onHover: (id) => {
      $('.row.hover')?.classList.remove('hover')
      if (id) $(`.row[data-id="${id}"]`)?.classList.add('hover')
    },
  })
  $('#lang').onchange = (e) => {
    store('lang', e.target.value)
    ui = locale(e.target.value)
    render()
  }
  $('#filtered').onclick = () => {
    clearFilter()
    showResults()
  }
  $('#region').onchange = (e) => {
    region = e.target.value
    clearFilter()
    showResults()
  }
  $('#share').onclick = () => share()
  $('#legend').onclick = $('#method').onclick = $('#about').onclick = about
  $('#credits').onclick = credits
  $('#credits').disabled = !places.length
  for (const b of $$('[data-edit]')) b.onclick = () => edit(b.dataset.edit, ui, plan, update)
  function move(day) {
    if (yearOf(day) >= 2000 && yearOf(day) < 2100) update({ ...plan, start: day })
  }
  $('#earlier').onclick = () => move(plan.start - 7 * DAY)
  $('#later').onclick = () => move(plan.start + 7 * DAY)
  for (const b of $$('[data-month]'))
    b.onclick = () => {
      const m = +b.dataset.month
      move(
        Math.min(
          Date.UTC(yearOf(plan.start), m, new Date(plan.start).getUTCDate()),
          Date.UTC(yearOf(plan.start), m + 1, 0)
        )
      )
    }
  $('#slider').oninput = (e) => {
    cancelAnimationFrame(slideFrame)
    const value = Number(e.target.value)
    slideFrame = requestAnimationFrame(() => move(Date.UTC(yearOf(plan.start), 0, value + 1)))
  }
  for (const b of $$('.mobile-tabs [data-tab]')) b.onclick = () => switchTab(b.dataset.tab)
  $('#query').value = query
  $('.finder').hidden = !query
  $('#query').oninput = (e) => {
    query = e.target.value
    showResults()
  }
  $('#query').onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      search(false)
    }
    if (e.key === 'Enter') {
      e.target.blur()
      if (results.length === 1) showDetail(results[0].id)
    }
  }
  $('#search-toggle').onclick = () => search($('.finder').hidden)
  $('#clear').onclick = () => search(false)
  $('#find').onclick = () => {
    switchTab('list')
    search(true)
  }
  $('#saved').onclick = $('#my-places').onclick = () => {
    favourites = !favourites
    query = ''
    $('#query').value = ''
    $('.finder').hidden = true
    switchTab('list')
    showResults()
  }
  $('#list').onscroll = (e) => {
    const el = e.currentTarget
    if (el.scrollTop + el.clientHeight > el.scrollHeight - 360) more()
  }
  $('#list').onclick = (e) => {
    const heart = e.target.closest('[data-heart]')
    const row = e.target.closest('.row')
    if (heart) {
      toggleSave(heart.dataset.heart)
      if (favourites) showResults()
    } else if (row) showDetail(row.dataset.id)
  }
  $('#list').onpointerover = (e) => {
    const row = e.target.closest('.row')
    if (row && e.pointerType === 'mouse') map.highlight(row.dataset.id)
  }
  $('#list').onpointerleave = () => map.highlight(null)
  switchTab(tab)
  update(plan)
}

function switchTab(next) {
  tab = next
  $('#results').dataset.tab = next
  for (const b of $$('.mobile-tabs [data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === next)
}

function search(open) {
  $('.finder').hidden = !open
  if (open) {
    favourites = false
    $('#query').focus()
  } else {
    query = ''
    $('#query').value = ''
  }
  showResults()
}

function clearFilter() {
  favourites = false
  query = ''
  $('#query').value = ''
  $('.finder').hidden = true
}

function update(next) {
  plan = next
  const { dates, rainLabel, tempLabel, targetLabel } = ui
  $('#dates').textContent = dates(plan)
  $('#temp').textContent = tempLabel(plan)
  $('#rain').innerHTML = rainLabel(plan.rain)
  $('#good').textContent = targetLabel(plan)
  const first = Date.UTC(yearOf(plan.start), 0, 1)
  const slider = $('#slider')
  slider.max = (Date.UTC(yearOf(plan.start), 11, 31) - first) / DAY
  slider.value = (plan.start - first) / DAY
  slider.setAttribute('aria-valuetext', dates(plan))
  for (const b of $$('[data-month]')) {
    b.classList.toggle('current', +b.dataset.month === monthOf(plan.start))
    b.setAttribute(
      'aria-label',
      ui.heading.format(Date.UTC(yearOf(plan.start), Number(b.dataset.month), 1))
    )
  }
  showResults()
}

function errorMessage(e, retry) {
  console.error(e)
  $('#loading').hidden = false
  $('#loading').innerHTML = `${ui.t('fail')} <button class="primary">${ui.t('retry')}</button>`
  $('#loading button').onclick = retry
}

async function showResults() {
  if (indexError) return errorMessage(indexError, load)
  if (!weather) return
  const cycle = ++revision
  const { t } = ui
  const term = fold(query)
  const mode = favourites ? 'saved' : term ? 'results' : 'top'
  const active = favourites || term ? 'all' : region
  const matches = places.filter((p) => {
    if (favourites && !saved.has(p.id)) return false
    if (term) return p.search.includes(term)
    return active === 'all' || p.region === active
  })
  const needed = new Set(matches.map((p) => p.region).filter((r) => !weather.ready(r)))
  if (needed.size) {
    results = []
    $('#list').replaceChildren()
    map.update([], active, ui.lang)
    $('#loading').hidden = false
    $('#loading').innerHTML = `<i></i>${t('load')}`
    try {
      await Promise.all([...needed].map(weather.ensure))
    } catch (e) {
      if (cycle === revision) errorMessage(e, showResults)
      return
    }
    if (cycle !== revision) return
  }
  $('#loading').hidden = true
  const starts = startsFor(plan.start)
  results = matches
    .map((p) => ({
      ...p,
      name: p.names?.[ui.lang] || p.name,
      nation: ui.country.of(p.country),
      ...weather.replay(p.index, plan, false, starts),
    }))
    .sort((a, b) => compare(a, b) || a.name.localeCompare(b.name, ui.lang))
  $('#rank-title').innerHTML = `${t(mode)} <small>${results.length}</small>`
  $('#filtered').hidden = mode === 'top'
  $('#filtered span').textContent = favourites ? t('saved') : query
  $('.region b').textContent = t(active)
  $('#region').value = active
  $('#search-toggle').setAttribute('aria-pressed', !$('.finder').hidden)
  for (const b of [$('#saved'), $('#my-places')]) b.setAttribute('aria-pressed', favourites)
  $('#list').innerHTML = results.length
    ? ''
    : `<div class="empty">${icon(favourites ? 'heart' : 'search', 30)}<p>${t(
        favourites ? 'noSaved' : 'empty'
      )}</p></div>`
  $('#list').scrollTop = 0
  loadedCount = 0
  more()
  map.highlight(null)
  map.update(results, active, ui.lang, mode !== 'top')
  if (linkedPlace) {
    const id = linkedPlace
    linkedPlace = null
    if (!dialog.open) showDetail(id)
  }
}

function more() {
  if (!results.length || loadedCount >= results.length) return
  const rows = results.slice(loadedCount, loadedCount + 24)
  loadedCount += rows.length
  $('#list').insertAdjacentHTML(
    'beforeend',
    rows
      .map(
        (p) => `
    <div class="row" data-id="${p.id}">
      <button class="place">
        <img src="${picture(p)}" loading="lazy" alt="" width="78" height="60">
        <span class="location"><strong>${esc(p.name)}</strong><small>${esc(p.nation)}</small></span>
        <span class="score ${tone(p.score)}"><strong>${p.score}%</strong><small>${ui.t('years', {
          n: p.wins,
        })}</small></span>
      </button>
      ${heart(p)}
    </div>`
      )
      .join('')
  )
}

function heart(p) {
  const label = ui.t(saved.has(p.id) ? 'unsave' : 'save') + ' · ' + p.name
  return `<button type="button" class="heart icon-btn" data-heart="${p.id}" aria-pressed="${saved.has(
    p.id
  )}" aria-label="${esc(label)}" title="${esc(label)}">${icon('heart', 19)}</button>`
}
function toggleSave(id) {
  if (saved.has(id)) saved.delete(id)
  else saved.add(id)
  store('saved', [...saved].join(','))
  const p = results.find((p) => p.id === id)
  for (const b of $$(`[data-heart="${id}"]`)) {
    const label = ui.t(saved.has(id) ? 'unsave' : 'save') + ' · ' + p.name
    b.setAttribute('aria-label', label)
    b.title = label
    b.setAttribute('aria-pressed', saved.has(id))
  }
}

function showDetail(id) {
  const place = results.find((p) => p.id === id)
  if (!place) return
  detail({
    place,
    plan,
    ui,
    weather,
    heart,
    toggleSave,
    share,
    onChange: (next) => {
      update(next)
      showDetail(id)
    },
    onClose: () => {
      if (favourites) showResults()
    },
  })
}

function about() {
  const { t } = ui
  popup(
    'about',
    t('about'),
    `
    <p>${t('explain')}</p><div class="example"><strong>85%</strong>${t('example')}</div>
    <h3>${t('disclaimer')}</h3>
    <p>${t('method')}</p>
    <p class="source">${sources} · 2006–2025 · <a href="https://registry.opendata.aws/nasa-power/" target="_blank" rel="noopener">CC BY 4.0</a><br>
    T2M_MAX · PRECTOTCORR · LST<br>
    <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a> · 1:50m</p>`,
    t
  )
}

function credits() {
  const { t } = ui
  popup(
    'credits',
    t('credits'),
    `<p>${t('photos')}</p><ul>${places
      .filter((p) => p.photo)
      .sort((a, b) => a.name.localeCompare(b.name, ui.lang))
      .map((p) => `<li><b>${esc(p.names?.[ui.lang] || p.name)}</b> · ${credit(p.photo)}</li>`)
      .join('')}</ul>`,
    t
  )
}

async function share(place) {
  const { t, lang } = ui
  const url = new URL(location.href)
  const args = new URLSearchParams({ lang, trip: encodePlan(plan), region: place?.region || region })
  if (place) args.set('place', place.id)
  else if (query.trim()) args.set('q', query.trim().slice(0, 100))
  url.hash = args.toString()
  const title = 'Holiday Planner' + (place ? ' · ' + place.name : '')
  if (navigator.share) {
    try {
      await navigator.share({ title, url: url.href })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url.href)
    if (place) {
      $('#share-detail').innerHTML = icon('check')
      setTimeout(() => {
        if ($('#share-detail')) $('#share-detail').innerHTML = icon('share-2')
      }, 1800)
    } else message(t('copied'))
  } catch {
    window.prompt(t('copy'), url.href)
  }
}

async function get(path, method = 'json') {
  const response = await fetch('data/' + path)
  if (!response.ok) throw Error(path + ' ' + response.status)
  return response[method]()
}

async function load() {
  indexError = null
  $('#loading').innerHTML = `<i></i>${ui.t('load')}`
  try {
    const [index, extra, photos] = await Promise.all([
      get('places.json'),
      get('rain-extra.json'),
      get('credits.json'),
    ])
    const byId = new Map(photos.map((photo) => [photo.id, photo]))
    const names = Object.keys(languages).map((l) => new Intl.DisplayNames(l, { type: 'region' }))
    places = index.map((p, index) => ({
      ...p,
      index,
      photo: byId.get(p.id),
      search: fold(
        [p.name, ...Object.values(p.names || {}), ...names.map((n) => n.of(p.country)), p.country].join(' ')
      ),
    }))
    weather = regionalData(places, extra, get)
    $('#credits').disabled = false
    $('.hero p').textContent = ui.t('intro', { count: places.length })
    update(plan)
  } catch (e) {
    indexError = e
    errorMessage(e, load)
  }
}

render()
load()
