import { $, $$, icon, btn, popup, dialog } from './ui.js'
import { DAY, clamp, end, monthOf, yearOf, rainOptions } from './weather.js'

function stepper(key, label, n, low, high, onChange, format = (v) => v) {
  const box = $('#' + key)
  box.innerHTML = `${btn(label + ' −', 'minus', key + 'Down', 18)}<output></output>${btn(
    label + ' +',
    'plus',
    key + 'Up',
    18
  )}`
  const down = $('#' + key + 'Down'),
    up = $('#' + key + 'Up')
  const output = $('output', box)
  function show() {
    down.disabled = n === low
    up.disabled = n === high
    output.textContent = format(n)
  }
  function change(delta) {
    n = clamp(n + delta, low, high)
    show()
    onChange(n)
  }
  down.onclick = () => change(-1)
  up.onclick = () => change(1)
  show()
  return (value, min = low, max = high) => {
    n = value
    low = min
    high = max
    show()
  }
}

function calendar(ui, draft) {
  const { t, heading, weekdays, dates } = ui
  const columns = matchMedia('(min-width: 700px)').matches ? 2 : 1
  let month = Date.UTC(yearOf(draft.start), monthOf(draft.start), 1)
  let pickingEnd = false
  const shift = (d) => Date.UTC(yearOf(month), monthOf(month) + d, 1)
  const el = $('#calendar')
  const duration = stepper('duration', t('duration'), draft.length, 1, 31, (n) => {
    draft.length = n
    pickingEnd = false
    paint()
  })
  function paint() {
    let html = ''
    for (let col = 0; col < columns; col++) {
      const first = shift(col)
      html += `<div class="month"><h3>${heading.format(first)}</h3><div class="days">${weekdays
        .map((d) => `<span>${d}</span>`)
        .join('')}`
      html += '<i></i>'.repeat((new Date(first).getUTCDay() + 6) % 7)
      for (let day = first; day < shift(col + 1); day += DAY) {
        const boundary = day === draft.start || day === end(draft)
        const inside = day >= draft.start && day <= end(draft)
        const state = boundary ? 'edge' : inside ? 'inside' : ''
        html += `<button data-date="${day}" class="${state}" aria-label="${ui.fmt.format(
          day
        )}" aria-pressed="${inside}" ${yearOf(day) > 2099 && !pickingEnd ? 'disabled' : ''}>${new Date(
          day
        ).getUTCDate()}</button>`
      }
      html += '</div></div>'
    }
    el.innerHTML = html
    $('#choice').textContent = dates(draft)
    $('#hint').textContent = t(pickingEnd ? 'finish' : 'start')
    $('#prev').disabled = yearOf(shift(-1)) < 2000
    $('#next').disabled = yearOf(shift(1)) > 2099 && !pickingEnd
    duration(draft.length)
  }
  el.onclick = (e) => {
    const day = Number(e.target.dataset.date)
    if (!day) return
    const diff = (day - draft.start) / DAY
    if (pickingEnd && diff >= 0 && diff < 31) {
      draft.length = diff + 1
      pickingEnd = false
    } else if (yearOf(day) < 2100) {
      draft.start = day
      draft.length = 1
      pickingEnd = true
    }
    paint()
    $(`[data-date="${day}"]`, el)?.focus({ preventScroll: true })
  }
  $('#prev').onclick = () => {
    month = shift(-1)
    paint()
  }
  $('#next').onclick = () => {
    month = shift(1)
    paint()
  }
  paint()
}

export function edit(field, ui, plan, commit) {
  const { t } = ui
  const draft = { ...plan }
  let content = ''
  if (field === 'dates') {
    content = `<div id="hint" aria-live="polite"></div><strong id="choice"></strong>
      <div class="calendar-box">${btn(t('prevMonth'), 'chevron-left', 'prev')}${btn(
      t('nextMonth'),
      'chevron-right',
      'next'
    )}
      <div id="calendar"></div></div>
      <div class="duration-line"><b>${t('duration')}</b><div id="duration" class="stepper"></div></div>`
  } else {
    content = `<p>${t(field + 'Info')}</p>`
    if (field === 'temp') {
      content += `<div class="step-pair"><div id="minimum" class="stepper"></div> – <div id="maximum" class="stepper"></div></div>
        <div class="dual"><div></div>${['min', 'max']
          .map(
            (name) =>
              `<input type="range" min="-30" max="55" step="1" id="${name}" aria-label="${name} °C">`
          )
          .join('')}</div>
        <div class="extremes"><span>−30 °C</span><span>55 °C</span></div>
        <div class="presets">${[
          [15, 23],
          [20, 27],
          [24, 30],
          [25, 35],
        ]
          .map(([lo, hi]) => `<button data-preset="${lo},${hi}">${lo}–${hi} °C</button>`)
          .join('')}</div>`
    } else if (field === 'rain') {
      content += `<div class="presets rain-options">${rainOptions
        .map(
          (r) => `<button data-rain="${r}" aria-pressed="${r === draft.rain}">${ui.rainLabel(r)}</button>`
        )
        .join('')}</div>`
    } else {
      content += `<div class="stepper" id="target"></div><input type="range" min="1" max="${
        draft.length
      }" id="goal" value="${draft.target}" aria-label="${t('good')}" ${
        draft.length === 1 ? 'disabled' : ''
      }>`
    }
  }
  popup(
    field,
    t(field),
    content + `<button id="apply" class="primary">${icon('check', 18)} ${t('apply')}</button>`,
    t
  )
  if (field === 'dates') calendar(ui, draft)
  if (field === 'rain') {
    $$('[data-rain]').forEach(
      (b) =>
        (b.onclick = () => {
          draft.rain = Number(b.dataset.rain)
          $$('[data-rain]').forEach((el) => el.setAttribute('aria-pressed', el === b))
        })
    )
  }
  if (field === 'good') {
    const goal = $('#goal')
    function set(n) {
      draft.target = n
      goal.value = n
      render(n)
    }
    const render = stepper('target', t('good'), draft.target, 1, draft.length, set, (n) =>
      ui.targetLabel({ ...draft, target: n })
    )
    goal.oninput = () => set(+goal.value)
  }
  if (field === 'temp') {
    const min = $('#min'),
      max = $('#max')
    const lo = stepper(
      'minimum',
      'Min °C',
      draft.min,
      -30,
      54,
      (n) => set(n, draft.max),
      (n) => n + '°'
    )
    const hi = stepper(
      'maximum',
      'Max °C',
      draft.max,
      -29,
      55,
      (n) => set(draft.min, n),
      (n) => n + '°'
    )
    function set(a, b) {
      draft.min = a
      draft.max = b
      lo(a, -30, b - 1)
      hi(b, a + 1, 55)
      min.value = a
      max.value = b
      $('.dual div').style.cssText = `left:${((a + 30) / 85) * 100}%;right:${((55 - b) / 85) * 100}%`
      for (const p of $$('[data-preset]'))
        p.setAttribute('aria-pressed', p.dataset.preset === [a, b].join(','))
    }
    min.oninput = () => set(Math.min(+min.value, draft.max - 1), draft.max)
    max.oninput = () => set(draft.min, Math.max(+max.value, draft.min + 1))
    for (const b of $$('[data-preset]')) b.onclick = () => set(...b.dataset.preset.split(',').map(Number))
    set(draft.min, draft.max)
  }
  $('#apply').onclick = () => {
    if (draft.length !== plan.length)
      draft.target = clamp(Math.round((plan.target * draft.length) / plan.length), 1, draft.length)
    dialog.close()
    commit(draft)
  }
}
