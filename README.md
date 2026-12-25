# Corridor Pulse

A live command center for the Chelsea to Brigham Circle corridor, plus a global watch. Every panel pulls its own public source straight from the browser and refreshes on a timer, so there's no server to run.

## Netlify credits (keeping it running)

Netlify bills in credits. As of November 2026: the Free plan has 300 a month and pauses every project when they run out; Personal ($9/month) has 1,000. Each **production deploy costs 15 credits**, function run time costs 10 credits per GB-hour, bandwidth 20 per GB, and web requests 2 per 10,000. Deploy previews are free. To stay inside a budget:
- **Deploys:** pushes that change nothing a site serves are skipped (the `ignore` lines in `netlify.toml` and `game/netlify.toml`), and the game site deploys only when `game/` changes. A simulator merge deploys the game site alone; the copy at `/simulator/` on Corridor Pulse catches up with that site's next deploy (to update it sooner, use Trigger deploy in Netlify). Merge several pull requests at once where possible: each merge to main is a deploy.
- **Collectors:** the 10- and 15-minute collectors now run every 20 or 30 minutes. That is about 250 credits a month of function time (the ship sampler is the biggest, about 80; running the ship stream on the Raspberry Pi makes it stand aside).
- **API answers are cached at Netlify's edge** (`Netlify-CDN-Cache-Control: durable`, for as long as each answer's `max-age`). Many visitors, tabs and wall screens polling the same address run the function about once per period instead of once per request. Usage counts go in one beacon per page view.
- **Rough monthly total:** about 250 for functions, 15 per deploy, plus a little for traffic. That is too much for Free and comfortable on Personal.

## The Chelsea Twin: live buses, and City Hall on real streets (December 24)

`game/twin/` is a copy of the **Chelsea Twin** from the ai_ops repository: a map of the real Chelsea where about 40,000 made-up residents, matched to the census, live through a simulated weekday.

- **Live bus map** (in the menu under Chelsea, `/game/twin/#live`). Real MBTA buses beside the ones the weekday timetable expects right now, by route, with a note when buses are bunched or service is thin. Positions come straight from the MBTA in the visitor's browser every 15 seconds, only while they're on screen. No key is needed and none of our functions run.
- **Your streets** (on City Hall's Desk in A Thousand Households, today's Chelsea). Bus lanes, extra or cut bus service, a fare-free route, buildings you approved and the public works score show up on the real map, and the twin runs a day with them. The results come back to the Desk. They don't feed into the game's economy.
- **To update the copy:** clone ai_ops next to this repository, then run `node tools/sync-twin.mjs`. Never edit `game/twin/` by hand; `version.json` there names the commit it came from.

## Simulator: 20-year stress tests, a flood fix, rules for AI agents (November 30)

- **Stress tests** (`simulator/tests/stress.cjs`, `npm run test:stress`). Runs 20 simulated years under four policy scenarios (baseline; rent cap without MBTA Communities zoning; fare-free transit with a Prop 2½ override, on the Greater Boston map, since overrides and zoning are town powers; rising seas, no seawall and a big storm every 18 months), five seeds each, and fails on states that should never happen: negative or over-100% vacancy, a non-number anywhere in the history, no households left, a broken rent or levy. Warnings flag frozen homebuilding and neighborhoods stuck at 0% or 100% vacancy for two years. A failure names the scenario, seed and month that reproduce it exactly.
- **Nightly sweep** (`.github/workflows/stress.yml`). Every night the four scenarios plus ten risky combinations (rent cap with zoning, remote work with an override, austerity, levers flipped mid-run and more) run side by side on GitHub, with the results in each job's summary. No Netlify credits.
- **Fixed: floods could leave more households than homes.** A coastal flood knocked out occupied homes on the assumption that their renters moved, but owners stayed and renters with nowhere to go stayed too, so a flooded neighborhood could show negative vacancy (the first stress run found it, 17 years in). Now a flood takes out empty homes first and never more occupied ones than the renters it floods out, and a flooded renter with no empty apartment anywhere nearby moves in with family outside the area, as evicted families already did. Nothing else in the economy changes: runs without floods are identical.
- **Permits and appeals.** Zoning room is no longer a building: every housing project now waits on permits before construction starts. A special permit takes 8 to 17 months, up to 6 longer when a lot is already in the works in one place, and one in eight to one in four is appealed by neighbors, which adds a year or two and ends about 3 in 10 of those projects (the Chronicle reports it). Homes allowed by right skip most of that: 3 to 6 months of site-plan review, rarely appealed. That makes the MBTA Communities law (on the Greater Boston and Massachusetts maps) and City Hall's "Let builders build by right" choice do what they say. The map's neighborhood card and the New homes tile show projects waiting on permits. Over 20 years about as many homes get built on the corridor, a little later; rents and jobs don't change.
- **Fixed: priced-out and evicted families all moved to the cheapest neighborhood.** A family looking for somewhere cheaper took the single cheapest place with an empty apartment, so Mission Hill (the cheapest on the corridor map) took about a quarter of all displaced families and sat completely full for years. Now they weigh every cheaper place they can still commute from, more likely where more homes are empty and the trip to work is shorter. Mission Hill now has empty homes like its neighbors; rents and jobs across the region don't change.
- **Fixed: floods and moves could still overcrowd a town.** Two floods in one month counted the same renters twice, families who left the area that month still held their homes in the count, and a renter who moved for other reasons could be flooded out again from the new place.
- **`AGENTS.md`** sets the rules for Claude, Gemini/Antigravity and other agents: where the engine really is, determinism, real figures that aren't for tuning, invented people only, neutral politics, and which tests to run before finishing.

## Simulator fix: the warm-up runs again (November 11)

