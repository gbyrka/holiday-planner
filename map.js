// Miller cylindrical projection. Base map paths are in hundredths of projected degrees.
const project = (lat) => (-225 / Math.PI) * Math.asinh(Math.tan((lat * Math.PI) / 225))
const wrap = (lon) => lon - 360 * Math.round(lon / 360)
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const home = {
  all: [-180, -59, 180, 77],
  EU: [-20, 23, 38, 62],
  AS: [26, -11, 144, 48],
  AF: [-26, -37, 58, 38],
  NA: [-130, 7, -60, 59],
  SA: [-85, -55, -34, 13],
  OC: [111, -48, 211, 2],
}
const controls = {
  en: ['Zoom in', 'Zoom out', 'Reset view', 'Reload map'],
  pl: ['Powiększ', 'Pomniejsz', 'Przywróć widok', 'Wczytaj mapę ponownie'],
  cs: ['Přiblížit', 'Oddálit', 'Obnovit zobrazení', 'Znovu načíst mapu'],
  de: ['Vergrößern', 'Verkleinern', 'Ansicht zurücksetzen', 'Karte neu laden'],
  it: ['Ingrandisci', 'Riduci', 'Ripristina vista', 'Ricarica la mappa'],
  es: ['Acercar', 'Alejar', 'Restablecer vista', 'Volver a cargar el mapa'],
}
const water = {
  en: ['Atlantic Ocean', 'Mediterranean Sea', 'Black Sea', 'Indian Ocean', 'Pacific Ocean'],
  pl: ['Ocean Atlantycki', 'Morze Śródziemne', 'Morze Czarne', 'Ocean Indyjski', 'Ocean Spokojny'],
  cs: ['Atlantský oceán', 'Středozemní moře', 'Černé moře', 'Indický oceán', 'Tichý oceán'],
  de: ['Atlantischer Ozean', 'Mittelmeer', 'Schwarzes Meer', 'Indischer Ozean', 'Pazifischer Ozean'],
  it: ['Oceano Atlantico', 'Mar Mediterraneo', 'Mar Nero', 'Oceano Indiano', 'Oceano Pacifico'],
  es: ['Océano Atlántico', 'Mar Mediterráneo', 'Mar Negro', 'Océano Índico', 'Océano Pacífico'],
}
const seas = [
  [-18, 46],
  [18, 34.5],
  [34.5, 43.2],
  [73, -24],
  [-138, 1],
]
const land = ['#bde4f3', '#f4f4e8', '#edf2e4', '#f2f4e9', '#ecf1e2', '#f7f6eb', '#f3f5e8', '#edf2e3']
const pinColor = (n) =>
  n >= 80 ? '#007a64' : n >= 60 ? '#148f89' : n >= 40 ? '#c67b0a' : n >= 20 ? '#d76b49' : '#818b99'
const maxZoom = 240

// Ignore the largest empty arc so a search crossing the date line stays together.
function searchBounds(places) {
  const x = places.map((p) => p.lon).sort((a, b) => a - b)
  const y = places.map((p) => p.lat)
  let start = 0,
    gap = x[0] + 360 - x.at(-1)
  for (let i = 1; i < x.length; i++) {
    if (x[i] - x[i - 1] > gap) {
      start = i
      gap = x[i] - x[i - 1]
    }
  }
  return [x[start], Math.min(...y), x[start] + 360 - gap, Math.max(...y)]
}

function zoomButton(path) {
  const button = document.createElement('button')
  button.type = 'button'
  button.innerHTML =
    '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    path +
    '"/></svg>'
  return button
}

