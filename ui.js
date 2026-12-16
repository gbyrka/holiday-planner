import { translator } from './i18n.js?v=planner2'
import { end } from './weather.js?v=planner2'

export const $ = (selector, root = document) => root.querySelector(selector)
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector))
export const icon = (id, size = 20) =>
  `<svg width="${size}" height="${size}" class="icon" aria-hidden="true"><use href="assets/icons.svg#${id}"></use></svg>`
export const esc = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const btn = (label, glyph, id, size = 20) =>
  `<button class="icon-btn" type="button" aria-label="${esc(label)}" title="${esc(
    label
  )}" id="${id}">${icon(glyph, size)}</button>`
export const tone = (score) =>
  score >= 80 ? 'green' : score >= 60 ? 'teal' : score >= 40 ? 'gold' : score >= 20 ? 'orange' : 'grey'
export const picture = (p) => (p.photo ? `assets/places/${p.id}.webp` : 'assets/riviera.webp')
export const dialog = $('#popup')

export function locale(lang) {
  const loc = lang === 'en' ? 'en-GB' : lang
  const t = translator(lang)
  const formatter = (opts) => new Intl.DateTimeFormat(loc, { ...opts, timeZone: 'UTC' })
  const fmt = formatter({ day: 'numeric', month: 'short', year: 'numeric' })
  const compact = formatter({ day: 'numeric', month: 'short' })
  const short = formatter({ month: 'short' })
  const heading = formatter({ month: 'long', year: 'numeric' })
  const week = formatter({ weekday: 'short' })
  const months = Array.from({ length: 12 }, (_, m) => short.format(Date.UTC(2027, m, 1)).replace(/\.$/, ''))
  const weekdays = Array.from({ length: 7 }, (_, d) =>
    week.format(Date.UTC(2027, 0, 4 + d)).replace(/\.$/, '')
  )
  const country = new Intl.DisplayNames(lang, { type: 'region' })
  const num = (digits) => new Intl.NumberFormat(loc, { maximumFractionDigits: digits })
  const round = num(1),
    exact = num(2)
  function dates(p, full = true) {
    const f = full ? fmt : compact
    if (lang === 'cs' && new Date(p.start).getUTCFullYear() === new Date(end(p)).getUTCFullYear()) {
      const first = new Date(p.start),
        last = new Date(end(p))
      const left =
        first.getUTCDate() +
        '.' +
        (first.getUTCMonth() === last.getUTCMonth() ? '' : ' ' + (first.getUTCMonth() + 1) + '.')
      return (
        (p.length > 1 ? left + '–' : '') +
        last.getUTCDate() +
        '. ' +
        (last.getUTCMonth() + 1) +
        '.' +
        (full ? ' ' + last.getUTCFullYear() : '')
      )
    }
    if (p.length === 1) return f.format(p.start)
    return f.formatRange(p.start, end(p)).replace(/\s*[–−]\s*/g, '–')
  }
  return {
    lang,
    t,
    country,
    months,
    weekdays,
    dates,
    heading,
    fmt,
    number: (n) => round.format(n),
    decimal: (n) => exact.format(n),
    rainLabel: (r) => (r === Infinity ? t('every') : `&lt; ${round.format(r)} mm`),
    tempLabel: (p) => `${p.min}–${p.max} °C`,
    targetLabel: (p) => t('atLeast', { n: p.target, total: p.length }),
  }
}

export function popup(type, title, content, t, onClose) {
  if (dialog.open) dialog.close()
  dialog.className = type
  dialog.innerHTML = `<div class="inner">
    <div class="modal-head"><h2 id="dialog-title">${title}</h2>${btn(t('close'), 'x', 'close')}</div>
    ${content}
  </div>`
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  $('#close').onclick = () => dialog.close()
  dialog.onclose = () => {
    if (!dialog.open) onClose?.()
  }
  dialog.showModal()
  dialog.scrollTop = 0
}

export function credit(photo) {
  if (!photo) return ''
  return `<a target="_blank" rel="noopener" href="${esc(photo.url)}">${esc(photo.title)}</a> · ${esc(
    photo.author
  )} · <a target="_blank" rel="noopener" href="${esc(photo.licenseUrl || photo.url)}">${esc(
    photo.license
  )}</a>`
}