Every new economy is meant to run some months before the clock starts, so play begins from a normal year. From October 30 the loop that does this sat at the end of a comment line and never ran: games started cold, with no dividend, interest or rent income in the first month, a jump in output on every trend chart, and "Who's better off since the start" showing homeowners about 160% better off. The loop runs again (`warm()` in `simulator/src/ui.js`). The Chelsea-and-Boston and Greater Boston maps now settle for 18 months instead of 36, which gets nearly the same first year (inflation 2.4% against 2.1%) in half the wait on a phone. `simulator/tests/startup.test.cjs` fails if the loop ever becomes a comment again.

## The simulator and the two games: a visual pass

- **A Thousand Households.** The ink drawings (`simulator/src/art.js`) now have a wash of color under the lines: a sky, painted walls, lit windows, the gold dome, the harbor, and an evening version on the dark page. The colors are the `--art-…` variables on `.art` in `page.html`. There are two new drawings (a school for the School Committee, a row of households under a rising line for the economist), and the job tiles show their drawings on phones too. The street of homes uses the same sky, ground and three wall shades. Charts have a soft fill under the line (trend charts, the tiles at the top, and "Your city, month by month", where the fill is green or red for better or worse). A view with one card uses the full width. Fixed: the family's income chart stayed blank if you opened People and businesses while paused.
- **Triple-Decker Harvest** (`games/harvest/`). The yard is lit by the hour (dawn, midday, gold evening, dusk, and at night the back-door lamp, the neighbors' windows and a string of bulbs). The grass changes with the season, with fallen leaves, frost-pale grass, spring flowers, and snow that settles on the beds and fence. Using a tool throws dirt, water or sparkles, and picking shows a small "+3". A sparrow visits the fence, a butterfly crosses in spring and summer, fireflies come out on summer nights, and rain splashes. The first screen has a picture of triple-deckers at dusk and the weather has an icon. All motion stops for people who ask their device for reduced motion.
- **Porch Light** (`games/porch-light/`). On the street map, houses, shops and trees have soft shadows, trees have a lit side, the main street has a center line and the water deepens away from the shore. Your home's ring and label are drawn above the Tobin Bridge, a shop the bridge crosses keeps a readable badge on the deck, and a new game no longer moves you in under the bridge.

## Arrange a page, search for councillors, easier reading

- **Arrange this page** (My Pulse and Global Watch, `arrange.js`). The button at the bottom of the page puts a **Hide** button on every panel. Hidden panels wait in a row at the bottom and come back with one tap. The list is kept with the rest of the settings in the browser, one per page, so "Copy my settings code" carries it to another device. A link or search result that points at a hidden panel shows it for that visit. Wall mode skips hidden panels.
- **Search** (Ctrl+K or /) now finds each councillor's report, meeting prep, the weekly sheet and the glossary.
- **Easier reading.** The light theme had white text on a light background in a few places on Chelsea Civic (meeting dates, the bold lead-ins in the guide); those are fixed, and the vote grids, risk pills, status labels and "Red" tags now meet the 4.5:1 contrast guideline in both themes. The head-to-head pickers have labels for screen readers. Map layers no longer slide over the sticky header.
- **Small fixes.** CSV downloads put an apostrophe in front of text that a spreadsheet would run as a formula. Tapping a phone alert goes to a tab that is already open instead of opening another. `/api/place` keeps a full answer for a day but a failed lookup for only a minute. Wall mode names the Countries page. Headline links from outside feeds must be web addresses.

## Checks, alerts for everyone, council votes, class codes, citable data

- **Page checks.** `.github/workflows/checks.yml` runs on every pull request and every push to main. It runs the unit tests and the simulator tests, confirms the simulator build is committed, and runs `tools/smoke.mjs`. That script opens every page at desktop and phone size in a real browser, with recorded data from `tests/fixtures/` standing in for the APIs and live feeds cut off. A page fails on a script error, on being wider than the screen, or if its main content never fills in. Screenshots are attached to each run. To run it locally: `npx playwright install chromium && node tools/smoke.mjs`.
- **Feed-failure alerts.** A source that fails three runs in a row, for at least two hours, sends one alert to ntfy or Telegram, and another when it recovers. Before, it took 12 hours. `netlify/functions/watchdog.mjs` checks every 30 minutes that each collector is still running on schedule and alerts if one has stopped.
- **Phone alerts for anyone** (Web Push; no app or account). In Settings, people choose topics: safety (snow emergencies, weather warnings, flood tides), the T, new meetings and agendas, their own streets and words appearing on city pages, the countries they watch, or frost. Alerts go out as the collectors find changes. To set it up, run `npx web-push generate-vapid-keys` once and add `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` in Netlify (`VAPID_SUBJECT`, a `mailto:` or https address, is optional). On iPhone, the site must be added to the Home Screen first.
- **What happened and how the council voted.** `netlify/functions/civic-summarize.mjs` runs every 20 minutes. Each run takes the newest agenda or minutes without a summary and has Claude read the PDF. For minutes, it writes what was decided in English and Spanish and lists every recorded vote with names. Chelsea Civic shows "What happened" and "How the council voted": each councillor's roll-call votes, how often they voted with the majority, the items where they didn't, and absences. Votes recorded only as unanimous aren't counted by name. The site looks for an agendas-and-minutes page at two likely addresses; if the minutes never appear, set `CIVIC_MINUTES_URL` to the city's "Agendas & Minutes" page.
- **Council reports** (`/council.html`, "Council votes" in the menu). These are built from the roll calls Claude reads out of the minutes. The overview gives attendance, votes, how often each member voted with the majority, motions, measures brought forward, and the closest and furthest pairs. Each councillor's page (`?m=Name`) shows who they vote with (every colleague, by share of shared roll calls), where they broke from the majority, what they brought forward, and every vote with a filter, a CSV download and a print view. Chelsea Civic adds a "Who votes with whom" grid. `/api/council` serves the full record; `/api/export?d=votes` has one row per member per vote. Names are matched to the roster (an initial tells two Garcias apart), and anything that can't be matched for certain is left out.
- **More council tools:**
  - **Votes by topic:** each vote gets one of ten topics; reports show how often each member sides with the majority on each.
  - **Follow an item:** ☆ Follow on any agenda item, vote or mention. Chelsea Civic shows its story across agendas, minutes and city pages; Today flags it; phone alerts cover it under "Items I follow".
  - **Monthly report cards:** `/council.html?month=YYYY-MM`, also per councillor. They are printable, and an alert goes out on the 1st.
  - **Head to head:** `/council.html?a=Name&b=Name`.
  - **Calendar subscription:** `/api/calendar.ics` (webcal), with agenda highlights in each meeting.
  - **Campaign money:** `money-collect` reads OCPF daily, three councillors at a time. To set filer IDs by hand, use `OCPF_IDS` in Netlify, e.g. `{"Todd Taylor": 12345}`.
  - **School Committee votes:** `/council.html?body=school`. Members are taken from its minutes.
  - **Write to the council:** ✉ Write beside upcoming agenda items drafts a short public comment in English or Spanish.
  - **Budget explorer:** Claude reads the city's budget book (departments, change from last year, per household), shown beside state figures for the levy and school aid.
  - **Try it on Chelsea:** votes on rent, evictions, vouchers, wages, childcare, fares, training or taxes link to the matching simulator comparison.
- **Class codes.** On `/lessons`, a teacher presses **Start a class** and gets a six-letter code. Students join through a lesson link or the "In a class? Enter its code" box, and their predictions (up, about the same, down) appear live on the teacher's screen. There are no names, one vote per device, and codes last 14 days (`/api/class`). This also works from athousandhouseholds.com.
- **Citable data.** Every download has a data dictionary (`/api/export?d=…&fmt=dict` or `fmt=dictcsv`; also inside each JSON download), shown on `/data.html`. On the 1st of each month, `.github/workflows/snapshot.yml` saves every table, its dictionary, a Frictionless `datapackage.json` and a README to `snapshots/YYYY-MM/` on the `data` branch. If the repo has a `ZENODO_TOKEN` secret (zenodo.org → Applications → Personal access token, scopes `deposit:write` and `deposit:actions`), the snapshot is also published on Zenodo as a new version of one record, so each month gets a DOI. Set the record's concept DOI in Netlify as `ZENODO_CONCEPT_DOI` and the Methods page and its citations will show it. The `ZENODO_CREATOR` repository variable sets the author name. `CITATION.cff` gives the repo a "Cite this repository" button, and `notebooks/corridor_pulse_starter.ipynb` loads the data with pandas.

## My street, Ask, housing, environment, the weekly sheet and more

- **My street** (`/street.html`, in the menu under Chelsea). Search an address, click the map or use your location. It shows the ward and precinct (with the councillor for that district), the FEMA flood zone, EPA facilities and air sensors nearby, zoning items, street work and agenda lines that name the street, and the next meeting. `?at=lat,lon` links to a spot. `/api/place?lat=&lon=` gives the ward, precinct and flood zone for a point. Addresses are looked up with OpenStreetMap's Nominatim from the browser and cached there.
- **Ask Corridor Pulse.** A question box on My Pulse and Chelsea Civic. `/api/ask` picks the parts of the collected data that match the question, has Claude answer only from them with numbered sources, and shows only the sources it cites. It uses `ANTHROPIC_API_KEY` (already set for the brief) and `BRIEF_MODEL` if set. Each visitor gets 15 questions a day and the whole site 400, so the cost stays at a few dollars a month at most.
- **Housing pulse and Environment watch** (Chelsea Civic). `neighborhood-collect` checks each morning and refreshes once a week, or sooner after a failed run. It reads Zillow's rent index for Chelsea and nearby ZIP codes and EPA ECHO's compliance records for Chelsea facilities. `/api/neighborhood` serves both. The housing card also lists lottery and affordable-unit lines from city pages, and tenant-rights links.
- **The weekly sheet** (`/weekly.html`). One printable page for a laundromat, library or church board: meetings in the next nine days, what the council last decided, the weather, snow status, rents and where to get help, with a QR code back to the site. `?lang=es` prints it in Spanish; the default prints both side by side.
- **Commute reliability** (My Pulse). For each weekday hour: the typical trip, a bad day and how often the trip comes within five minutes of typical, from the last 28 days of samples.
- **Council orders** (`/council.html#orders`). Each request a councillor sends to a department, and whether a later agenda or minutes shows a report or response.
- **Before you vote** (`/council.html#elections`). Each councillor's attendance, votes with the majority, items brought forward and campaign money side by side, with links to register, find a polling place and read campaign reports. It states no election dates; those come from the City Clerk and the state.

## Meeting prep, glossary, listen, widgets and trends

- **Meeting prep** (`/meeting.html`; `?u=<agenda PDF>` or `?d=YYYY-MM-DD`, default the next council agenda). Each agenda item with earlier roll calls on the same thing, or each councillor's yes votes on its topic so far, plus related orders and city-page lines. It has follow, ask and listen buttons and how to take part, and prints cleanly. Chelsea Civic links each agenda to it.
- **Civic glossary** (`glossary.js`, `/glossary.html`). About 35 terms in English and Spanish (orders, readings, home-rule petitions, free cash, the levy limit, variances and more). On Chelsea Civic, the council pages, My street and meeting prep, the first use of each term gets a dotted underline that opens its meaning. People can turn the underlines off on the glossary page.
- **Listen.** 🔊 buttons read agendas, meeting prep, Ask answers, glossary entries and the weekly sheet aloud in English or Spanish, using the device's own voices (`window.cpSpeak` in `nav.js`).
- **Ask about this.** Buttons on meeting-prep items send that item to Ask Corridor Pulse. `?ask=` on a page with the Ask box fills it in without asking.
- **Widgets for other sites** (`/embed.html?w=meetings|votes|orders|rent&lang=es&theme=light&n=5`). Small cards to put in an iframe. Methods → "Put it on your site" builds the code with a preview.
- **Month by month** on each councillor's page: attendance and votes with the majority by month.

## Three parts, three front doors

- **My Pulse** (`/`): your own dashboard. It opens with **Today**, the three things that matter right now in plain words (snow emergencies, weather warnings, the T, a slow commute, frost, a meeting or agenda this week, zoning near your streets, your watch words, a watched country rising), then live departures from your stops, and how fresh each feed is. Global Watch, Countries and At a glance sit under it.
- **Chelsea Civic** (`/civic.html`, also `/chelsea`; `/es` opens it in Spanish): the public tool for neighbors. It has meetings, **agendas in plain language** (Claude reads each new agenda PDF and writes the main items in English and Spanish; needs `ANTHROPIC_API_KEY`), **who represents you** (the council roster read off the city's page, with your district councillor), state legislators, zoning flagged near your streets, **your own words** searched across the watched city pages (`/api/civicsearch`), city-page mentions, where to **report a problem**, and the full plain-language guide. Everything has an English and a Spanish version; the EN/ES button switches. The Spanish was written for this site, so have a native speaker review it before promoting it.
- **A Thousand Households** (`/simulator/`, plus `/simulator/teach.html` or `/lessons`): the simulator, with **lessons** for class. Each lesson asks for a prediction first, then compares five years with and without one policy, shows what to look at, and lists questions to discuss. `#lesson=rent` opens a lesson and `#try=rentcap` runs a comparison directly. City-page items about rent, evictions, vouchers, wages, childcare, fares, training or taxes link to the matching comparison with **What would it do?**

**Three views, for three kinds of reader.** The first visit asks "What brings you here?" and sets one; the switch at the bottom of every page (and in Settings) changes it.
- **Simple**, for neighbors: the essentials in larger type. My Pulse keeps Today, the T, weather, snow, sky and countries you watch; Global Watch keeps the map, risk, hotspots, disasters, quakes and your watchlist. A bar at the bottom says how many panels are hidden and brings them back.
- **Standard**: everything, as before.
- **Pro**, for work and research: everything, denser, with each panel's source and update schedule under its heading and a CSV link where there is a dataset.

Every panel heading has an ⓘ button (hidden in Simple) that gives the source, how often it updates, how the number is worked out, and a download.

**Methods and data** (`/data.html`) is the academic appendix. It covers each panel's method, the risk-score formula and its known biases, how the simulator runs a comparison, the site's limits, data licenses, and a ready-to-copy APA and BibTeX citation. **Downloads** (`/api/export?d=countries|risk|riskhist|changes|meetings|mentions&fmt=csv|json`) are tidy tables with one row per observation. The CSV opens directly in Excel; the JSON carries its source and retrieval time. Countries has download and cite links under the table. Pages print cleanly, without the menus and buttons.

**Settings** (`/settings.html`, the ⚙ button) let anyone set the site up without code: their MBTA stops (line, direction, stop, read live from the MBTA), streets, council district, words to watch, countries, language, theme, and whether to be counted. Everything stays in the browser. **Copy my settings code** moves it all to another device.

**Usage.** Each page view, and each panel that is actually on screen, adds one anonymous count (`/api/hit`; no cookies, IDs or addresses). The status page shows the last 30 days under "What gets used", so panels nobody looks at can be dropped. Counting can be switched off in Settings and is skipped for Do Not Track and wall mode.

## What's on screen

| Panel | Source | Refresh |
|---|---|---|
| Commute boards (Route 111, Blue Line, Green Line E), with how full each vehicle is when the MBTA reports it | MBTA V3 API | 30 s |
| MBTA service alerts | MBTA V3 API | 60 s |
| Elevator and escalator outages at 21 corridor stations | MBTA V3 API | 5 min |
| Weather, 12-hour temperature and rain strip, forecast and watches/warnings (Chelsea, Brigham Circle) | National Weather Service | 10 min |
| Neighborhood air sensors (map layer and card) | PurpleAir, with `PURPLEAIR_API_KEY` | 30 min |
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

## What changed and Corridor right now

The home page opens with **What changed**: one timeline of new weather alerts, MBTA disruptions, air quality, big earthquakes, geomagnetic storms, conflict surges, flood tides, rising rivers, chokepoint status changes, oil moves of 10% in a month, incidents at sea, new tropical storms and Panama water. Each collector compares its new snapshot with the last one (`netlify/lib/changes.mjs`) and keeps a week of changes in its own blob (`changes-pulse`, `changes-shipping`, `changes-local`); `/api/changes` merges them. Items with **Try it** open the matching scenario in the simulator (`/simulator/#shock=flood`, `storm` or `energy:0.12`).

**Corridor right now** is a live map from Chelsea to Brigham Circle with MBTA vehicles (every 30 seconds, from the browser), Bluebikes stations, planes around Logan, the Boston Harbor tide gauge, USGS river gauges and recent Boston 311 requests, plus cards for each. `netlify/functions/local-collect.mjs` collects them every 10 minutes (Boston 311 every 30) into blob `local`, served at `/api/local`.

| Source | What | Notes |
|---|---|---|
| NOAA Tides and Currents, station 8443970 | Boston Harbor water level and the next highs and lows | Flood stages used: minor 12.5 ft, moderate 14, major 15 (MLLW, approximate NWS values) |
| Bluebikes GBFS | Bikes and docks within 900 m of Chelsea, Maverick, Downtown and Brigham Circle | |
| OpenSky Network | Planes in a box around Logan | Works without a key; for steadier data add `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` (a free OpenSky API client) in Netlify |
| USGS Water Services | Stage and flow at gauges between the Mystic and the Muddy River | |
| City of Boston 311 (current-year layer) | Requests by neighborhood over 7 days and the latest on the corridor | Chelsea isn't in Boston's 311 system |

Every page shares one nav bar (`nav.js`), and the site installs as an app from the browser menu (`manifest.webmanifest`). In the simulator and on athousandhouseholds.com, a slim strip at the top links the pages and shows the latest real changes, with **Try it** for the ones the game can simulate.

## live.athousandhouseholds.com

To give Corridor Pulse an address under the game's domain: Netlify → the Corridor Pulse project → **Domain management → Add a domain** → `live.athousandhouseholds.com`. If athousandhouseholds.com's DNS is managed by Netlify, the record is created for you; otherwise add a CNAME record `live` → `roidswarroom.netlify.app` at your domain registrar. Netlify issues the HTTPS certificate on its own. The APIs already accept requests from any athousandhouseholds.com subdomain, and the game keeps reading from `roidswarroom.netlify.app`, which keeps working (change `PULSE` in `simulator/src/live.js` to switch).

## Alerts, brief, risk, globe, civic data and long history

**Phone alerts (ntfy).** Install the free ntfy app, subscribe to a long, hard-to-guess topic name, and add it in Netlify as `NTFY_TOPIC`. Every collector sends its serious changes there (`netlify/lib/notify.mjs`): flood stage, MBTA suspensions, chokepoints going down, red disaster alerts, convergences and so on. `NTFY_LEVEL=warn` sends more; `NTFY_SERVER` and `NTFY_TOKEN` are for a self-hosted server. Anyone who knows the topic can read it, so keep the name private.

**Morning brief.** With `ANTHROPIC_API_KEY` set, `netlify/functions/brief-write.mjs` runs at 6:47 a.m. Boston standard time (7:47 in summer), gives Claude only the facts the collectors saved (`briefFacts` in `netlify/lib/brief.mjs`), and saves a three-paragraph brief that appears on the home page and Global Watch (`/api/brief`) and goes to ntfy. It uses `claude-haiku-5-5` by default (`BRIEF_MODEL` to change); one brief a day costs well under a cent.

**Country risk score and convergence.** `netlify/lib/risk.mjs` scores every country 0–100 from conflict reporting (up to 40), travel advisory (25), internet outage (15) and disaster alerts (20), with the change over 24 hours. Three or more elevated signals at once is a *convergence*: it goes to What changed and to your phone. The score ranks where to look; it isn't a forecast or an official rating. Shade the Global Watch map by it.

**Globe.** Global Watch's **Globe** button switches the map to a spinning 3D globe (an orthographic projection drawn with d3, so every layer works on it). Drag to turn it, scroll to zoom; chokepoints, the tour and hotspots turn the globe to face them. The choice is remembered.

**Chelsea meetings, city pages and legislators.** `netlify/functions/civic-collect.mjs` runs every 3 hours: it reads Chelsea's calendar and council pages for upcoming meeting dates (best effort: the city's pages aren't a data feed, so check the official calendar before you go), watches the calendar, council, news and budget pages for edits, and with a free `OPENSTATES_API_KEY` (from open.pluralpolicy.com) lists Chelsea's state representative and senator with their latest bills. It shows at the top of the civic guide (`/api/civic`).

**Long history.** The hourly collector also keeps one row per day for ten years (`netlify/lib/daily.mjs`), so the home page's Trends switch between 7 days, 90 days and a year, and add Brent, VIX and the top risk score in the longer views. Separately, the `archive` GitHub Action (`.github/workflows/archive.yml`, running `tools/archive.mjs`) commits a compact snapshot every hour to the repository's `data` branch, plus every country's travel advisory level and the text of Chelsea's key pages. Its commit history is a permanent record: open a file's history on GitHub to see exactly what changed and when. Set a repository variable `SITE_URL` if the site moves to another address.

## Global Watch

`shipping.html` (formerly Chokepoint Watch) is the war room: one map and a set of panels for what is happening around the world, with the sea lanes at its center.

| Layer | Source | Refresh |
|---|---|---|
| Conflict hotspots: places most named in reporting on strikes, shelling and fighting (24 h) | GDELT GEO 2.0 | 15 min |
| Disaster alerts rated red, orange or green | GDACS (UN and European Commission) | 15 min |
| Internet outages by country | IODA, Georgia Tech | 15 min |
| Military aircraft broadcasting ADS-B, by theater | adsb.lol | 15 min |
| Travel advisories, Levels 1–4 (map shading and list) | U.S. State Department RSS | 3 h |
| S&P 500, VIX, 10-year Treasury, dollar index, bitcoin | FRED | 3 h |
| Software flaws exploited in the wild | CISA KEV catalog | 3 h |

`netlify/functions/world-collect.mjs` runs at :05, :20, :35 and :50 and saves blob `world`, served at `/api/world`; new red or orange disaster alerts, travel advisories raised or lowered at Level 3 or 4, major internet outages and a VIX crossing 30 also go to *What changed*. The page adds a row of world clocks, map layers for conflict, disasters and military aircraft, and country shading by travel advisory or internet outage. Hotspots are news volume, not verified events, and many military flights don't broadcast.

## Status, footer and sharing

`status.html` shows each collector's last run and which sources failed (`/api/status`). Every page ends with the same footer line (added by `nav.js`), unknown addresses get `404.html`, and pages carry link-preview tags with `og.png`. If you move to live.athousandhouseholds.com, update the `og:url` and `og:image` addresses.

## Sea lanes (part of Global Watch)

The sea-lanes part of `shipping.html` watches the eleven sea passages that carry most of the world's oil, gas, grain and containers, and follows the chain to Chelsea Creek.

| Layer | Source | Refresh |
|---|---|---|
| Traffic at each chokepoint (ships a day vs. the 2023 average) | IMF PortWatch | hourly (PortWatch runs a few days behind) |
| Live ship positions near each chokepoint and in Boston Harbor | Open Waters AIS (needs a free token) | every 30 min |
| Brent, NY Harbor heating oil, Gulf Coast jet fuel, Henry Hub gas | U.S. EIA via FRED | hourly (data about a week behind) |
| Attacks, piracy and suspicious approaches | NGA anti-shipping activity messages | hourly |
| Shipping headlines, tagged by chokepoint | GDELT Project | hourly |
| Tropical storms | NOAA National Hurricane Center, NASA EONET | hourly |
| Gatun Lake level (Panama Canal water) | Panama Canal Authority | hourly |

The map's "typical flows" are drawn to scale with each route's usual volume; they aren't live. Each chokepoint has two labels: **traffic**, measured from PortWatch, and **risk**, a written note in `netlify/lib/shipping.mjs` (`CHOKEPOINTS`). Update the notes and `RISK_AS_OF` there when the picture changes.

The headline sentence, the ledger and the **Tour** are sorted with the most disrupted chokepoint first. **Tour** (or `shipping.html#tour`, handy for a Pi kiosk) glides from chokepoint to chokepoint every 12 seconds with a big caption. *Ships in view · 7 days* charts the live-ship samples per chokepoint, and *Boston Harbor right now* lists the ships between the Mystic, Chelsea Creek and the outer harbor.

The *From Hormuz to Chelsea Creek* panel follows a price move from a chokepoint to NY Harbor wholesale prices, the terminals on Chelsea Creek, home heating bills and Logan, plus the Everett LNG terminal. *Run it in A Thousand Households* opens the simulator with an energy shock (`/simulator/#shock=energy:1.00`), and the simulator's live box offers today's oil move as a shock too.

**Chelsea today.** On this site and on athousandhouseholds.com, the game's lobby has a *Right now* card: **Start from Chelsea today** builds the corridor economy from today's real unemployment, prices, interest and mortgage rates and oil (oil up 10% or more starts an energy shock), and runs a coastal flood or nor'easter if one was flagged in the last two days. Each event also has its own **Play it**.

**In the game.** `simulator/src/live.js` reads `/api/pulse` and `/api/shipping` on this site and, on athousandhouseholds.com, from `https://roidswarroom.netlify.app` (both APIs send CORS headers for athousandhouseholds.com and .org only). With it, *Start from today's numbers* also starts with an energy shock when Brent is up 10% or more over 90 days, the live box shows oil prices and disrupted chokepoints, and a city manager may face **Heating bills come due** in winter while energy costs are high (worded with the real NY Harbor price when it's available).

**Collectors.** `netlify/functions/shipping-collect.mjs` (hourly at :47) saves blob `shipping`; `netlify/functions/ais-collect.mjs` (every 30 minutes) listens to Open Waters AIS for 18 seconds and saves `ais`, `ais-types` and `ais-history`. `netlify/functions/shipping.mjs` serves them at `/api/shipping`.

**Live ships setup.** Get a free token at [openwaters.io/ais/token](https://openwaters.io/ais/token/) (it needs a free account and never expires) and add it in Netlify → Site configuration → Environment variables as `OPENWATERS_TOKEN`. Without it the rest of the page works and the live-ships layer stays empty. To see how many ships Open Waters hears near each chokepoint, and from which sources, run `node tools/ais-check.mjs` on any computer (no token needed; with `OPENWATERS_TOKEN` set it also tries the live stream). Shore-based receivers supply the positions, so ships far out at sea, and some Gulf waters, are thin or missing.

**Where ship positions may go.** Open Waters passes on data from several sources, each with its own terms. Their credits are under the sea-lanes map and must stay there. AISHub doesn't allow passing raw positions on, so ship positions stay out of `/api/export`, the monthly snapshots and the `data` branch.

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

## Wall mode and keyboard shortcuts

Add `?wall` to any page address (or press **W**) for a wall screen: the header hides, the page scrolls itself section by section, and it moves on through the live dashboard (75 s), Global Watch with the spinning globe and chokepoint tour (150 s) and the civic guide (45 s), then starts over. A small tag in the corner counts down; **Esc** or **W** leaves.

Shortcuts on every page: **1–5** switch pages, **W** wall mode, **F** full screen, **G** globe and **T** tour on Global Watch, **L** light or dark, **?** shows the list.

## Home: door to door, snow and streets, garden, power grid

`netlify/functions/home-collect.mjs` runs every 10 minutes (`netlify/lib/home.mjs`, served at `/api/home`):

- **Door to door.** Live MBTA predictions for the trip you'd make if you left now: walk 5 minutes to Bellingham Square, Route 111 to Haymarket, 4 minutes to the platform, Green Line E to Brigham Circle (and the reverse trip home). Every sample is kept for 28 days (`commute-hist`), so the panel compares today with the usual trip at this time on a weekday or weekend, and draws the usual day hour by hour. It needs about a week of samples before "usual" settles. Change the walk, transfer or stops in `COMMUTE` at the top of `home.mjs`. A trip 15 or more minutes over usual goes to "What changed".
- **Snow and streets.** Neither city publishes snow emergencies as data, so the collector reads Chelsea's news page and Boston's home page every 30 minutes for parking ban and snow emergency notices (a "lifted" notice on top turns it off), plus road closure and water main notices, NWS winter alerts, and Boston's public works zones on the corridor's streets (data.boston.gov). A new ban is a critical alert.
- **Garden.** Open-Meteo for Chelsea: tonight's low with a frost warning, soil temperature at 2 inches, the next frost in the 7-day forecast, the week's highs and lows, and growing degree days and rain since April 1. Frost or a hard freeze from April to November sends an alert.
- **Power grid.** ISO New England's fuel mix (no key): what New England is generating right now, the clean share, and how much is oil. Oil above 5% (a cold-snap sign, and a lead on heating costs) sends an alert. With a free `EIA_API_KEY` (eia.gov/opendata) the panel adds demand against the same hour yesterday.

## At a glance, light mode and offline

`/now.html` is the phone view: the temperature in big type, your trip if you left now, the T, the tide, frost, snow emergencies, an LNG tanker in the Mystic, what changed and the first paragraph of the brief. The ☀ button in the nav (or **L**) switches every page between dark and light, remembered per browser. `sw.js` makes the site installable ("Add to Home Screen") and keeps the last good copy of every page and data feed, so it opens with a connection or without one; an amber bar says when you're offline.

## Boston Harbor, map replay and ACLED (Global Watch)

- **Boston Harbor.** The ship sampler (or the Pi) now keeps each ship's destination, length and ETA from its transponder. `/api/harbor` lists the named ships by part of the harbor: Mystic River (the Everett LNG terminal), Chelsea Creek (the fuel terminals), Conley Terminal, the inner and outer harbor. A tanker entering the Mystic or Chelsea Creek, or a container ship over 250 m at Conley, goes to "What changed" (`netlify/lib/harbor.mjs`).
- **Replay.** Every hour the world collector saves a small frame of what the map shows (conflict hotspots, disasters, storms, military aircraft, live ships) and keeps two weeks (`netlify/lib/replay.mjs`, `/api/replay`). Press **Replay** under the map, pick a day, and drag or play through the hours.
- **ACLED.** With a free account at acleddata.com, set `ACLED_EMAIL` and `ACLED_PASSWORD` in Netlify, and a long random `VIEW_TOKEN`. Every 6 hours the world collector downloads the last 30 days of coded events. ACLED's terms don't allow republishing, so `/api/acled` only answers with the token: open any page once with `?view=YOUR_VIEW_TOKEN` and that browser shows an ACLED map layer and a "Verified conflict events" table (`?view=off` forgets it).

## Building and zoning (civic guide)

Two new cards under "Coming up": zoning and planning items with a street address, read off the Chelsea pages we already watch (Chelsea's permit system needs a login), with streets around Prattville flagged (edit `HOME_STREETS` in `netlify/lib/civic.mjs`); and Boston building permits in ZIP codes 02115 and 02120 from data.boston.gov, $250,000 and up first.

## Telegram bot

1. In Telegram, message **@BotFather**, send `/newbot`, and copy the token.
2. In Netlify add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_SECRET` (any long random string), then redeploy.
3. Open this address once in a browser to point the bot at the site: `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://roidswarroom.netlify.app/api/telegram&secret_token=<TELEGRAM_SECRET>`
4. Message your bot. It replies with your chat id; add it as `TELEGRAM_CHAT_ID` and redeploy. From then on it answers only you.

Ask it `brief`, `commute`, `tide`, `weather`, `ships`, `grid`, `snow`, `garden`, `world` or `changes` (plain questions like "is the Blue Line ok" work too). The serious alerts that go to ntfy go to Telegram as well.

## Live data for games (`/api/now`)

`/api/now` is a small public summary any page can read: Boston time and season, sunrise and sunset, the weather as a plain word (clear, cloudy, rain, snow, ice, storm, fog), the forecast, frost tonight, the tide, the T, a snow emergency, an LNG tanker in the Mystic, Brent, heating oil and the grid. Porch Light and Triple-Decker Harvest read it: in Porch Light the current month's weather follows Chelsea's real sky; in Triple-Decker Harvest each new day takes the real weather (rain and snow water the plots, a real frost night stops basil, peppers and tomatoes). Copies of both games live on the site at `/games/porch-light/` and `/games/harvest/` (unlisted), where the live feed always works.

## Search, country briefings, source history and the week of changes

- **Search (Ctrl+K, / or the ⌕ button).** On every page: jump to any page or panel, any country on the risk list (opens its briefing), a simulator scenario, or switch light/dark, wall mode and full screen.
- **Country briefings (Global Watch).** Click a country on the map or in the risk list (or open `/shipping.html#country=Sudan`): its risk score and rank, travel advisory, internet outage, disaster alerts, conflict reporting, military aircraft broadcasting over it, ACLED events when you have access, the places named in the reporting, and today's headlines (`/api/country`, GDELT, cached 30 minutes).
- **Source history (status page).** Every collector run is logged (`netlify/lib/health.mjs`), so each source shows 24 one-hour cells (green, amber, red) and the share of runs it answered. A source that stays down for 12 hours sends one phone alert, and another when it comes back.
- **The week of changes.** "What changed" opens with a seven-day strip: one dot per change, by day and seriousness. Click a dot to jump to it; the chips filter the list by kind.
- **Conflict hotspots** now come from GDELT's 15-minute event files (fights, assaults and mass violence located at least to a province, summed over 24 hours), since GDELT retired the GEO API. The risk score's conflict part was rescaled to match.
- **ACLED** shows ACLED's own reason when it refuses. A 403 that says the account is "restricted to the Data Export Tool" means API access has to be granted by ACLED (access@acleddata.com).

## Countries (`/countries.html`)

Every country ranked. `netlify/functions/countries-collect.mjs` checks daily and refreshes weekly from the World Bank's open API (no key): population, urban share, life expectancy, extreme poverty, internet use, GDP, GDP per person, growth, inflation, unemployment, government debt, fuel exports, military spending, armed forces, battle-related deaths (UCDP), homicides, refugees from and hosted, and people newly displaced by conflict (IDMC), each at its latest year, with population, GDP per person, military spending and battle deaths kept year by year (`netlify/lib/countries.mjs`, served at `/api/countries`). World Bank names are matched to the names the live risk score uses.

The page opens with eight top-five boards (highest risk now, rising fastest, battle deaths, newly displaced, refugees, inflation, military spending, largest economies), then a table you can search, filter by region and rank by any measure. Click a country for its profile: live risk and warning signs, advisory, outage, disasters and places in the reporting, every World Bank figure with its rank among countries and a bar for where it sits, small charts over the years, and today's headlines. Profiles open from `#c=SDN` or `#name=Sudan`; Ctrl+K search opens them too. The Global Watch briefing adds the country's key numbers and a link to its full profile.

**Risk history.** After each run the world collector adds the day's highest risk score per country to a 120-day record (`risk-daily` blob, `/api/riskhist`). Profiles chart it day by day and the table has a 30-day change column; both fill in as days accumulate.

**Watchlist.** Tap ☆ on a row or profile to star a country (kept in this browser). **★ Watchlist** filters the table to them; Global Watch gets a "Your watchlist" panel and Home a "Countries you watch" strip with today's scores and 24-hour moves.

**Compare.** In a profile, pick a country under "Compare … with" (or open `#cmp=SDN,UKR`) for both side by side: risk lines on one chart, live signals, and every World Bank figure with year and rank, the better figure highlighted where one direction is clearly better.

## More on each page

- **Global Watch:** an earthquake layer and panel (every M4.5+ quake in the past week, straight from the USGS feed; tap one to fly there).
- **Home:** "Sky tonight", worked out on the device (`sky.js`): sunrise, sunset, first light and dark, daylight and its change since yesterday, where the sun is now, the moon's phase with the next full and new moon, and days to the shortest day.
- **Civic guide:** "Mentions on city pages" lists every line on the watched chelseama.gov pages that names a watched word (Prattville, Washington Ave, Broadway, rent, zoning, budget, snow emergency, tax rate, bike lane, parking and more), filterable by word. New mentions go into What changed and your alerts. Add your own as `CIVIC_KEYWORDS` (comma-separated).
- **Simulator:** "Your stand-in" on the People tab finds the household most like yours (income, housing, place, children, age, work) and follows it; the "Like me" chip does the same with what you entered last.

## Weekly digest

`netlify/functions/digest-write.mjs` runs Sunday mornings. It counts the week's changes by kind, lists the critical ones and the week's moves in Brent, the VIX and the top country risk score, and writes a short digest (with Claude when `ANTHROPIC_API_KEY` is set, otherwise a plain computed summary). It sits behind the **This week** button on the brief panel and goes to ntfy.

## Neighborhood air (PurpleAir)

Make a free account at develop.purpleair.com, create a read key, and add it in Netlify as `PURPLEAIR_API_KEY`. The local collector then reads outdoor sensors between Chelsea and Brigham Circle every 30 minutes, converts PM2.5 to the EPA air quality index (2024 breakpoints), and shows a map layer and a "Neighborhood air" card. Low-cost sensors run a little high next to official monitors.

## Run it on a Raspberry Pi

The `pi/` folder turns a Raspberry Pi into two things (full steps in `pi/README.md`):

- **A wall screen.** `pi/kiosk.sh` opens the site in Chromium kiosk mode with `?wall`.
- **A continuous ship stream.** `pi/ais-stream.mjs` keeps one Open Waters AIS connection open all day and posts the current ships to `/api/ingest` every minute, instead of the 15-minute samples Netlify can take. Set the same long random `INGEST_TOKEN` in Netlify and in `pi/.env`. While the Pi is posting, the Netlify ship sampler stands aside; if the Pi goes quiet for 5 minutes, Netlify takes over again. `pi/corridor-ais.service` runs it at boot with systemd.

## Settings in Netlify at a glance

| Variable | What it turns on |
|---|---|
| `OPENWATERS_TOKEN` | Live ships and the Boston Harbor list |
| `NTFY_TOPIC` | Phone alerts |
| `ANTHROPIC_API_KEY` | Morning brief and Claude-written weekly digest |
| `OPENSTATES_API_KEY` | Your state legislators and bills |
| `PURPLEAIR_API_KEY` | Neighborhood air sensors |
| `INGEST_TOKEN` | The Raspberry Pi ship stream |
| `EIA_API_KEY` | Grid demand (optional) |
| `ACLED_EMAIL`, `ACLED_PASSWORD`, `VIEW_TOKEN` | Verified conflict events, private view |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_SECRET`, `TELEGRAM_CHAT_ID` | The Telegram bot |
| `OPENSKY_CLIENT_ID`, `OPENSKY_CLIENT_SECRET` | More reliable plane data (optional) |
| `MBTA_API_KEY` | Higher MBTA rate limits for the door-to-door timer (recommended) |
| `CIVIC_KEYWORDS` | Extra words to watch for on the city's pages, comma-separated |
| `ANTHROPIC_API_KEY` | Also writes the plain-language agenda and minutes summaries (English and Spanish) and the council voting record |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Phone alerts for anyone (make them with `npx web-push generate-vapid-keys`) |
| `OCPF_IDS` | Councillors' OCPF filer IDs, if the automatic match misses someone (JSON) |
| `CIVIC_MINUTES_URL` | The city's Agendas & Minutes page, if the built-in guesses don't find minutes |
| `ZENODO_CONCEPT_DOI` | The DOI of the monthly snapshots, shown on the Methods page |

## Development

```sh
npm install          # @netlify/blobs for the functions
npm test             # collector and simulator tests
npm run build:sim    # rebuild simulator/index.html from simulator/src
```