export function createMap(element, options = {}) {
  const root = document.createElement('div')
  root.className = 'hm-map'
  const canvas = document.createElement('canvas')
  const captions = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  captions.setAttribute('aria-hidden', 'true')
  const base = canvas.getContext('2d')
  const ctx = captions.getContext('2d')
  let backgroundView
  const plus = zoomButton('M5 12h14M12 5v14')
  const minus = zoomButton('M5 12h14')
  const reset = zoomButton('M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5')
  const nav = document.createElement('div')
  const zooms = document.createElement('div')
  nav.className = 'hm-controls'
  zooms.append(plus, minus)
  nav.append(reset, zooms)
  const label = document.createElement('div')
  label.className = 'hm-label'
  label.hidden = true
  const retry = document.createElement('button')
  retry.type = 'button'
  retry.className = 'hm-retry'
  retry.hidden = true
  root.append(canvas, captions, nav, label, retry)
  element.append(root)

  const buttons = new Map()
  const abort = new AbortController()
  let shapes, countries, frame, animation, dragging, highlightId, hovered
  let lang,
    region,
    places = [],
    search = '',
    w = 0,
    h = 0,
    dpr = 1
  let view,
    atHome = true
  const minZoom = () => w / 360

  function localize(language) {
    lang = language
    const text = controls[lang] || controls.en
    countries = new Intl.DisplayNames(lang, { type: 'region', style: 'short' })
    const labels = [options.zoomIn, options.zoomOut, options.reset]
    const buttons = [plus, minus, reset]
    buttons.forEach((el, i) => {
      const provided =
        typeof labels[i] === 'function' ? labels[i](lang) : lang === options.lang && labels[i]
      el.title = provided || text[i]
      el.setAttribute('aria-label', el.title)
    })
    retry.textContent = text[3]
  }
  localize(options.lang || 'en')

  async function load() {
    retry.hidden = true
    try {
      const res = await fetch(new URL('./assets/map.json', import.meta.url), { signal: abort.signal })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      const data = await res.json()
      const areas = data.areas.map(({ d, ...area }) => ({ ...area, path: new Path2D(d) }))
      const outlines = new Map(areas.map((a) => [a.iso, a.path]))
      shapes = { labels: data.labels, areas, outlines }
      queue()
    } catch (e) {
      if (!abort.signal.aborted) {
        console.error('Map loading failed', e)
        retry.hidden = false
      }
    }
  }
  retry.onclick = load
  load()

  function fit() {
    const [west, south, east, north] = search ? searchBounds(places) : home[region] || home.all
    const dx = search ? 95 : region === 'all' ? 0 : 44
    const dy = search ? 162 : 46
    const z = Math.min(
      (w - dx) / Math.max(12, east - west),
      (h - dy) / Math.max(8, project(south) - project(north))
    )
    return bound({ x: (west + east) / 2, y: (project(south) + project(north)) / 2, z })
  }

  function bound({ x, y, z }) {
    z = clamp(z, minZoom(), maxZoom)
    const limit = Math.max(0, 115 - h / (2 * z))
    return { x: wrap(x), y: clamp(y, -limit, limit), z }
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  const screenX = (x) => w / 2 + wrap(x - view.x) * view.z
  const screenY = (y) => h / 2 + (y - view.y) * view.z

  function drawBase() {
    // Slider changes only move the labels and pins. Reuse the coastline layer.
    if (backgroundView === view) return
    backgroundView = view
    base.setTransform(dpr, 0, 0, dpr, 0, 0)
    base.clearRect(0, 0, w, h)
    const { x, y, z } = view
    const dx = w / (2 * z),
      dy = h / (2 * z)
    base.lineJoin = 'round'
    base.lineWidth = (100 / z) * 0.86
    base.strokeStyle = '#b7cbbf'
    for (const shift of [-360, 0, 360]) {
      const center = x - shift
      if (center - dx > 180 || center + dx < -180) continue
      base.setTransform(
        (z * dpr) / 100,
        0,
        0,
        (z * dpr) / 100,
        (w / 2 - center * z) * dpr,
        (h / 2 - y * z) * dpr
      )
      for (const {
        box: [l, t, r, b],
        tint,
        iso,
        path,
      } of shapes.areas) {
        if (iso === 'AQ' && h / (2 * z) + y > 131) continue
        if (l > center + dx || t > y + dy || r < center - dx || b < y - dy) continue
        base.fillStyle = land[tint]
        base.fill(path, 'evenodd')
        if (tint) base.stroke(path)
      }
    }
    base.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function draw() {
    frame = null
    if (!view || !w || !h || !shapes) return
    drawBase()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    // Reserve room for controls and suppress overlapping markers in ranking order.
    const occupied = [
      [0, 0, 182, 68],
      [0, h - 68, 232, h],
      [w - 70, h - 165, w, h],
    ]
    function free(x, y, dx, dy) {
      return !occupied.some(([l, t, r, b]) => x + dx > l && y + dy > t && x - dx < r && y - dy < b)
    }
    const visible = new Set()
    let tabbed = false
    for (const p of places) {
      const x = Math.round(screenX(p.lon)),
        y = Math.round(screenY(p.y))
      if (x < 6 || y < 6 || x > w - 6 || y > h - 6) continue
      const pill = x > 30 && x < w - 30 && y >= 38 && free(x, y - 16, 36, 24)
      if (!pill && !free(x, y, 7, 7)) continue
      if (pill) occupied.push([x - 33, y - 39, x + 33, y + 6])
      else occupied.push([x - 6, y - 6, x + 6, y + 6])
      visible.add(p.id)
      let button = buttons.get(p.id)
      if (!button) {
        button = document.createElement('button')
        button.type = 'button'
        button.dataset.id = p.id
        button.append(document.createElement('span'))
        button.onclick = () => options.onSelect?.(p.id)
        button.onpointerenter = (e) => {
          if (e.pointerType === 'mouse' && !dragging) hover(p.id)
        }
        button.onpointerleave = (e) => {
          if (e.pointerType === 'mouse' && hovered === p.id) hover(null)
        }
        button.onfocus = () => {
          if (button.matches(':focus-visible')) hover(p.id)
        }
        button.onblur = () => {
          if (hovered === p.id) hover(null)
        }
        buttons.set(p.id, button)
        root.append(button)
      }
      button.className = pill ? 'hm-pin' : 'hm-pin hm-dot'
      button.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      button.style.setProperty('--pin-color', pinColor(p.score))
      const score = p.score + '%'
      if (button.firstChild.textContent !== score) button.firstChild.textContent = score
      button.setAttribute('aria-label', p.name + ' ' + score)
      button.tabIndex = pill && !tabbed ? 0 : -1
      tabbed ||= pill
    }
    for (const [id, button] of buttons) {
      if (!visible.has(id)) {
        if (hovered === id) hover(null)
        button.remove()
        buttons.delete(id)
      }
    }

    const level = Math.log2((view.z * 360) / 256) + 0.25
    ctx.fillStyle = '#627b79'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '650 ' + clamp(8 + level * 0.7, 10, 13) + 'px "DM Sans", sans-serif'
    ctx.letterSpacing = '1px'
    for (const [code, lon, cy, min] of shapes.labels) {
      if (min > level + 0.1) break
      const x = screenX(lon),
        y = screenY(cy)
      if (x < 15 || x > w - 15 || y < 10 || y > h - 10) continue
      const text = countries.of(code).toLocaleUpperCase(lang)
      const dx = ctx.measureText(text).width / 2 + 5
      // Try nearby positions within the country if its centre has a pin.
      const offsets = [
        [0, 0],
        [0, 17],
        [0, -17],
        [0, 32],
        [0, -32],
        [22, 14],
        [-22, 14],
        [22, -14],
        [-22, -14],
      ]
      for (const [ox, oy] of offsets) {
        const lx = x + ox,
          ly = y + oy
        if (lx < dx || lx > w - dx || ly < 10 || ly > h - 10 || !free(lx, ly, dx, 8)) continue
        if (ox || oy) {
          const mx = lon + ox / view.z,
            my = cy + oy / view.z
          const shape = shapes.outlines.get(code)
          if (!shape || !ctx.isPointInPath(shape, mx * 100 * dpr, my * 100 * dpr, 'evenodd')) continue
        }
        ctx.fillText(text, lx, ly)
        occupied.push([lx - dx - 10, ly - 13, lx + dx + 10, ly + 13])
        break
      }
    }
    ctx.fillStyle = '#548ba0'
    ctx.font = 'italic 500 13px Georgia, serif'
    ctx.letterSpacing = '.7px'
    for (const [i, [lon, lat]] of seas.entries()) {
      if (level < [2.4, 4.1, 4.4, 2.4, 2.4][i]) continue
      const x = screenX(lon),
        y = screenY(project(lat))
      const text = (water[lang] || water.en)[i]
      const dx = ctx.measureText(text).width / 2 + 6
      if (x < dx || x > w - dx || y < 15 || y > h - 15 || !free(x, y, dx, 9)) continue
      ctx.fillText(text, x, y)
      occupied.push([x - dx, y - 9, x + dx, y + 9])
    }
    minus.disabled = view.z <= minZoom() + 0.001
    plus.disabled = view.z >= maxZoom
    mark()
  }

  function hover(id) {
    hovered = id
    options.onHover?.(id)
    mark()
  }

  function mark() {
    const active = hovered || highlightId
    for (const [id, b] of buttons) b.classList.toggle('hm-highlight', id === active)
    const p = active && places.find((place) => place.id === active)
    label.hidden = !p
    if (!p) return
    const pill = buttons.get(active)?.classList.contains('hm-dot') === false
    label.textContent = p.name + (pill ? '' : ' · ' + p.score + '%')
    const x = clamp(screenX(p.lon) - label.offsetWidth / 2, 6, w - label.offsetWidth - 6)
    const top = screenY(p.y) - (pill ? 75 : 46)
    const floor = x < 182 ? 68 : 6
    const ceiling = x + label.offsetWidth > w - 70 ? h - 164 : x < 232 ? h - 68 : h - 6
    const y = clamp(top < floor ? screenY(p.y) + 10 : top, floor, ceiling - label.offsetHeight)
    label.style.transform = 'translate(' + x + 'px,' + y + 'px)'
  }

  function animate(to, reset = false) {
    cancelAnimationFrame(animation)
    atHome = reset
    const from = view,
      start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    function step(time) {
      const t = reduced ? 1 : 1 - (1 - clamp((time - start) / 200, 0, 1)) ** 3
      const z = from.z + (to.z - from.z) * t
      const f = (t * to.z) / z
      view = bound({ x: from.x + wrap(to.x - from.x) * f, y: from.y + (to.y - from.y) * f, z })
      queue()
      if (t < 1) animation = requestAnimationFrame(step)
    }
    animation = requestAnimationFrame(step)
  }

  function zoom(factor, x = w / 2, y = h / 2) {
    const z = clamp(view.z * factor, minZoom(), maxZoom)
    const k = 1 / view.z - 1 / z
    animate(bound({ x: view.x + (x - w / 2) * k, y: view.y + (y - h / 2) * k, z }))
  }
  plus.onclick = () => zoom(1.65)
  minus.onclick = () => zoom(1 / 1.65)
  reset.onclick = () => animate(fit(), true)

  root.onkeydown = (event) => {
    if (event.key === '+' || event.key === '=') return zoom(1.65)
    if (event.key === '-') return zoom(1 / 1.65)
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[event.key]
    if (!dir) return
    event.preventDefault()
    const target = event.target
    if (target.dataset.id && !event.shiftKey) {
      const from = target.getBoundingClientRect()
      let nearest,
        distance = Infinity
      for (const button of buttons.values()) {
        const to = button.getBoundingClientRect()
        const dx = to.x - from.x,
          dy = to.y - from.y
        const score = (dx * dx + dy * dy) / (dx * dir[0] + dy * dir[1])
        if (score > 0 && score < distance) {
          distance = score
          nearest = button
        }
      }
      if (nearest) return nearest.focus({ preventScroll: true })
    }
    animate(bound({ x: view.x + (dir[0] * 110) / view.z, y: view.y + (dir[1] * 110) / view.z, z: view.z }))
  }

  // One-finger vertical gestures scroll the page. Horizontal drags and two
  // fingers move the map; spreading fingers also zooms around their midpoint.
  let suppressClick = false
  function begin(a, b) {
    cancelAnimationFrame(animation)
    const rect = root.getBoundingClientRect()
    dragging = {
      x: (a.clientX + (b || a).clientX) / 2,
      y: (a.clientY + (b || a).clientY) / 2,
      distance: b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0,
      centerX: rect.left + w / 2,
      centerY: rect.top + h / 2,
      start: view,
    }
    suppressClick = !!b
  }
  function move(a, b, touch) {
    if (!dragging || !dragging.start) return false
    const { x, y, centerX, centerY, distance, start } = dragging
    const dx = (a.clientX + (b || a).clientX) / 2 - x
    const dy = (a.clientY + (b || a).clientY) / 2 - y
    if (!suppressClick && Math.hypot(dx, dy) < 5) return false
    if (!suppressClick && touch && !b && Math.abs(dx) < Math.abs(dy)) {
      dragging = null
      return false
    }
    if (hovered) hover(null)
    suppressClick = true
    root.classList.add('hm-drag')
    const ratio = b && distance ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / distance : 1
    const z = clamp(start.z * ratio, minZoom(), maxZoom)
    const k = 1 / start.z - 1 / z
    atHome = false
    view = bound({ x: start.x + (x - centerX) * k - dx / z, y: start.y + (y - centerY) * k - dy / z, z })
    queue()
    return true
  }
  function end() {
    root.classList.remove('hm-drag')
    dragging = null
  }
  root.addEventListener(
    'click',
    (event) => {
      if (suppressClick && event.detail && !nav.contains(event.target)) event.stopPropagation()
      suppressClick = false
    },
    true
  )
  root.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || nav.contains(event.target) || event.button) return
    begin(event)
    event.target.setPointerCapture(event.pointerId)
  })
  root.onpointermove = (event) => {
    if (event.pointerType !== 'touch') move(event)
  }
  root.onpointercancel = root.onpointerup = (event) => {
    if (event.pointerType !== 'touch') end()
  }
  root.addEventListener(
    'touchstart',
    (event) => {
      if (!nav.contains(event.target)) begin(...event.touches)
    },
    { passive: true }
  )
  root.addEventListener(
    'touchmove',
    (event) => {
      if (move(event.touches[0], event.touches[1], true) && event.cancelable) event.preventDefault()
    },
    { passive: false }
  )
  root.addEventListener('touchend', end)
  root.addEventListener('touchcancel', end)
  root.addEventListener(
    'wheel',
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      cancelAnimationFrame(animation)
      const rect = root.getBoundingClientRect()
      const z = clamp(view.z * Math.exp(-event.deltaY * 0.01), minZoom(), maxZoom)
      const k = 1 / view.z - 1 / z
      view = bound({
        x: view.x + (event.clientX - rect.left - w / 2) * k,
        y: view.y + (event.clientY - rect.top - h / 2) * k,
        z,
      })
      atHome = false
      queue()
    },
    { passive: false }
  )

  function measure() {
    if (!root.clientWidth || !root.clientHeight) return
    w = root.clientWidth
    h = root.clientHeight
    dpr = Math.min(2.5, window.devicePixelRatio || 1)
    captions.width = canvas.width = Math.round(w * dpr)
    captions.height = canvas.height = Math.round(h * dpr)
    view = atHome ? fit() : bound(view)
    queue()
  }
  const resize = new ResizeObserver(measure)
  resize.observe(root)
  measure()

  return {
    update(data, nextRegion = 'all', nextLang = lang, filtered = data.length <= 6) {
      if (nextLang !== lang) localize(nextLang)
      const nextSearch = filtered
        ? data
            .map((p) => p.id)
            .sort()
            .join(',')
        : ''
      places = data.map((p) => ({ ...p, y: project(p.lat) }))
      if (nextRegion !== region || nextSearch !== search) {
        region = nextRegion
        search = nextSearch
        atHome = true
        cancelAnimationFrame(animation)
        if (w && h) view = fit()
      }
      queue()
    },
    highlight(id) {
      highlightId = id
      if (view) mark()
    },
    destroy() {
      abort.abort()
      cancelAnimationFrame(animation)
      cancelAnimationFrame(frame)
      resize.disconnect()
      root.remove()
    },
  }
}
