# Historical weather

The [NASA POWER Project](https://power.larc.nasa.gov/) at NASA Langley Research Center
provides these data through its [Daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/)
in collaboration with the [Atmospheric Science Data Center](https://power.larc.nasa.gov/docs/acknowledgements/).
[License information](https://registry.opendata.aws/nasa-power/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Holiday Planner selects 332 locations and repacks the POWER daily point series for
each into local binary files. We use maximum air temperature at 2 m
(`T2M_MAX`, °C) and corrected daily precipitation (`PRECTOTCORR`, mm/day),
in POWER local solar time. The [meteorological grid](https://power.larc.nasa.gov/docs/services/)
has 0.5° latitude by 0.625° longitude spacing. These estimates describe an area.
Temperature at a particular elevation, or rainfall on a particular beach,
can differ substantially. Island and regional names refer to a single
representative point listed in `data/places.json`.

Holiday Planner compares trips beginning in each year from 2006 through 2025, using
the same number of consecutive days. January 2026 supplies data for trips
that crossed the new year. In common years February 29 starts shift to
February 28. A day qualifies when the maximum temperature is within the
chosen range, inclusive, and precipitation is strictly below the selected
threshold. Historical counts are descriptive. Future conditions may differ.

## Rebuilding

From the repository root, with Python 3.10+ and curl installed, run

```sh
python3 scripts/weather.py
node --test tests/weather.test.mjs
```

The script caches original API responses in `~/.cache/holiday-planner`.
Use `--cache DIRECTORY` to change this path or start a fresh snapshot, and
`--offline` to rebuild from an existing cache without network requests.
The script verifies the coordinates, dates, units and values before
writing the result. NASA may revise the source after the initial download.
For comparison, here is the [Madrid series](https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,PRECTOTCORR&community=AG&longitude=-3.70&latitude=40.42&start=20060101&end=20260131&format=JSON).

## Storage

`data/weather-<region>.bin` contains 7,336 consecutive records per destination
in `data/places.json` order, filtered by region, from 2006-01-01 through 2026-01-31. Each
4-byte record has two little-endian 16-bit integers. The first is signed
temperature in hundredths of °C, the second is unsigned precipitation
in hundredths of mm. The rain code 65535 references `data/rain-extra.json`,
keyed by zero-based record number across all locations in the original index order. This preserves
the original precision even for extreme source outliers. The initial snapshot
has two such records, Cagliari on 2025-07-25 and Baku on 2022-06-13.
