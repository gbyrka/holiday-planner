import { $, icon, esc, btn } from './ui.js?v=planner2'
import { DAY, YEARS, monthOf, yearOf, compare } from './weather.js?v=planner2'

// The same scale is used for every place and every set of weather preferences.
const colours = [
  '#eff2f2',
  '#dcf3ee',
  '#c4eee5',
  '#ace8dc',
  '#94e0d1',
  '#79d8c5',
  '#5bcdb9',
  '#41c1ac',
  '#2ab49f',
  '#16a996',
  '#008379',
  '#007a74',
  '#00716f',
  '#00676b',
  '#005e66',
  '#005562',
  '#064c5d',
  '#0b4358',
  '#0e3a52',
  '#102f49',
  '#0e243e',
]

export function dateCalendar(panel, { months, best }, plan, ui, onChange) {
  const { t, dates, fmt } = ui
  const year = yearOf(plan.start)
  const days = months.flat()
  const dayIndex = (start) => (start - days[0].start) / DAY
  const label = (day) => `${fmt.format(day.start)} · ${t('years', { n: day.dayWins })}`
  let selected = best
  let zoomed = false

  panel.innerHTML = `
    <div class="weather-key">
      <span>${icon('thermometer', 16)}${ui.tempLabel(plan)}</span>
      <span>${icon('cloud-rain', 16)}${ui.rainLabel(plan.rain)}</span>
      <div class="scale">0 ${colours.map((c) => `<i style="background:${c}"></i>`).join('')} ${YEARS}</div>
    </div>
    <p class="calendar-info"></p>
    <div class="month-nav" hidden>
      <button id="whole-year">${icon('arrow-left', 16)}${t('wholeYear')}</button>
      ${btn(t('prevMonth'), 'chevron-left', 'month-back', 18)}
      <strong></strong>
      ${btn(t('nextMonth'), 'chevron-right', 'month-forward', 18)}
    </div>
    <div id="weather-grid"></div>
    <div class="calendar-preview">
      <div class="day-preview">
        ${btn(t('prevDay'), 'chevron-left', 'day-back', 18)}
        <output id="day-count"></output>
        ${btn(t('nextDay'), 'chevron-right', 'day-forward', 18)}
        <button id="best-trip">${icon('rotate-ccw', 15)}${t('bestTrip')}</button>
      </div>
      <div class="trip-preview">
        <div><span>${t('tripScore')} · ${ui.targetLabel(plan)}</span>
          <strong id="trip-range"></strong> <b id="trip-score"></b>
        </div>
        <button class="primary" id="use-dates">${t('use')} ${icon('arrow-right', 16)}</button>
      </div>
    </div>
    ${months[1].length === 29 ? `<p class="source">${t('leapNote')}</p>` : ''}`

  const grid = $('#weather-grid', panel)
  const nav = $('.month-nav', panel)
  const monthBack = $('#month-back', nav)
  const monthForward = $('#month-forward', nav)
  const reset = $('#best-trip', panel)
  const cell = ({ start }) => $(`[data-start="${start}"]`, grid)

  function square(day, i) {
    const title = esc(label(day))
    return `<button data-start="${day.start}" tabindex="-1" aria-pressed="false"
      aria-label="${title}" title="${title}" style="background:${colours[day.dayWins]}"
      class="heat-cell ${day.dayWins >= 10 ? 'dark' : day.dayWins === 0 ? 'zero' : ''}">
      ${zoomed ? `<small>${i + 1}</small>` : ''}<span>${day.dayWins}</span></button>`
  }

  function paint() {
    const m = monthOf(selected.start)
    nav.hidden = !zoomed
    $('.calendar-info', panel).textContent = zoomed ? t('monthInfo') : t('bestInfo') + ' ' + t('zoomMonth')
    grid.classList.toggle('zoomed', zoomed)
    if (zoomed) {
      const first = months[m][0].start
      $('strong', nav).textContent = ui.heading.format(first)
      monthBack.disabled = m === 0
      monthForward.disabled = m === 11
      grid.innerHTML =
        ui.weekdays.map((d) => `<b>${d}</b>`).join('') +
        '<i></i>'.repeat((new Date(first).getUTCDay() + 6) % 7) +
        months[m].map(square).join('')
    } else {
      const ticks = Array.from(
        { length: 31 },
        (_, i) => `<span class="${i === 0 || (i + 1) % 5 === 0 ? 'tick' : ''}">${i + 1}</span>`
      )
      grid.innerHTML =
        `<div class="heat-row axis"><b>${year}</b>${ticks.join('')}</div>` +
        months
          .map(
            (month, i) => `<div class="heat-row">
          <button data-zoom="${i}" aria-label="${esc(ui.heading.format(month[0].start))}">
            ${ui.months[i]}${icon('chevron-right', 12)}
          </button>${month.map(square).join('')}</div>`
          )
          .join('')
    }
  }

  function select(day, zoom = zoomed, focus = false) {
    if (!day) return
    const redraw =
      !grid.firstChild || zoom !== zoomed || (zoom && monthOf(day.start) !== monthOf(selected.start))
    const old = cell(selected)
    if (old) {
      old.tabIndex = -1
      old.setAttribute('aria-pressed', 'false')
    }
    selected = day
    zoomed = zoom
    if (redraw) paint()
    const active = cell(day)
    active.tabIndex = 0
    active.setAttribute('aria-pressed', 'true')
    if (!zoomed) {
      $('.axis .marked', grid)?.classList.remove('marked')
      $('.axis', grid).children[new Date(day.start).getUTCDate()].classList.add('marked')
    }
    if (focus) active.focus({ preventScroll: redraw })
    // Keep the month controls in view when changing layouts on a short screen.
    if (redraw && focus) {
      const top = zoomed ? nav : grid
      const dialog = panel.closest('dialog')
      const bottom = $('.day-preview', panel).getBoundingClientRect().top
      if (grid.getBoundingClientRect().bottom > bottom || dialog.scrollTop) {
        dialog.scrollTop +=
          top.getBoundingClientRect().top - $('.modal-head', dialog).getBoundingClientRect().bottom
      }
    }
    $('#day-count', panel).innerHTML = `${fmt.format(day.start)} <span>${t('years', {
      n: day.dayWins,
    })}</span>`
    $('#day-back', panel).disabled = day === days[0]
    $('#day-forward', panel).disabled = day === days.at(-1)
    reset.disabled = day === best
    $('#trip-range', panel).textContent = dates({ ...plan, start: day.start })
    $('#trip-score', panel).textContent = day.score + '%'
  }

  function openMonth(m, focus) {
    const day = monthOf(selected.start) === m ? selected : [...months[m]].sort(compare)[0]
    select(day, true, focus)
  }

  grid.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.hasAttribute('data-zoom')) openMonth(+button.dataset.zoom, true)
    else select(days[dayIndex(+button.dataset.start)])
  }
  grid.onkeydown = (event) => {
    if (!event.target.matches('[data-start]')) return
    const direction = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!direction) return
    event.preventDefault()
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown'
    if (vertical && !zoomed) {
      const month = months[monthOf(selected.start) + direction]
      if (month)
        select(month[Math.min(new Date(selected.start).getUTCDate(), month.length) - 1], false, true)
    } else select(days[dayIndex(selected.start) + direction * (vertical ? 7 : 1)], zoomed, true)
  }
  $('#whole-year', nav).onclick = () => select(selected, false, true)
  monthBack.onclick = () => openMonth(monthOf(selected.start) - 1)
  monthForward.onclick = () => openMonth(monthOf(selected.start) + 1)
  $('#day-back', panel).onclick = () => select(days[dayIndex(selected.start) - 1])
  $('#day-forward', panel).onclick = () => select(days[dayIndex(selected.start) + 1])
  reset.onclick = () => select(best)
  $('#use-dates', panel).onclick = () => onChange({ ...plan, start: selected.start })
  select(best)
}
