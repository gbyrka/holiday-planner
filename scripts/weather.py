"""Rebuild data/weather.bin from NASA POWER daily point responses. Python 3.10+ and curl."""
import argparse
import hashlib
import json
import struct
import subprocess
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
START, END = date(2006, 1, 1), date(2026, 1, 31)
DAYS = [(START + timedelta(days=i)).strftime('%Y%m%d')
        for i in range((END - START).days + 1)]
URL = ('https://power.larc.nasa.gov/api/temporal/daily/point'
       '?parameters=T2M_MAX,PRECTOTCORR&community=AG&longitude={lon:.2f}&latitude={lat:.2f}'
       f'&start={DAYS[0]}&end={DAYS[-1]}&format=JSON')
START_LOCK = threading.Lock()
NEXT_START = 0


def pack(raw, place):
    response = json.loads(raw)
    header = response['header']
    lon, lat = response['geometry']['coordinates'][:2]
    if (header['start'] != DAYS[0] or header['end'] != DAYS[-1] or
            header['time_standard'] != 'LST' or
            abs(lon - place['lon']) > .001 or abs(lat - place['lat']) > .001):
        raise ValueError(f'Unexpected NASA response for {place["id"]}')
    data = response['properties']['parameter']
    temperatures, rain = data['T2M_MAX'], data['PRECTOTCORR']
    if (response['parameters']['T2M_MAX']['units'] != 'C' or
            response['parameters']['PRECTOTCORR']['units'] != 'mm/day'):
        raise ValueError('Unexpected units')
    buf = bytearray()
    overflow = {}
    for i, day in enumerate(DAYS):
        t, r = temperatures[day], rain[day]
        if not (-100 <= t <= 80 and 0 <= r):
            raise ValueError(f'Incomplete or out-of-range data for {place["id"]} {day}: {t}, {r}')
        amount = round(r * 100)
        if amount >= 65535:
            overflow[i] = amount
        buf.extend(struct.pack('<hH', round(t * 100), min(65535, amount)))
    return buf, overflow


def get(place, cache, offline):
    global NEXT_START
    url = URL.format(**place)
    path = cache / (hashlib.sha256(url.encode()).hexdigest() + '.json')
    if path.exists():
        return pack(path.read_bytes(), place)
    if offline:
        raise FileNotFoundError(f'Uncached data for {place["id"]}')
    for attempt in range(5):
        with START_LOCK:
            time.sleep(max(0, NEXT_START - time.monotonic()))
            NEXT_START = time.monotonic() + 0.65
        try:
            raw = subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                           '--max-time', '60', url])
            buf = pack(raw, place)
        except (subprocess.CalledProcessError, KeyError, json.JSONDecodeError) as error:
            if attempt == 4:
                raise
            delay = 10 * 2 ** attempt
            print(f'{place["id"]}: {error}. Retrying in {delay}s', flush=True)
            with START_LOCK:
                NEXT_START = max(NEXT_START, time.monotonic() + delay)
        else:
            path.write_bytes(raw)
            print(f'Cached {place["id"]}', flush=True)
            return buf


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=Path.home() / '.cache/holiday-planner')
    parser.add_argument('--offline', action='store_true', help='Only read cached responses')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    places = json.loads((ROOT / 'data/places.json').read_text(encoding='utf-8'))
    if len(set(p['id'] for p in places)) != len(places):
        raise ValueError('Duplicate place id')
    # MERRA-2 meteorological grid has 0.5° latitude × 0.625° longitude spacing.
    cells = {(round(p['lat'] / .5), round(p['lon'] / .625)) for p in places}
    if len(cells) != len(places):
        raise ValueError('Multiple points in the same grid cell')
    overflow = {}
    output = bytearray()
    with ThreadPoolExecutor(max_workers=3) as pool:
        for i, (buf, extra) in enumerate(pool.map(lambda p: get(p, args.cache, args.offline), places)):
            output.extend(buf)
            for day, amount in extra.items():
                overflow[i * len(DAYS) + day] = amount
    (ROOT / 'data/rain-extra.json').write_text(json.dumps(overflow) + '\n', encoding='utf-8')
    for region in sorted(set(p["region"] for p in places)):
        target = ROOT / 'data' / f'weather-{region}.bin'
        size = len(DAYS) * 4
        data = b''.join(output[i*size:(i+1)*size] for i, p in enumerate(places)
                        if p['region'] == region)
        target.with_suffix('.part').write_bytes(data)
        target.with_suffix('.part').replace(target)
    print(f'{len(places)} places, {len(DAYS)} days each, {len(output)} bytes, SHA-256 {hashlib.sha256(output).hexdigest()}')


if __name__ == '__main__':
    main()
