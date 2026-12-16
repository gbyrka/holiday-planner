import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  DAY,
  DAYS,
  ORIGIN,
  YEARS,
  startsFor,
  createWeather,
  compare,
  iso,
  parsePlan,
  defaults,
  encodePlan,
} from '../weather.js'

const read = (file) => readFileSync(new URL('../data/' + file, import.meta.url))
const places = JSON.parse(read('places.json'))
const extra = JSON.parse(read('rain-extra.json'))
const regions = [...new Set(places.map((p) => p.region))]
const files = Object.fromEntries(regions.map((id) => [id, read(`weather-${id}.bin`)]))
const offsets = Object.fromEntries(regions.map((id) => [id, 0]))
const bytes = Buffer.concat(
  places.map((p) => {
    const pos = offsets[p.region]
    offsets[p.region] += DAYS * 4
    return files[p.region].subarray(pos, offsets[p.region])
  })
)
for (const id of regions) assert.equal(offsets[id], files[id].length)
const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
const { replay, bestDates } = createWeather(buffer, places.length, extra)
const madrid = places.findIndex((p) => p.id === 'madrid')

test('each location has a unique ID and valid coordinates', () => {
  assert.equal(new Set(places.map((p) => p.id)).size, places.length)
  assert.deepEqual(new Set(places.map((p) => p.region)), new Set(['EU', 'AF', 'AS', 'NA', 'SA', 'OC']))
  for (const p of places) {
    assert.match(p.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.match(p.country, /^[A-Z]{2}$/)
    assert.ok(p.name && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180)
  }
})

test('all daily data are present and overflow values are accounted for', () => {
  assert.equal(DAYS, 7336)
  assert.equal(bytes.length, places.length * DAYS * 4)
  assert.throws(() => createWeather(buffer, places.length + 1, extra))
  let found = 0
  for (let i = 0; i < bytes.length; i += 4) {
    const t = bytes.readInt16LE(i)
    assert.ok(t >= -10000 && t <= 8000)
    if (bytes.readUInt16LE(i + 2) === 65535) {
      const r = extra[i / 4]
      assert.ok(Number.isInteger(r) && r >= 65535)
      ++found
    }
  }
  assert.equal(found, Object.keys(extra).length)
})

test('Madrid reproduces NASA POWER historical September counts', () => {
  const wins = [8, 15, 22].map((d) => {
    const plan = { start: Date.UTC(2027, 8, d), length: 7, min: 22, max: 28, rain: 1, target: 5 }
    const result = replay(madrid, plan, true)
    assert.equal(result.history.length, YEARS)
    assert.equal(result.wins, result.history.filter((y) => y.good >= 5).length)
    assert.equal(result.matches, result.history.flatMap((y) => y.days).filter((d) => d.ok).length)
    assert.equal(result.score, result.wins * 5)
    assert.equal(result.wins, replay(madrid, plan).wins)
    return result.wins
  })
  assert.deepEqual(wins, [0, 3, 8])
})

test('a leap-day trip starts on Feb 28 in non-leap years, always keeping its duration', () => {
  const plan = parsePlan('2028-02-29,2,0,20,1,1')
  const history = replay(madrid, plan, true).history
  const days = (i) => history[i].days.map((d) => iso(d.date))
  assert.deepEqual(days(2), ['2008-02-29', '2008-03-01'])
  assert.deepEqual(days(3), ['2009-02-28', '2009-03-01'])
  assert.equal(history[2].days[0].t, 17.33)
  assert.equal(history[3].days[0].t, 12.67)
  const starts = startsFor(plan.start).map((offset) => iso(ORIGIN + DAY * offset))
  assert.equal(starts.filter((d) => d.endsWith('-02-29')).length, 5)
})

test('December trips use real January data through 2026 even for the final place', () => {
  const plan = parsePlan('2027-12-31,31,-30,55,Infinity,1')
  const last = replay(madrid, plan, true).history.at(-1).days
  assert.deepEqual(last.at(-1), { date: Date.UTC(2026, 0, 30), t: 8.53, r: 3.65, ok: true })
  assert.equal(replay(places.length - 1, plan, true).history.at(-1).days.length, 31)
})

test('overflow rainfall is preserved without clamping', () => {
  const cagliari = places.findIndex((p) => p.id === 'cagliari')
  const plan = parsePlan('2027-07-25,1,20,30,20,1')
  const day = replay(cagliari, plan, true).history.at(-1).days[0]
  assert.equal(day.r, 737.01)
  assert.equal(day.ok, false)
  assert.equal(replay(cagliari, { ...plan, rain: Infinity }, true).history.at(-1).days[0].ok, true)
})

test('temperature bounds are inclusive, rain threshold is exclusive', () => {
  const sample = new ArrayBuffer(DAYS * 4)
  const view = new DataView(sample)
  for (const offset of startsFor(Date.UTC(2027, 0, 1))) {
    for (const [i, t] of [2200, 2800, 2500].entries()) {
      view.setInt16((offset + i) * 4, t, true)
      view.setUint16((offset + i) * 4 + 2, i === 2 ? 100 : 99, true)
    }
  }
  const plan = parsePlan('2027-01-01,3,22,28,1,2')
  const result = createWeather(sample, 1, {}).replay(0, plan, true)
  assert.equal(result.wins, YEARS)
  assert.deepEqual(
    result.history[0].days.map((d) => d.ok),
    [true, true, false]
  )
})

test('shared plans round-trip and impossible dates fall back to defaults', () => {
  const serialized = '2028-02-29,10,19,30,Infinity,7'
  assert.equal(encodePlan(parsePlan(serialized)), serialized)
  for (const value of [
    '2027-02-29,7,0,20,1,1',
    '2027-01-01,0,0,20,1,1',
    '2027-01-01,7,0,20,1,8',
    '2027-01-01,7,21,20,1,2',
    'invalid',
  ]) {
    assert.deepEqual(parsePlan(value), defaults())
  }
})

test('calendar covers every valid date and ranks full trips, including leap day and December starts', () => {
  for (const year of [2027, 2028]) {
    const plan = parsePlan(`${year}-09-01,31,22,28,1,10`)
    const { months, best } = bestDates(madrid, plan)
    assert.deepEqual(
      months.map((m) => m.length),
      [31, year === 2028 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    )
    months.forEach((month, m) => {
      month.forEach(({ start, dayWins, wins, matches, score }, i) => {
        assert.equal(start, Date.UTC(year, m, i + 1))
        const trip = replay(madrid, { ...plan, start }, true)
        assert.equal(dayWins, trip.history.filter(({ days }) => days[0].ok).length)
        assert.equal(wins, trip.wins)
        assert.equal(matches, trip.matches)
        assert.equal(score, trip.score)
      })
    })
    assert.deepEqual(best, months.flat().sort(compare)[0])
  }
})

test('daily counts are independent of trip length and target, with ties going to the earliest start', () => {
  const sample = new ArrayBuffer(DAYS * 4)
  const view = new DataView(sample)
  // Only Jan 3 qualifies, so Jan 2 and Jan 3 tie for the most matches on two-day trips.
  for (const offset of startsFor(Date.UTC(2027, 0, 3))) view.setInt16(offset * 4, 2500, true)
  const weather = createWeather(sample, 1, {})
  const plan = parsePlan('2027-09-01,1,22,28,1,1')
  const single = weather.bestDates(0, plan)
  const pair = weather.bestDates(0, { ...plan, length: 2, target: 2 })
  const counts = (calendar) => calendar.months.flat().map((d) => d.dayWins)
  assert.deepEqual(counts(single), counts(pair))
  assert.equal(single.best.start, Date.UTC(2027, 0, 3))
  assert.equal(pair.months[0][2].dayWins, YEARS)
  assert.equal(pair.months[0][2].wins, 0)
  assert.equal(pair.best.start, Date.UTC(2027, 0, 2))
})

test('each location has a downloadable local WebP and a photo credit', () => {
  const photos = JSON.parse(read('credits.json'))
  const credits = new Map(photos.map((p) => [p.id, p]))
  assert.equal(credits.size, places.length)
  for (const place of places) {
    const photo = credits.get(place.id)
    assert.ok(photo.title && photo.author && photo.license)
    assert.equal(new URL(photo.url).hostname, 'commons.wikimedia.org')
    assert.ok(!photo.licenseUrl || /^https?:/.test(photo.licenseUrl))
    const image = readFileSync(new URL('../assets/places/' + place.id + '.webp', import.meta.url))
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
  }
})

test('regional downloads reproduce the complete data, even concurrently', async () => {
  const { regionalData } = await import('../regions.js')
  const seen = new Set()
  const catalogue = places.map((p, index) => ({ ...p, index }))
  const local = regionalData(catalogue, extra, async (file) => {
    assert.ok(!seen.has(file))
    seen.add(file)
    const b = read(file)
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
  })
  await Promise.all([...regions, ...regions].map(local.ensure))
  assert.equal(seen.size, 6)
  const plan = parsePlan('2027-07-14,21,12,35,3,14')
  for (const p of catalogue) assert.deepEqual(local.replay(p.index, plan), replay(p.index, plan))
})

test('social image metadata is present in static HTML and points to the local JPEG', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const base = html.match(/<link rel="canonical" href="([^"]+)"/)[1]
  assert.ok(base.startsWith('https://'))
  const imageURL = new URL('assets/holiday-planner.jpg', base).href
  for (const key of ['og:image', 'og:image:secure_url', 'twitter:image'])
    assert.ok(html.includes('="' + key + '" content="' + imageURL + '"'))
  const image = readFileSync(new URL('../assets/holiday-planner.jpg', import.meta.url))
  const frame = image.indexOf(Buffer.from([0xff, 0xc0]))
  assert.ok(frame >= 0)
  assert.equal(image.readUInt16BE(frame + 5), 630)
  assert.equal(image.readUInt16BE(frame + 7), 1200)
})
