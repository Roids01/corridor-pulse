/* About each panel: where its numbers come from, how often they update, how they're worked out, and (where there
   is one) a download. Adds a small ⓘ button to each panel heading; the popover is the same text the Methods &
   data page uses. Edit SRC to change what a panel says about itself. */
(function () {
  "use strict";
  const ES = window.cpLang === "es";
  const page = /shipping/.test(location.pathname) ? "gw" : /countries/.test(location.pathname) ? "co" : /civic|chelsea/.test(location.pathname) ? "cv" : "home";
  // [source, how often, how it's worked out, dataset for /api/export]
  const SRC = {
    "home:today": ["Built from the panels below and your Settings", "every 2 minutes", "Each possible item gets a priority (safety first, then getting around, the garden, the city, the world); the three highest show."],
    "home:ask": ["Claude, reading only the site's collected data (meetings, minutes, votes, budget, rents, EPA, commute, world risk)", "when you ask", "The question picks which collected data to send; the answer must cite it, and only cited sources are shown. Limited to 15 questions per visitor a day."],
    "home:p-brief": ["Written by Claude from the day's collected facts", "each morning; digest on Sundays", "A short summary of facts the collectors already gathered. Check the panels for the figures."],
    "home:p-changes": ["NWS, MBTA, NOAA tides, USGS, GDACS, NGA, EIA, City of Chelsea, World Bank and others", "every 10 to 60 minutes", "Each collector compares its new snapshot with the last one and records what crossed a threshold.", "changes"],
    "home:p-transit": ["MBTA V3 API (predictions, alerts)", "every 30 seconds, in your browser", "Live predictions at each stop; alerts filtered to the lines shown."],
    "home:p-weather": ["National Weather Service (forecasts, alerts); EPA AirNow", "every 20 minutes", "Forecast for each place's grid point; air quality index as reported."],
    "home:p-commute": ["MBTA V3 predictions", "every 20 minutes", "Door-to-door time on the next connection including walks and transfer; “usual” is the median for the same kind of day within half an hour, over recent weeks."],
    "home:p-winter": ["NWS winter alerts; City of Chelsea and Boston notices; Boston work zones (data.boston.gov)", "every 20 minutes", "City pages are scanned for snow-emergency and street-closure lines; each line is kept until it expires."],
    "home:p-garden": ["Open-Meteo forecast and archive", "every 20 minutes", "Frost levels: below 36°F possible, 32°F frost, 28°F hard freeze. Growing degree days: daily (high + low) / 2 − 50°F, summed since spring."],
    "home:p-grid": ["ISO New England fuel mix; EIA hourly demand", "every 20 minutes", "Shares of generation inside New England by fuel; imports not counted."],
    "home:p-sky": ["Worked out on your device", "every minute", "The standard sunrise equation (good to a minute or two) and the moon's average 29.53-day cycle."],
    "home:p-watch": ["Corridor Pulse country risk score", "hourly", "See Country risk on Global Watch for how the score is built.", "risk"],
    "home:p-local": ["NOAA tides, Bluebikes GBFS, OpenSky / adsb.lol, USGS river gauges, Boston 311, PurpleAir", "every 20 to 30 minutes", "Each layer is the latest reading from its source."],
    "home:p-trends": ["Corridor Pulse history of its own readings", "hourly, kept 120 days", "Daily summaries of the collected readings."],
    "gw:p-map": ["Global Fishing Watch / IMF PortWatch (flows), Open Waters AIS (ships), NGA (incidents), NHC (storms), GDELT, GDACS, adsb.lol", "15 minutes to 6 hours by layer", "Typical flows are drawn to scale with each route's usual volume; live ships are positions near chokepoints only."],
    "gw:p-risk": ["GDELT 2.0 events, U.S. State Department advisories, IODA outages, GDACS alerts", "hourly", "0–100: conflict up to 40 (40 × √(articles in 24 h ÷ 600)), advisory up to 25 (level 4 = 25, 3 = 12, 2 = 3), internet outage up to 15, disaster alert up to 20 (red 20, orange 10). A way to rank attention, not a forecast.", "risk"],
    "gw:p-hotspots": ["GDELT 2.0 event files (CAMEO root codes 18–20)", "hourly, 24-hour window", "Places named in reporting of assaults, fights and mass violence, by article count. News volume, not verified events."],
    "gw:p-acled": ["ACLED (private view only)", "daily", "Coded events with fatality estimates; ACLED's terms don't allow republishing."],
    "gw:p-disasters": ["GDACS (UN and European Commission)", "hourly", "Alerts are rated green, orange or red by likely humanitarian impact."],
    "gw:p-quakes": ["USGS, magnitude 4.5 and up, past 7 days", "when the page loads", "Straight from the USGS feed."],
    "gw:p-watch": ["Corridor Pulse country risk score", "hourly", "Countries you starred, with the score and 24-hour change.", "risk"],
    "gw:p-outages": ["IODA (Georgia Tech)", "hourly", "IODA's outage score from BGP, active probing and darknet traffic."],
    "gw:p-mil": ["adsb.lol military aircraft", "hourly", "Aircraft broadcasting military transponder codes, grouped by theater. Many military flights don't broadcast."],
    "gw:p-advisories": ["U.S. State Department travel advisories", "hourly", "Levels 1 to 4 as published."],
    "gw:p-markets": ["Yahoo Finance quotes", "hourly on weekdays", "Last price and change."],
    "gw:p-cyber": ["CISA Known Exploited Vulnerabilities catalog", "hourly", "Newest entries first."],
    "gw:p-ledger": ["IMF PortWatch transit counts", "every 6 hours", "Daily transits against the same days of recent years; “down sharply” is well below the usual range."],
    "gw:p-prices": ["EIA (Brent, heating oil, gasoline)", "daily", "Latest daily or weekly prices and the 90-day change."],
    "gw:p-harbor": ["Open Waters AIS: AISHub contributors, volunteers and coastal agencies", "every 30 minutes (continuous with the Raspberry Pi)", "Ships inside the harbor zones; destinations are what each crew typed."],
    "gw:p-incidents": ["NGA Anti-Shipping Activity Messages", "every 6 hours", "Reported incidents with position."],
    "gw:p-weather": ["NHC storms; Panama Canal Authority Gatún Lake level", "hourly", "Active storms and the canal's water level against its draft limits."],
    "cv:agendas-card": ["City of Chelsea website", "every 3 hours", "Meeting dates are read from the city calendar and council pages; agenda summaries are written by Claude from the agenda PDF and should be checked against it.", "meetings"],
    "cv:votes-card": ["City of Chelsea council minutes, read by Claude", "as minutes are posted", "Each roll call is matched to the council roster by name; a name that can't be placed for certain is left out. With the majority = voted the way most voting members did. Attendance comes from the roll at the start of each meeting, or from who voted.", "votes"],
    "cv:align-card": ["City of Chelsea council minutes, read by Claude", "as minutes are posted", "For each pair: the share of roll calls where both voted yes or no and voted the same way. Unanimous votes without a roll call aren't counted.", "votes"],
    "cv:follow-card": ["City of Chelsea agendas, minutes and pages, read by the site", "as they're posted", "An item you follow matches a line when most of its meaningful words appear in it, so later wording still counts."],
    "cv:budget-card": ["City of Chelsea budget book (read by Claude); Massachusetts DLS (levy, FY2026) and DESE (Chapter 70, FY2026)", "when a new budget book is posted", "Departments and totals are read from the PDF; per-household figures use the 13,353 households in the Census ACS."],
    "cv:housing-card": ["Zillow Observed Rent Index (ZORI), by ZIP and Boston metro; city agendas and pages for lottery and affordable-unit lines", "weekly (Zillow updates monthly)", "ZORI is a typical asking rent for listed homes, smoothed; it isn't what current tenants pay. The one-year change compares the latest month with the same month a year before."],
    "cv:env-card": ["EPA ECHO (Enforcement and Compliance History Online), facilities in Chelsea, MA", "weekly", "Facilities are ranked by current serious violation, then quarters out of compliance in the last three years, then penalties. A violation can be paperwork; read the EPA report before drawing conclusions."],
    "cv:mentions-card": ["City of Chelsea website", "every 3 hours", "Lines on the watched pages that contain a watched word, kept 30 days after first seen.", "mentions"]
  };
  const L = (en, es) => (ES ? es : en);
  let pop = null;
  const close = () => { if (pop) { pop.remove(); pop = null; } };
  function show(btn, key) {
    close(); const s = SRC[key]; if (!s) return;
    pop = document.createElement("div"); pop.className = "info-pop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", L("About this panel", "Sobre este panel"));
    const dl = s[3] ? `<div class="ip-dl">${L("Download", "Descargar")}: <a href="/api/export?d=${s[3]}&fmt=csv">CSV</a> · <a href="/api/export?d=${s[3]}&fmt=json" target="_blank" rel="noopener">JSON</a></div>` : "";
    pop.innerHTML = `<dl><dt>${L("Source", "Fuente")}</dt><dd>${s[0]}</dd><dt>${L("Updated", "Actualización")}</dt><dd>${s[1]}</dd><dt>${L("How", "Cómo")}</dt><dd>${s[2]}</dd></dl>${dl}<a class="ip-more" href="/data.html#${page}">${L("Methods & data", "Métodos y datos")} →</a><button type="button" class="ip-x" aria-label="${L("Close", "Cerrar")}">✕</button>`;
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 24);
    pop.style.width = w + "px"; pop.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w)) + window.scrollX + "px"; pop.style.top = r.bottom + 6 + window.scrollY + "px";
    pop.querySelector(".ip-x").addEventListener("click", close); pop.querySelector(".ip-x").focus();
  }
  function attach() {
    for (const [k] of Object.entries(SRC)) {
      const [pg, id] = k.split(":"); if (pg !== page) continue;
      const el = document.getElementById(id); if (!el || el.querySelector(":scope > .ph .info-btn, :scope > .lv-h .info-btn, :scope .info-btn")) continue;
      const h = el.querySelector(":scope > .ph") || el.querySelector(".lv-h") || el;
      const b = document.createElement("button"); b.type = "button"; b.className = "info-btn"; b.textContent = "i"; b.title = L("Where this comes from", "De dónde viene esto"); b.setAttribute("aria-label", b.title + ": " + ((el.querySelector("h2") || {}).textContent || id));
      b.addEventListener("click", (e) => { e.stopPropagation(); pop && pop.dataset.k === k ? close() : (show(b, k), pop && (pop.dataset.k = k)); });
      const upd = h.querySelector(".upd, .lv-src"); upd ? upd.insertAdjacentElement("afterend", b) : h.appendChild(b);
      // pro view: the source line sits right under the heading
      const sl = document.createElement("p"); sl.className = "src-line"; sl.innerHTML = `${L("Source", "Fuente")}: ${SRC[k][0]} · ${SRC[k][1]}${SRC[k][3] ? ` · <a href="/api/export?d=${SRC[k][3]}&fmt=csv">CSV</a>` : ""}`;
      h.insertAdjacentElement("afterend", sl);
    }
  }
  document.addEventListener("click", (e) => { if (pop && !pop.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  window.cpMeta = SRC; attach(); setTimeout(attach, 1500);
})();
