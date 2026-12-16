import { $, $$, icon, esc, btn, tone, picture, credit, popup } from './ui.js'
import { compare, yearOf } from './weather.js'

export function detail({ place: p, plan, ui, weather, heart, toggleSave, share, onChange, onClose }) {
  const { t, dates, number, decimal, fmt } = ui
  const { history } = weather.replay(p.index, plan, true)
  const best = weather.bestDates(p.index, plan)
  const top = [...best].sort(compare)[0]
  const dailyLabel = (d) =>
    `${fmt.format(d.date)} · ${decimal(d.t)} °C · ${decimal(d.r)} mm · ${t(d.ok ? 'yes' : 'no')}`
  popup(
    'detail',
    esc(p.name),
    `
    <div class="detail-body">
      <div class="postcard">
        <img src="${picture(p)}" alt="">
        <div class="postcard-info">
          <div class="nation">${icon('map-pin', 16)}${esc(p.nation)}</div>
          <strong>${dates(plan)}</strong>
          <span>${ui.tempLabel(plan)} · ${ui.rainLabel(plan.rain)}</span>
          <span>${ui.targetLabel(plan)}</span>
        </div>
      </div>
      <div class="stats">
        <span class="${tone(p.score)}"><strong>${p.score}%</strong>${t('years', { n: p.wins })}</span>
        <span><strong>${number(p.avgTemp)} °C</strong>${t('avgTemp')}</span>
        <span><strong>${number(p.avgRain)} mm</strong>${t('avgRain')}</span>
      </div>
      <div class="detail-tabs">
        <button data-panel="history" aria-pressed="true">${icon('calendar-days', 17)}${t(
      'history'
    )}</button>
        <button data-panel="best" aria-pressed="false">${icon('chart-no-axes-column', 17)}${t(
      'best'
    )}</button>
      </div>
      <div id="history-panel">
        <div class="key"><span class="ok"></span>${t('yes')} <span></span>${t('no')}</div>
        <div id="inspect" role="status">${t('inspect')}</div>
        <div class="historical" style="--count:${plan.length}">
          ${history
            .reverse()
            .map(
              ({ days, good }, i) => `
            <div class="year-row ${good >= plan.target ? 'pass' : ''}">
              <b>${yearOf(days[0].date)}</b>
              <div class="squares">${days
                .map(
                  (d, j) =>
                    `<button class="day ${d.ok ? 'ok' : ''}" aria-label="${dailyLabel(d)}" tabindex="${
                      i === 0 && j === 0 ? 0 : -1
                    }" data-detail="${i},${j}"></button>`
                )
                .join('')}</div>
              <span>${good}/${plan.length} ${good >= plan.target ? icon('check', 16) : ''}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>
      <div id="best-panel" hidden>
        <p>${t('bestInfo')}</p>
        <div class="suggestion">
          <span><strong>${dates({ ...plan, start: top.start })}</strong> · ${top.score}%</span>
          <button class="primary" data-pick="${top.start}">${t('use')} ${icon('arrow-right', 16)}</button>
        </div>
        ${best
          .map(
            (result, i) => `
          <button class="month-option ${tone(result.score)}" data-pick="${result.start}">
            <b>${ui.months[i]}</b><span>${dates({ ...plan, start: result.start }, false)}</span>
            <i><i style="width:${result.score}%"></i></i><strong>${result.score}%</strong>${icon(
              'chevron-right',
              16
            )}
          </button>`
          )
          .join('')}
      </div>
      <p class="source">${t('disclaimer')} · NASA POWER · 2006–2025</p>
      ${p.photo ? `<p class="source">${icon('camera', 14)} ${credit(p.photo)}</p>` : ''}
    </div>`,
    t,
    onClose
  )
  $('.detail .modal-head').insertAdjacentHTML(
    'beforeend',
    heart(p) + btn(t('share'), 'share-2', 'share-detail', 18)
  )
  $('.detail .heart').onclick = () => toggleSave(p.id)
  $('#share-detail').onclick = () => share(p)
  for (const b of $$('[data-panel]'))
    b.onclick = () => {
      for (const tab of $$('[data-panel]')) tab.setAttribute('aria-pressed', tab === b)
      $('#history-panel').hidden = b.dataset.panel !== 'history'
      $('#best-panel').hidden = b.dataset.panel !== 'best'
    }
  for (const b of $$('[data-pick]')) b.onclick = () => onChange({ ...plan, start: +b.dataset.pick })
  function inspect(e) {
    const cell = e.target.closest('[data-detail]')
    if (!cell) return
    const [row, i] = cell.dataset.detail.split(',').map(Number)
    const day = history[row].days[i]
    $('.day.selected')?.classList.remove('selected')
    cell.classList.add('selected')
    $('#inspect').textContent = dailyLabel(day)
  }
  const grid = $('.historical')
  grid.onkeydown = (e) => {
    const cell = e.target.closest('[data-detail]')
    if (!cell) return
    const [row, col] = cell.dataset.detail.split(',').map(Number)
    const direction = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
    if (!direction) return
    e.preventDefault()
    const next = $(`[data-detail="${row + direction[0]},${col + direction[1]}"]`, grid)
    if (next) next.focus()
  }
  grid.onclick = inspect
  grid.onpointerover = inspect
  grid.onfocusin = (e) => {
    const previous = $('[tabindex="0"]', grid)
    if (previous) previous.tabIndex = -1
    e.target.tabIndex = 0
    inspect(e)
  }
}
