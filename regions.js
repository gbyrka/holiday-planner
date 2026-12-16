import { DAYS, createWeather } from './weather.js?v=planner2'

// Only request the regions that contain visible matches. Indices in the
// unfiltered catalogue stay stable, including for the rainfall overflow table.
export function regionalData(places, extra, get) {
  const size = DAYS * 4
  const buffer = new Uint8Array(places.length * size)
  const weather = createWeather(buffer.buffer, places.length, extra)
  const ready = new Set()
  const pending = new Map()

  async function load(region) {
    const group = places.filter((p) => p.region === region)
    const raw = await get('weather-' + region + '.bin', 'arrayBuffer')
    if (raw.byteLength !== group.length * size) throw Error('Wrong file size for ' + region)
    group.forEach((place, i) => {
      buffer.set(new Uint8Array(raw, i * size, size), place.index * size)
    })
    ready.add(region)
  }

  function ensure(region) {
    if (!pending.has(region))
      pending.set(
        region,
        load(region).finally(() => pending.delete(region))
      )
    return pending.get(region)
  }

  return {
    ...weather,
    ready: (region) => ready.has(region),
    ensure,
  }
}
