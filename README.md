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

`simulator/index.html` (at `/simulator/`) is **A Thousand Households**, an agent-based economy you can run for a simple textbook economy, the United States, Boston, Chelsea, the Chelsea–Boston corridor (13 neighborhoods) or Greater Boston (Boston and the 177 MBTA Communities). Thousands of households in nine industries live, work, commute, rent, age, move and vote with their feet; you can throw shocks at it, change policies, compare futures and ask **What did it do?** for a plain-English report. It runs entirely in the browser. On this site it also shows the street map, live MBTA vehicles and alerts, and the collector's latest weather warnings and economic numbers.

How it works, how to build and test it, and where every number comes from: [simulator/README.md](simulator/README.md).

## Chokepoint Watch

`shipping.html` watches the eleven sea passages that carry most of the world's oil, gas, grain and containers, and follows the chain to Chelsea Creek.

| Layer | Source | Refresh |
|---|---|---|
| Traffic at each chokepoint (ships a day vs. the 2023 average) | IMF PortWatch | hourly (PortWatch runs a few days behind) |
| Live ship positions near each chokepoint and in Boston Harbor | aisstream.io (needs a free key) | every 15 min |
| Brent, NY Harbor heating oil, Gulf Coast jet fuel, Henry Hub gas | U.S. EIA via FRED | hourly (data about a week behind) |
| Attacks, piracy and suspicious approaches | NGA anti-shipping activity messages | hourly |
| Shipping headlines, tagged by chokepoint | GDELT Project | hourly |
| Tropical storms | NOAA National Hurricane Center, NASA EONET | hourly |
| Gatun Lake level (Panama Canal water) | Panama Canal Authority | hourly |

The map's "typical flows" are drawn to scale with each route's usual volume; they aren't live. Each chokepoint has two labels: **traffic**, measured from PortWatch, and **risk**, a written note in `netlify/lib/shipping.mjs` (`CHOKEPOINTS`). Update the notes and `RISK_AS_OF` there when the picture changes.

The headline sentence, the ledger and the **Tour** are sorted with the most disrupted chokepoint first. **Tour** (or `shipping.html#tour`, handy for a Pi kiosk) glides from chokepoint to chokepoint every 12 seconds with a big caption. *Ships in view · 7 days* charts the live-ship samples per chokepoint, and *Boston Harbor right now* lists the ships between the Mystic, Chelsea Creek and the outer harbor.

The *From Hormuz to Chelsea Creek* panel follows a price move from a chokepoint to NY Harbor wholesale prices, the terminals on Chelsea Creek, home heating bills and Logan, plus the Everett LNG terminal. *Run it in A Thousand Households* opens the simulator with an energy shock (`/simulator/#shock=energy:1.00`), and the simulator's live box offers today's oil move as a shock too.

**In the game.** `simulator/src/live.js` reads `/api/pulse` and `/api/shipping` on this site and, on athousandhouseholds.com, from `https://roidswarroom.netlify.app` (both APIs send CORS headers for athousandhouseholds.com and .org only). With it, *Start from today's numbers* also starts with an energy shock when Brent is up 10% or more over 90 days, the live box shows oil prices and disrupted chokepoints, and a city manager may face **Heating bills come due** in winter while energy costs are high (worded with the real NY Harbor price when it's available).

**Collectors.** `netlify/functions/shipping-collect.mjs` (hourly at :47) saves blob `shipping`; `netlify/functions/ais-collect.mjs` (every 15 minutes) listens to aisstream.io for 18 seconds and saves `ais`, `ais-types` and `ais-history`. `netlify/functions/shipping.mjs` serves them at `/api/shipping`.

**Live ships setup.** Sign up at aisstream.io, create an API key, and add it in Netlify → Site configuration → Environment variables as `AISSTREAM_API_KEY`. Without it the rest of the page works and the live-ships layer stays empty. aisstream.io uses shore-based receivers, so ships far out at sea, and some Gulf waters, are thin or missing.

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
- ACLED conflict events (needs an ACLED account)
- Move AIS collection to the Raspberry Pi for a continuous stream instead of 15-minute samples
- Telegram alerts for severe weather, transit disruptions and big earthquakes

## Development

```sh
npm install          # @netlify/blobs for the functions
npm test             # collector and simulator tests
npm run build:sim    # rebuild simulator/index.html from simulator/src
```
