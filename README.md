# Corridor Pulse

A live command center for the Chelsea to Brigham Circle corridor, plus a global watch. Every panel pulls its own public source straight from the browser and refreshes on a timer, so there's no server to run.

## What's on screen

| Panel | Source | Refresh |
|---|---|---|
| Commute boards (Route 111, Blue Line, Green Line E) | MBTA V3 API | 30 s |
| MBTA service alerts | MBTA V3 API | 60 s |
| Weather, forecast and watches/warnings (Chelsea, Brigham Circle) | National Weather Service | 10 min |
| Air quality | Open-Meteo air quality API | 10 min |
| Earthquakes M4.5+ (24 h) | USGS | 15 min |
| Open natural events (wildfires, storms, volcanoes) | NASA EONET | 15 min |
| Conflict reporting (24 h headlines, 7-day volume) | GDELT Project | 15 min |
| Space weather (planetary K index) | NOAA SWPC | 15 min |

Conflict items are news headlines matched by GDELT, not verified events.

## Civic guide

`civic.html` is a plain-language guide to Chelsea government: who decides what, boards and commissions, the budget, Community Preservation, Open Meeting Law and public records rights, and access under the ADA. Every section cites its source. It's static: update the facts and the "Last checked" date by hand.

## Play it

The game is live at **https://athousandhouseholds.com** (athousandhouseholds.org forwards there). Netlify deploys it from the `game` folder.

## Economy simulator

`simulator/index.html` (at `/simulator/`) is **A Thousand Households**, an agent-based economy you can run for a simple textbook economy, the United States, Boston, Chelsea, the Chelsea–Boston corridor (13 neighbourhoods) or Greater Boston (Boston and the 177 MBTA Communities). Thousands of households in nine industries live, work, commute, rent, age, move and vote with their feet; you can throw shocks at it, change policies, compare futures and ask **What did it do?** for a plain-English report. It runs entirely in the browser. On this site it also shows the street map, live MBTA vehicles and alerts, and the collector's latest weather warnings and economic numbers.

How it works, how to build and test it, and where every number comes from: [simulator/README.md](simulator/README.md).

## Hourly collector

`netlify/functions/collect.mjs` runs every hour (at :17) on Netlify. It fetches MBTA alerts, NWS alerts, air quality, USGS earthquakes, the Kp index and GDELT conflict reporting, then saves:

- `latest`: the full snapshot, used by the conflict panel so browsers don't each have to ask GDELT
- `history`: one compact row per hour, kept for 31 days, used by the Trends panel

Both live in Netlify Blobs (store `pulse`). `netlify/functions/pulse.mjs` serves them at `/api/pulse?days=7`. Shared logic is in `netlify/lib/core.mjs`.

To run it right away instead of waiting for the hour: Netlify → **Logs → Functions → collect** (or the Functions list) and use **Run now** if your plan shows it, or just wait for :17.

Optional: add an `MBTA_API_KEY` environment variable in Netlify (Site configuration → Environment variables) for the collector.

## Settings

Edit `config.js` to change places, MBTA routes, the default stops, the conflict search terms, or refresh intervals. Stop and direction choices on the commute boards are remembered in each viewer's browser.

### MBTA key (optional)

The MBTA allows about 20 requests a minute without a key, which covers one person's screen. With several screens open, register a free key at the MBTA developer portal and put it in `config.js` as `apiKey`. The key is visible in the page; MBTA keys only raise rate limits, so that's normal.

## Deploy on Netlify

1. Netlify → **Add new project → Import an existing project → GitHub** → pick `corridor-pulse`.
2. Leave build settings blank and deploy. `netlify.toml` publishes the folder as-is.

## Run it on a Raspberry Pi screen

Open the Netlify address in Chromium in kiosk mode:

```
chromium-browser --kiosk --noerrdialogs --disable-infobars https://YOUR-SITE.netlify.app
```

## Roadmap

- Boston 311 trends by neighborhood (data collected daily by GitHub Actions)
- Bluebikes availability near your stops
- Door-to-door commute time vs. a typical day
- ACLED conflict events (needs an ACLED account) and shipping chokepoints
- Telegram alerts for severe weather, transit disruptions and big earthquakes

## Development

```sh
npm install          # @netlify/blobs for the functions
npm test             # collector and simulator tests
npm run build:sim    # rebuild simulator/index.html from simulator/src
```
