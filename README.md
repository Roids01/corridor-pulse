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
