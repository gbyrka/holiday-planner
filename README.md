# Holiday Replay

Explore potential trips to 332 destinations across 110 countries and territories using 20 historical samples for each travel date. The interface supports Polish, Czech, English, German, Italian and Spanish. The initial language follows the browser. Shared links can override it.

## Local preview

Serve the repository root over HTTP. For example, with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/). The site uses browser modules and fetches local assets. There is no build step or external runtime dependency.

## How it works

- Pick a date range of 1–31 days, daily high temperatures, a precipitation limit and the minimum number of qualifying days.
- Drag the calendar slider or use the week controls to replay another period. The default region is Europe. Switch regions on the map or search all destinations by name or country.
- Open a place to inspect individual historical days. Best dates compares every start date in the selected year and suggests the highest-scoring departure per month.
- The match percentage counts trips that met the criteria in 2006–2025. Ties use the total number of matching days, then alphabetical order. Local weather may vary considerably from the grid estimates.
- Favourites and the selected language use local storage. Calculations run on the device. Share links carry dates and preferences in the URL fragment. Sharing from a destination opens its details.

## Publishing

Serve the root as a static site. The canonical URL, Open Graph and Twitter image URLs in `index.html` assume `https://mod-it.games/holiday-planner/`. Change them together if the public base URL changes. The preview image is `assets/holiday-replay.jpg` (1200 × 630). Social crawlers need public access to both HTML and JPEG. No catalogue integration is required.

## Tests

With Node.js 24, run the data and scoring checks using `node tests/weather.test.mjs`.

Browser checks use Playwright 1.58.2 and headless Chromium and WebKit. Install Playwright in a development environment with its browser binaries, then run `node tests/browser.mjs`. Alternatively, set `PLAYWRIGHT_MODULE` to the absolute path of Playwright's `index.mjs`. The tests serve local files through request interception.

## Data and assets

The repository's MIT licence covers the application code. Third-party assets retain their own licences.

- [NASA POWER](https://power.larc.nasa.gov/) via NASA Langley Research Center and ASDC, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [method, processing and reproducible download](scripts/WEATHER.md).
- [Natural Earth](https://www.naturalearthdata.com/) public-domain geography. See [layers and projection](assets/map-sources.txt).
- Destination photographs from Wikimedia Commons. [Individual authors, source links and licences](data/credits.json) are also available in the interface. Images are converted to WebP and cropped for display in CSS. See [thumbnail download script](scripts/photos.py).
- [DM Sans](assets/dm-sans-license.txt) and [Fraunces](assets/fraunces-license.txt), locally hosted variable fonts from Fontsource. [Lucide](assets/lucide-license.txt) supplies the interface icons.
- The banner illustration and social preview were generated for this project.

