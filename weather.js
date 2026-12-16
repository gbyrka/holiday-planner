// Calendar days are always UTC, independent of the browser's time zone.
export const DAY = 86400000
export const ORIGIN = Date.UTC(2006, 0, 1)
export const DAYS = (Date.UTC(2026, 1, 1) - ORIGIN) / DAY
export const YEARS = 20
export const iso = (date) => new Date(date).toISOString().slice(0, 10)
export const yearOf = (date) => new Date(date).getUTCFullYear()
export const monthOf = (date) => new Date(date).getUTCMonth()
export const end = (plan) => plan.start + DAY * (plan.length - 1)
export const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
export const rainOptions = [0.1, 1, 3, 5, 10, 20, Infinity]

export function defaults(now = new Date()) {
  const year = now.getFullYear() + Number(now.getMonth() > 8 || (now.getMonth() === 8 && now.getDate() > 1))
  return { start: Date.UTC(year, 8, 1), length: 7, min: 24, max: 30, rain: 1, target: 5 }
}

export function parsePlan(value) {
  const plan = defaults()
  if (!value) return plan
  const [stamp, ...fields] = value.split(',')
  const start = Date.parse(stamp)
  const [length, min, max, rain, target] = fields.map(Number)
  if (
    Number.isFinite(start) &&
    iso(start) === stamp &&
    yearOf(start) >= 2000 &&
    yearOf(start) < 2100 &&
    [length, min, max, target].every(Number.isInteger) &&
    length >= 1 &&
    length <= 31 &&
    min >= -30 &&
    min < max &&
    max <= 55 &&
    rainOptions.includes(rain) &&
    target >= 1 &&
    target <= length
  ) {
    return { start, length, min, max, rain, target }
  }
  return plan
}

export const encodePlan = (p) => [iso(p.start), p.length, p.min, p.max, p.rain, p.target].join(',')

// Compare the same starting month and day and exactly the same number of
// consecutive days. A Feb 29 departure falls on Feb 28 in common years.
export function startsFor(date) {
  const month = monthOf(date)
  const day = new Date(date).getUTCDate()
  return Array.from({ length: YEARS }, (_, i) => {
    const year = 2006 + i
    const d = month === 1 && day === 29 && year % 4 !== 0 ? 28 : day
    return (Date.UTC(year, month, d) - ORIGIN) / DAY
  })
}

export function createWeather(buffer, count, overflow) {
  if (buffer.byteLength !== count * DAYS * 4) throw Error('Weather file does not match the location index')
  const view = new DataView(buffer)
  const temp = (index) => view.getInt16(index * 4, true)
  const rain = (index) => {
    const raw = view.getUint16(index * 4 + 2, true)
    return raw === 65535 ? overflow[index] : raw
  }

  function replay(index, plan, withDays = false, starts = startsFor(plan.start)) {
    let wins = 0,
      matches = 0,
      totalTemp = 0,
      totalRain = 0
    const history = []
    const { length, min, max, target } = plan
    for (const offset of starts) {
      let good = 0
      const days = withDays ? [] : null
      for (let j = 0; j < length; j++) {
        const pos = index * DAYS + offset + j
        const t = temp(pos)
        const r = rain(pos)
        const ok = t >= min * 100 && t <= max * 100 && r < plan.rain * 100
        good += Number(ok)
        totalTemp += t
        totalRain += r
        if (withDays) days.push({ date: ORIGIN + (offset + j) * DAY, t: t / 100, r: r / 100, ok })
      }
      if (good >= target) wins++
      matches += good
      if (withDays) history.push({ days, good })
    }
    const n = YEARS * length
    return {
      wins,
      matches,
      score: wins * (100 / YEARS),
      avgTemp: totalTemp / (100 * n),
      avgRain: totalRain / (100 * n),
      history,
    }
  }

  function bestDates(index, plan) {
    const year = yearOf(plan.start)
    const months = Array.from({ length: 12 }, () => [])
    const singleDay = { ...plan, length: 1, target: 1 }
    let best
    for (let start = Date.UTC(year, 0, 1); yearOf(start) === year; start += DAY) {
      // Both comparisons use the same historical dates, including the Feb 29 fallback.
      const offsets = startsFor(start)
      const { wins, matches, score } = replay(index, plan, false, offsets)
      const dayWins = plan.length === 1 ? wins : replay(index, singleDay, false, offsets).wins
      const entry = { start, dayWins, wins, matches, score }
      months[monthOf(start)].push(entry)
      if (!best || compare(entry, best) < 0) best = entry
    }
    return { months, best }
  }

  return { replay, bestDates }
}
export const compare = (a, b) => b.wins - a.wins || b.matches - a.matches
