"""Rebuild the local thumbnails in assets/places/ from data/credits.json.

Requires Python 3, requests and ImageMagick 6. Run from any directory.
The photos carry their individual Commons licenses, not the code license.
The Commons-provided thumbnails are converted to WebP at original dimensions.
"""
import json
import re
import subprocess
import time
from pathlib import Path
from urllib.parse import urlparse

import requests

ROOT = Path(__file__).resolve().parents[1]
CREDITS = ROOT / 'data' / 'credits.json'
DEST = ROOT / 'assets' / 'places'
API = 'https://commons.wikimedia.org/w/api.php'
client = requests.Session()
client.headers['User-Agent'] = 'HolidayPlanner/1.0 (https://github.com/gbyrka/holiday-planner)'


def fetch(url, **params):
    for delay in (1, 4, 15, None):
        try:
            result = client.get(url, params=params, timeout=25)
            result.raise_for_status()
            return result
        except requests.RequestException as error:
            if delay is None or (error.response is not None and error.response.status_code == 404):
                raise
            if error.response is not None:
                delay = int(error.response.headers.get('Retry-After', delay))
            time.sleep(delay)


def image_info(titles):
    for offset in range(0, len(titles), 16):
        batch = titles[offset:offset+16]
        result = fetch(API, action='query', format='json', formatversion=2,
                       titles='|'.join('File:' + t for t in batch), prop='imageinfo',
                       iiprop='url|extmetadata', iiurlwidth=500, redirects=1,
                       iiextmetadatafilter='Artist|Attribution|LicenseShortName|LicenseUrl|Copyrighted')
        query = result.json()['query']
        pages = {p['title']: p for p in query['pages']}
        redirects = {r['from']: r['to'] for k in ('normalized', 'redirects') for r in query.get(k, [])}
        for title in batch:
            target = 'File:' + title
            while target in redirects:
                target = redirects.pop(target)
            page = pages.get(target, {})
            info = page.get('imageinfo', [None])[0]
            if info:
                yield title, info


def thumbnail(place, info):
    if not re.fullmatch(r'[a-z0-9-]+', place):
        raise ValueError(place)
    url = info['thumburl']
    if urlparse(url).hostname not in ('upload.wikimedia.org', 'thumb.wikimedia.org'):
        raise ValueError(url)
    image = fetch(url)
    if not image.headers.get('Content-Type', '').startswith('image/jpeg'):
        raise ValueError(url)
    dest = DEST / (place + '.webp')
    subprocess.run(['convert', 'jpg:-', '-strip', '-quality', '81', str(dest)],
                   input=image.content, check=True)
    time.sleep(0.13)


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    credits = json.loads(CREDITS.read_text(encoding='utf-8'))
    sources = {credit['title']: credit for credit in credits}
    if len(credits) != len(sources):
        raise ValueError('Duplicate photo credits')
    completed = set()
    for title, info in image_info(list(sources)):
        credit = sources[title]
        if (info['descriptionurl'] != credit['url'] or
                info['extmetadata']['LicenseShortName']['value'] != credit['license']):
            raise ValueError('Check updated Commons metadata: ' + title)
        thumbnail(credit['id'], info)
        completed.add(title)
    if len(completed) != len(sources):
        raise ValueError('Missing Commons images: ' + str(set(sources) - completed))


if __name__ == '__main__':
    main()
