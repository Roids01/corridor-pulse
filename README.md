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

## Economy simulator

`simulator/index.html` (at `/simulator/`) is **A Thousand Households**, an agent-based economy of 1,000 households, 50 firms, a bank, a government and a central bank. Choose **Chelsea & Boston, with map** to place them across the corridor's 13 neighbourhoods, with real median incomes, renter shares and starting rents. It runs entirely in the browser; saved economies are kept in the visitor's browser.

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

### Transit and the economy
In the Chelsea and Boston corridor, households only take jobs they can reach in about an hour by the Blue Line, Green Line E, Route 111, Silver Line 3, commuter rail or other buses. Long commutes lower productivity and lead people to quit, and movers prefer homes near their jobs. You can shut lines down (shuttle buses take over), try fare-free transit or bus lanes, and color the map by commute time. On the site, current MBTA service alerts appear under the map with a **Simulate this** button that applies the disruption to the model.

### Greater Boston: the 177 MBTA Communities
Pick **Greater Boston** in the simulator to run the economy across Boston and all 177 cities and towns covered by the MBTA Communities law. Each town starts from its real households, income, renter share and jobs; most households own a car, and the rest depend on the subway, commuter rail and buses. You can shut down the Red, Orange, Blue or Green Line, call a commuter rail strike, or turn on **Build under the MBTA Communities law** to see what new multifamily homes near transit do to rents. Data: MassGIS (via xixierin/mbta-typologies), Census ACS (via reframe-biker/mahousing), MAPC DataCommon (ES-202 jobs). Starting rents, car ownership and travel times are estimates.

### Industries, the harbor, and "What did it do?"
The simulator now has eight industries (health care, education, tech and finance, shops and restaurants, construction, manufacturing, maritime, and government and other services), each selling to households, the government and the rest of the world. Greater Boston runs with 4,000 households and the Chelsea & Boston corridor with 2,000. Maritime shocks (a nor'easter, a fishing collapse, an offshore wind port) and harbor ferries are included. After any shock, or while comparing two policies, **What did it do?** writes a plain-English report: what changed, which industries and places were hit, and why. Each effect is measured against the same economy without the shock and against a twin with different luck, and only changes both agree on are reported.

### Towns, climate, history and sharing
- **Logan Airport and tourism** is now its own industry, with a travel slump and a tourism boom.
- **Builders** put up homes where rents beat costs and zoning leaves room; the MBTA Communities law adds room near transit.
- **Town budgets** in Greater Boston: property tax under Proposition 2½ pays for schools and services, with an optional override policy. Good schools and job training raise skills.
- **Climate**: rising seas, coastal floods (a 100-year storm shock) and a seawall policy, with a flood-risk map layer.
- **Follow a family**: one household's 20-year story with its income and rent.
- **History check**: Greater Boston replayed from 2019 to 2024 with COVID-19, relief checks and the 2022 energy shock, compared with real unemployment and inflation.
- **Share**: a short code (or a link on this site) rebuilds exactly the same economy, same seed, same policies and shocks at the same moments.
- **Live data**: the hourly collector now also fetches Massachusetts unemployment and Boston-area prices from the BLS once a day; the simulator shows them with current storm warnings and offers to simulate the storm.
- **Guided tour** for first-time visitors.
