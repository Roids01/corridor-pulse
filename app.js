/* Corridor Pulse: live command center. Every panel fetches its own public source
   in the browser and fails on its own, so one outage never blanks the screen. */
(function () {
  "use strict";
  const C = window.CONFIG;
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const web = (u) => (/^https?:\/\//i.test(u || "") ? u : "#"); // headline links come from outside feeds
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const STAT = {};
  let PULSE = null; // hourly history from the Netlify collector
  const FAIL = {};

  async function getJSON(url, ms = 15000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json, application/geo+json, application/vnd.api+json" } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const txt = await r.text();
      return JSON.parse(txt);
    } finally { clearTimeout(t); }
  }
  const timeStr = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
  function stamp(id, ok, err) {
    const el = $(id); if (!el) return;
    el.className = "upd" + (ok ? "" : " err");
    el.textContent = ok ? "Updated " + timeStr(new Date()) : "Source unavailable · retrying" + (err ? " (" + err + ")" : "");
  }
  function ago(ms) {
    const m = Math.round((Date.now() - ms) / 60000);
    if (m < 60) return m + " min ago";
    const h = Math.round(m / 60);
    return h < 48 ? h + " h ago" : Math.round(h / 24) + " d ago";
  }
  function loop(fn, sec) { fn(); setInterval(fn, sec * 1000); }

  /* ---------- clocks and status strip ---------- */
  function clocks() {
    const now = new Date();
    $("#clock-local").textContent = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: "America/New_York" });
    $("#clock-utc").textContent = now.toISOString().slice(11, 19);
  }
  function renderStrip() {
    const order = ["transit", "nws", "aqi", "quakes", "conflict", "kp"];
    const names = { transit: "Transit", nws: "Local weather alerts", aqi: "Air quality", quakes: "Earthquakes 24h", conflict: "Conflict reporting", kp: "Space weather" };
    const hist = { transit: "ta", nws: "nws", aqi: "aqi", quakes: "qc", conflict: "cv", kp: "kp" };
    const rows = (PULSE && PULSE.history) || [];
    $("#strip").innerHTML = order.map((k) => {
      const s = STAT[k] || { v: "…", s: "Loading", lvl: "" };
      return `<div class="stat ${s.lvl}"><div class="k">${names[k]}</div><div class="v">${esc(s.v)}</div><div class="s">${esc(s.s)}</div>${tileSpark(rows, hist[k], s.lvl)}</div>`;
    }).join("");
    const failing = Object.values(FAIL).filter(Boolean).length;
    $("#live-dot").className = "dot" + (failing >= 2 ? " stale" : "");
    window.__pulseStat = STAT; document.dispatchEvent(new Event("pulse:stat"));
  }
  // a small 7-day line under each status tile, from the hourly collector
  function tileSpark(rows, key, lvl) {
    const v = rows.map((r) => r[key]).filter((x) => x != null && isFinite(x));
    if (v.length < 6) return "";
    const lo = Math.min(...v), hi = Math.max(...v), n = v.length, W = 120, H = 22;
    const y = (x) => H - 2 - ((x - lo) / (hi - lo || 1)) * (H - 5);
    const d = v.map((x, i) => (i ? "L" : "M") + ((i / (n - 1)) * W).toFixed(1) + " " + y(x).toFixed(1)).join("");
    const c = lvl === "crit" ? "var(--crit)" : lvl === "warn" ? "var(--warn)" : lvl === "ok" ? "var(--ok)" : "var(--muted)";
    return `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${W} ${H}L0 ${H}Z" fill="${c}" opacity=".12"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function setStat(k, v, s, lvl) { STAT[k] = { v, s, lvl }; renderStrip(); }
  function fail(k, bad) { FAIL[k] = bad; }

  /* ---------- MBTA ---------- */
  const MB = "https://api-v3.mbta.com";
  function mb(path, params) {
    const q = new URLSearchParams(params || {});
    if (C.mbta.apiKey) q.set("api_key", C.mbta.apiKey);
    return MB + path + "?" + q.toString();
  }
  const routeInfo = {};
  const boards = C.mbta.boards.map((b) => ({ ...b, ...store.get("cp-board-" + b.route, {}), stops: [], preds: [], err: null }));

  async function loadRoutes() {
    try {
      const j = await getJSON(mb("/routes", { "filter[id]": boards.map((b) => b.route).join(","), "fields[route]": "direction_destinations,direction_names,long_name,short_name" }));
      (j.data || []).forEach((r) => { routeInfo[r.id] = r.attributes || {}; });
    } catch (e) { /* destinations are a nicety */ }
  }
  async function loadStops(b) {
    try {
      const j = await getJSON(mb("/stops", { "filter[route]": b.route, "filter[direction_id]": b.direction, "fields[stop]": "name" }));
      b.stops = (j.data || []).map((s) => ({ id: s.id, name: (s.attributes || {}).name || s.id }));
      if (!b.stop || !b.stops.some((s) => s.id === b.stop)) {
        const m = b.stops.find((s) => s.name.toLowerCase().includes((b.defaultStop || "").toLowerCase()));
        b.stop = (m || b.stops[0] || {}).id;
      }
    } catch (e) { b.err = "stops"; }
  }
  async function loadPreds(b) {
    if (!b.stop) return;
    try {
      const j = await getJSON(mb("/predictions", {
        "filter[stop]": b.stop, "filter[route]": b.route, "filter[direction_id]": b.direction,
        sort: "departure_time", include: "trip,vehicle", "page[limit]": 6,
        "fields[prediction]": "arrival_time,departure_time,status", "fields[trip]": "headsign", "fields[vehicle]": "occupancy_status,carriages"
      }));
      const trips = {};
      const occ = {};
      (j.included || []).forEach((i) => { if (i.type === "trip") trips[i.id] = (i.attributes || {}).headsign; if (i.type === "vehicle") occ[i.id] = crowdOf(i.attributes || {}); });
      const now = Date.now();
      b.preds = (j.data || []).map((p) => {
        const a = p.attributes || {};
        const t = a.departure_time || a.arrival_time;
        const tripId = p.relationships && p.relationships.trip && p.relationships.trip.data && p.relationships.trip.data.id;
        const vehId = p.relationships && p.relationships.vehicle && p.relationships.vehicle.data && p.relationships.vehicle.data.id;
        return { t: t ? Date.parse(t) : null, status: a.status, hs: trips[tripId] || "", crowd: vehId ? occ[vehId] : null };
      }).filter((p) => p.status || (p.t && p.t > now - 30000)).slice(0, 4);
      b.err = null;
    } catch (e) { b.err = "predictions"; }
  }
  // how full a vehicle is, from the MBTA's occupancy reports (buses and some trains report it; 1 = seats, 2 = standing, 3 = full)
  const OCC = { MANY_SEATS_AVAILABLE: 1, FEW_SEATS_AVAILABLE: 1, STANDING_ROOM_ONLY: 2, CRUSHED_STANDING_ROOM_ONLY: 3, FULL: 3, NOT_ACCEPTING_PASSENGERS: 3 };
  function crowdOf(v) {
    const levels = [OCC[v.occupancy_status]].concat((v.carriages || []).map((c) => OCC[c.occupancy_status])).filter(Boolean);
    return levels.length ? Math.max(...levels) : null;
  }
  const CROWD_TXT = { 1: "Seats available", 2: "Standing room", 3: "Very full" };
  const crowdIcon = (c) => (c ? `<span class="crowd c${c}" title="${CROWD_TXT[c]}" aria-label="${CROWD_TXT[c]}"><i></i><i></i><i></i></span>` : "");
  function destName(b) {
    const r = routeInfo[b.route];
    return r && r.direction_destinations ? r.direction_destinations[b.direction] : (b.direction ? "Inbound" : "Outbound");
  }
  function renderBoards() {
    $("#boards").innerHTML = boards.map((b, i) => {
      const cls = b.route === "Blue" || b.route === "Green-E" ? b.route : "bus";
      const list = b.err && !b.preds.length ? `<li><span class="muted">Can't reach the MBTA right now.</span><span></span></li>`
        : b.preds.length ? b.preds.map((p) => {
          let m = p.status || "";
          if (!m && p.t) { const min = Math.round((p.t - Date.now()) / 60000); m = min <= 0 ? "Now" : min + " min"; }
          return `<li><span class="hs">${esc(p.hs || destName(b))}${crowdIcon(p.crowd)}</span><span class="m ${m === "Now" ? "now" : ""}">${esc(m)}</span></li>`;
        }).join("") : `<li><span class="muted">No predictions right now</span><span></span></li>`;
      return `<div class="board ${cls}"><div class="board-h"><b><span class="rt ${cls}"></span>${esc(b.label)}</b>
        <button class="dir" data-dir="${i}" title="Switch direction">To ${esc(destName(b))} ⇄</button></div>
        <label class="muted" for="stop-${i}" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase">Stop</label>
        <select id="stop-${i}" data-stop="${i}">${b.stops.map((s) => `<option value="${esc(s.id)}" ${s.id === b.stop ? "selected" : ""}>${esc(s.name)}</option>`).join("") || "<option>Loading…</option>"}</select>
        <ul class="preds">${list}</ul></div>`;
    }).join("");
  }
  function saveBoard(b) { store.set("cp-board-" + b.route, { stop: b.stop, direction: b.direction }); }
  document.addEventListener("change", async (e) => {
    const i = e.target.dataset.stop; if (i === undefined) return;
    const b = boards[+i]; b.stop = e.target.value; saveBoard(b); b.preds = []; renderBoards(); await loadPreds(b); renderBoards();
  });
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-dir]"); if (!btn) return;
    const b = boards[+btn.dataset.dir]; b.direction = b.direction ? 0 : 1; b.preds = []; b.stops = [];
    renderBoards(); await loadStops(b); saveBoard(b); renderBoards(); await loadPreds(b); renderBoards();
  });
  async function transitTick() {
    await Promise.all(boards.map(loadPreds));
    renderBoards();
    const bad = boards.every((b) => b.err);
    stamp("#u-transit", !bad); fail("transit", bad);
  }

  const MINOR = ["ELEVATOR_CLOSURE", "ESCALATOR_CLOSURE", "ACCESS_ISSUE", "PARKING_CLOSURE", "PARKING_ISSUE", "FACILITY_ISSUE", "BIKE_ISSUE", "AMBER_ALERT", "POLICE_ACTION", "SUMMARY", "EXTRA_SERVICE", "SCHEDULE_CHANGE", "SERVICE_CHANGE", "STOP_MOVE", "STOP_MOVED", "TRACK_CHANGE", "CANCELLATION", "OTHER_EFFECT"];
  const SEVERE = ["SUSPENSION", "SHUTTLE", "NO_SERVICE", "STATION_CLOSURE", "STOP_CLOSURE"];
  // elevators and escalators out at stations on the corridor (from the MBTA's accessibility alerts)
  const STATIONS = ["place-chels", "place-aport", "place-mvbcl", "place-wimnl", "place-orhte", "place-bomnl", "place-aqucl", "place-state", "place-gover", "place-haecl", "place-pktrm", "place-boyls", "place-armnl", "place-coecl", "place-hymnl", "place-prmnl", "place-symcl", "place-nuniv", "place-mfa", "place-lngmd", "place-brmnl"];
  async function elevatorsTick() {
    const el = $("#elevators"); if (!el) return;
    try {
      const j = await getJSON(mb("/alerts", { "filter[stop]": STATIONS.join(","), "filter[effect]": "ELEVATOR_CLOSURE,ESCALATOR_CLOSURE", "filter[datetime]": "NOW", "fields[alert]": "short_header,header,effect,informed_entity" }));
      const list = (j.data || []).map((a) => { const x = a.attributes || {}; return { elev: x.effect === "ELEVATOR_CLOSURE", text: x.short_header || x.header || "" }; }).sort((a, b) => b.elev - a.elev);
      const ne = list.filter((a) => a.elev).length;
      $("#u-elev").textContent = ne ? ne + " elevator" + (ne > 1 ? "s" : "") + " out" : "All elevators working";
      $("#u-elev").className = "pill " + (ne ? "warn" : "ok");
      el.innerHTML = list.length ? list.slice(0, 6).map((a) => `<li><div><span class="tag ${a.elev ? "warn" : "info"}">${a.elev ? "elevator" : "escalator"}</span></div><div>${esc(a.text)}</div></li>`).join("") + (list.length > 6 ? `<li class="muted">+ ${list.length - 6} more</li>` : "") : `<li class="muted">No elevator or escalator outages at corridor stations.</li>`;
    } catch (e) { el.innerHTML = `<li class="muted">Can't load accessibility alerts right now.</li>`; }
  }
  async function alertsTick() {
    try {
      const j = await getJSON(mb("/alerts", { "filter[route]": C.mbta.alertRoutes.join(","), "filter[datetime]": "NOW", "fields[alert]": "header,short_header,effect,severity,informed_entity,lifecycle" }));
      const all = (j.data || []).map((a) => {
        const x = a.attributes || {};
        const routes = [...new Set((x.informed_entity || []).map((ie) => ie.route).filter((r) => r && C.mbta.alertRoutes.includes(r)))];
        return { effect: x.effect || "", sev: x.severity || 0, text: x.short_header || x.header || "", routes, life: x.lifecycle };
      });
      const main = all.filter((a) => !MINOR.includes(a.effect)).sort((a, b) => b.sev - a.sev);
      const minor = all.length - main.length;
      $("#transit-alerts").innerHTML = main.length ? main.slice(0, 8).map((a) => {
        const lvl = SEVERE.includes(a.effect) && a.life !== "ONGOING" ? "crit" : SEVERE.includes(a.effect) || a.sev >= 5 ? "warn" : "info";
        return `<li><div><span class="tag ${lvl}">${esc(a.effect.replace(/_/g, " ").toLowerCase())}</span>${a.life === "ONGOING" ? `<span class="tag info">ongoing</span>` : ""}${a.routes.map((r) => `<span class="tag info">${esc(r === "Green-E" ? "E" : r)}</span>`).join("")}</div><div>${esc(a.text)}</div></li>`;
      }).join("") + (minor ? `<li class="muted">+ ${minor} accessibility or minor notices</li>` : "")
        : `<li><span class="tag ok">good service</span> No delays or disruptions on your routes.</li>`;
      const LONG = ["ONGOING", "UPCOMING", "ONGOING_UPCOMING"];
      const today = main.filter((a) => !LONG.includes(a.life));
      const longTerm = main.length - today.length;
      const worst = today.some((a) => SEVERE.includes(a.effect)) ? "crit" : today.length ? "warn" : "ok";
      const sub = today.length ? today.length + " active alert" + (today.length > 1 ? "s" : "") + (longTerm ? " · " + longTerm + " long-term" : "")
        : longTerm ? longTerm + " long-term change" + (longTerm > 1 ? "s" : "") + ", no delays" : "Good service";
      setStat("transit", worst === "ok" ? "Normal" : worst === "crit" ? "Disrupted" : "Delays", sub, worst);
      fail("alerts", false);
    } catch (e) {
      $("#transit-alerts").innerHTML = `<li class="muted">Can't load MBTA alerts right now.</li>`;
      setStat("transit", "—", "Alerts unavailable", ""); fail("alerts", true);
    }
  }

  /* ---------- NWS weather + Open-Meteo air quality ---------- */
  const NWS = "https://api.weather.gov";
  const aqiCat = (v) => v == null ? ["—", ""] : v <= 50 ? ["Good", "ok"] : v <= 100 ? ["Moderate", "warn"] : v <= 150 ? ["Unhealthy for sensitive groups", "warn"] : v <= 200 ? ["Unhealthy", "crit"] : ["Very unhealthy", "crit"];
  async function placeWeather(p) {
    const out = { p, alerts: [], periods: [], now: null, aqi: null, pm: null, err: [] };
    try {
      let pts = store.get("cp-nws-" + p.id, null);
      if (!pts) { const j = await getJSON(`${NWS}/points/${p.lat.toFixed(4)},${p.lon.toFixed(4)}`); pts = { f: j.properties.forecast, h: j.properties.forecastHourly }; store.set("cp-nws-" + p.id, pts); }
      const [f, h] = await Promise.all([getJSON(pts.f), getJSON(pts.h)]);
      out.periods = ((f.properties || {}).periods || []).slice(0, 3);
      const hp = (h.properties || {}).periods || [];
      out.now = hp[0] || null;
      out.hours = hp.slice(0, 12).map((x) => ({ t: Date.parse(x.startTime), temp: x.temperature, rain: x.probabilityOfPrecipitation && x.probabilityOfPrecipitation.value != null ? x.probabilityOfPrecipitation.value : null, day: x.isDaytime !== false, sky: x.shortForecast }));
    } catch (e) { out.err.push("forecast"); store.set("cp-nws-" + p.id, null); }
    try {
      const a = await getJSON(`${NWS}/alerts/active?point=${p.lat.toFixed(4)},${p.lon.toFixed(4)}`);
      out.alerts = (a.features || []).map((x) => x.properties || {});
    } catch (e) { out.err.push("alerts"); out.alerts = null; }
    try {
      const q = await getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=us_aqi,pm2_5&timezone=America%2FNew_York`);
      out.aqi = (q.current || {}).us_aqi; out.pm = (q.current || {}).pm2_5;
    } catch (e) { out.err.push("air"); }
    return out;
  }
  // simple condition icons from the forecast words
  const WX = {
    sun: '<circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/></g>',
    moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.8A7 7 0 0 1 15.5 3.5z" fill="currentColor"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    part: '<circle cx="8.5" cy="8.5" r="3.2" fill="currentColor"/><path d="M8.5 2.8v1.4M2.8 8.5h1.4M4.5 4.5l1 1M12.5 4.5l-1 1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M9 19.5h8.5a3.5 3.5 0 0 0 .3-7 4.8 4.8 0 0 0-9.2 1.2A2.9 2.9 0 0 0 9 19.5z" fill="var(--panel-2)" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    rain: '<path d="M7 15h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 15z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    snow: '<path d="M7 14h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><g fill="currentColor"><circle cx="8" cy="18" r="1.1"/><circle cx="12" cy="20" r="1.1"/><circle cx="16" cy="18" r="1.1"/></g>',
    storm: '<path d="M7 14h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 14z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12.5 14.5 10 18.5h3l-1.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    fog: '<path d="M4 9h16M3 13h18M5 17h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    wind: '<path d="M3 9h11a2.5 2.5 0 1 0-2.5-2.5M3 13h15a2.5 2.5 0 1 1-2.5 2.5M3 17h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
  };
  function wxIcon(txt, day = true) {
    const t = String(txt || "").toLowerCase();
    const k = /thunder|t-storm/.test(t) ? "storm" : /snow|sleet|flurr|ice/.test(t) ? "snow" : /rain|shower|drizzle/.test(t) ? "rain" : /fog|haze|mist|smoke/.test(t) ? "fog" : /wind|breezy|blustery/.test(t) ? "wind"
      : /partly|mostly sunny|mostly clear|few clouds/.test(t) ? "part" : /cloud|overcast/.test(t) ? "cloud" : day ? "sun" : "moon";
    return `<svg class="wx" viewBox="0 0 24 24" aria-hidden="true">${WX[k]}</svg>`;
  }
  // the next 12 hours: temperature line over rain-chance bars
  function hoursStrip(H) {
    if (!H || H.length < 4) return "";
    const W = 360, Hh = 64, n = H.length, xs = (i) => 10 + (i * (W - 20)) / (n - 1);
    const temps = H.map((h) => h.temp), lo = Math.min(...temps) - 2, hi = Math.max(...temps) + 2, y = (v) => 8 + (1 - (v - lo) / (hi - lo || 1)) * 30;
    const bars = H.map((h, i) => (h.rain ? `<rect x="${(xs(i) - 7).toFixed(1)}" y="${(60 - h.rain * 0.18).toFixed(1)}" width="14" height="${(h.rain * 0.18).toFixed(1)}" rx="2" class="rain"/>` : "")).join("");
    const line = H.map((h, i) => (i ? "L" : "M") + xs(i).toFixed(1) + " " + y(h.temp).toFixed(1)).join("");
    const lbl = H.map((h, i) => (i % 3 === 0 ? `<text x="${xs(i).toFixed(1)}" y="${(y(h.temp) - 4).toFixed(1)}" text-anchor="middle" class="tt">${h.temp}°</text>` : "")).join("");
    const hrs = H.map((h, i) => (i % 3 === 0 ? `<span style="left:${((xs(i) / W) * 100).toFixed(1)}%">${new Date(h.t).toLocaleTimeString("en-US", { hour: "numeric", timeZone: "America/New_York" }).replace(" ", "").toLowerCase()}</span>` : "")).join("");
    const maxRain = Math.max(...H.map((h) => h.rain || 0));
    return `<div class="hrs"><svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" aria-hidden="true">${bars}<path d="${line}" class="tl"/>${lbl}</svg><div class="hx">${hrs}</div>
      <div class="hn">Next 12 hours: ${Math.min(...temps)}° to ${Math.max(...temps)}°${maxRain ? ", rain chance up to " + maxRain + "%" : ", dry"}</div></div>`;
  }
  async function weatherTick() {
    const res = await Promise.all(C.places.map(placeWeather));
    window.__pulseWx = res.map((r) => ({ id: r.p.id, name: r.p.name, now: r.now, alerts: r.alerts || [] })); document.dispatchEvent(new Event("pulse:stat"));
    $("#weather").innerHTML = res.map((r) => {
      const [cat, lvl] = aqiCat(r.aqi);
      const al = r.alerts && r.alerts.length ? r.alerts.map((a) => `<div style="margin-top:6px"><span class="tag ${/Warning/i.test(a.event) ? "crit" : "warn"}">${esc(a.event)}</span><span class="muted">${esc(a.headline || "")}</span></div>`).join("") : "";
      return `<div class="place"><h3>${esc(r.p.name)}</h3>
        ${r.now ? `<div class="now">${wxIcon(r.now.shortForecast, r.now.isDaytime !== false)}<span class="temp">${esc(r.now.temperature)}°${esc(r.now.temperatureUnit || "F")}</span><span>${esc(r.now.shortForecast)}</span><span class="muted">Wind ${esc(r.now.windSpeed)} ${esc(r.now.windDirection || "")}</span></div>` : `<div class="muted">Forecast unavailable right now.</div>`}
        ${al}
        ${hoursStrip(r.hours)}
        ${r.periods.length ? `<div class="fc">${r.periods.map((pd) => `<div><span class="muted">${esc(pd.name)}</span>${wxIcon(pd.shortForecast, pd.isDaytime !== false)}<b>${esc(pd.temperature)}°</b>${esc(pd.shortForecast)}</div>`).join("")}</div>` : ""}
        <div class="aqi">Air quality: ${r.aqi != null ? `<span class="tag ${lvl}">AQI ${Math.round(r.aqi)}</span>${esc(cat)} <span class="muted">· regional estimate</span>` : `<span class="muted">unavailable</span>`}</div></div>`;
    }).join("");
    const alertsKnown = res.filter((r) => r.alerts);
    const allAlerts = alertsKnown.flatMap((r) => r.alerts);
    const uniq = [...new Set(allAlerts.map((a) => a.event))];
    if (!alertsKnown.length) setStat("nws", "—", "Unavailable", "");
    else setStat("nws", uniq.length ? uniq.length + " active" : "None", uniq.length ? uniq.slice(0, 2).join(", ") : "No watches or warnings", uniq.some((e) => /Warning/i.test(e)) ? "crit" : uniq.length ? "warn" : "ok");
    const aqis = res.map((r) => r.aqi).filter((v) => v != null);
    if (aqis.length) { const w = Math.max(...aqis); const [cat, lvl] = aqiCat(w); setStat("aqi", "AQI " + Math.round(w), cat + " (worst on corridor)", lvl); }
    else setStat("aqi", "—", "Unavailable", "");
    const bad = res.every((r) => r.err.length >= 3);
    stamp("#u-weather", !bad); fail("weather", bad);
  }

  /* ---------- map ---------- */
  let map = null, quakeLayer = null, eventLayer = null;
  function initMap() {
    if (!window.L) { $("#map").innerHTML = `<p class="muted" style="padding:12px">The map library didn't load. The lists below still update.</p>`; return; }
    map = L.map("map", { worldCopyJump: true, minZoom: 1, zoomControl: true }).setView([25, 10], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 10, className: "dark-tiles",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    quakeLayer = L.layerGroup().addTo(map);
    eventLayer = L.layerGroup().addTo(map);
    C.places.forEach((p) => L.circleMarker([p.lat, p.lon], { radius: 4, color: "#58c4d8", weight: 2, fillOpacity: 1 }).addTo(map).bindPopup(esc(p.name)));
  }

  /* ---------- USGS earthquakes ---------- */
  async function quakesTick() {
    try {
      const j = await getJSON("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson");
      const qs = (j.features || []).map((f) => ({ ...(f.properties || {}), c: (f.geometry || {}).coordinates || [] })).filter((q) => q.mag != null);
      qs.sort((a, b) => b.mag - a.mag);
      $("#quakes").innerHTML = qs.length ? qs.slice(0, 8).map((q) => {
        const col = q.mag >= 7 ? "var(--crit)" : q.mag >= 6 ? "var(--warn)" : "var(--ink)";
        return `<li><div class="row"><span class="mag" style="color:${col}">${q.mag.toFixed(1)}</span><a href="${esc(web(q.url))}" target="_blank" rel="noopener">${esc(q.place || "Unknown location")}</a></div>
          <span class="meta">${ago(q.time)}${q.tsunami ? " · tsunami flag" : ""}${q.alert ? " · PAGER " + esc(q.alert) : ""}${q.c[2] != null ? " · depth " + Math.round(q.c[2]) + " km" : ""}</span></li>`;
      }).join("") : `<li class="muted">No M4.5+ earthquakes in the last 24 hours.</li>`;
      if (quakeLayer) {
        quakeLayer.clearLayers();
        qs.forEach((q) => { if (q.c.length < 2) return;
          L.circleMarker([q.c[1], q.c[0]], { radius: Math.max(3, (q.mag - 4) * 4), color: "#ff5c62", weight: 1, fillOpacity: .45 })
            .bindPopup(`<b>M${q.mag.toFixed(1)}</b><br>${esc(q.place || "")}<br><span style="opacity:.7">${ago(q.time)}</span>`).addTo(quakeLayer); });
      }
      const big = qs.filter((q) => q.mag >= 6).length;
      setStat("quakes", qs.length + " M4.5+", qs.length ? "Largest M" + qs[0].mag.toFixed(1) : "Quiet", qs.some((q) => q.mag >= 7) ? "crit" : big ? "warn" : "ok");
      stamp("#u-hazards", true); fail("quakes", false);
    } catch (e) { $("#quakes").innerHTML = `<li class="muted">USGS feed unavailable right now.</li>`; setStat("quakes", "—", "Unavailable", ""); stamp("#u-hazards", false); fail("quakes", true); }
  }

  /* ---------- NASA EONET natural events ---------- */
  async function eonetTick() {
    try {
      const j = await getJSON("https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=14&limit=80");
      const ev = (j.events || []).map((e) => {
        const geo = e.geometry || []; const g = geo[geo.length - 1] || {};
        let c = g.coordinates || [];
        while (Array.isArray(c[0])) c = c[0];
        return { title: e.title, cat: ((e.categories || [])[0] || {}).title || "Event", date: Date.parse(g.date || 0), c, link: ((e.sources || [])[0] || {}).url };
      }).filter((e) => e.c.length >= 2);
      ev.sort((a, b) => b.date - a.date);
      $("#eonet").innerHTML = ev.length ? ev.slice(0, 8).map((e) => `<li><div><span class="tag warn">${esc(e.cat)}</span>${e.link ? `<a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.title)}</a>` : esc(e.title)}</div><span class="meta">${e.date ? ago(e.date) : ""}</span></li>`).join("") : `<li class="muted">No open events reported.</li>`;
      if (eventLayer) {
        eventLayer.clearLayers();
        ev.forEach((e) => L.circleMarker([e.c[1], e.c[0]], { radius: 4, color: "#f2a43a", weight: 1, fillOpacity: .7 }).bindPopup(`<b>${esc(e.cat)}</b><br>${esc(e.title)}`).addTo(eventLayer));
      }
      fail("eonet", false);
    } catch (e) { $("#eonet").innerHTML = `<li class="muted">NASA EONET unavailable right now.</li>`; fail("eonet", true); }
  }

  /* ---------- NOAA SWPC planetary K index ---------- */
  async function kpTick() {
    try {
      const j = await getJSON("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json");
      let rows = Array.isArray(j) ? j : [];
      let last;
      if (Array.isArray(rows[0])) { const hdr = rows[0]; const ki = hdr.indexOf("Kp"); const ti = hdr.indexOf("time_tag"); const r = rows[rows.length - 1]; last = { kp: parseFloat(r[ki >= 0 ? ki : 1]), t: r[ti >= 0 ? ti : 0] }; }
      else { const r = rows[rows.length - 1] || {}; last = { kp: parseFloat(r.Kp ?? r.kp_index ?? r.estimated_kp), t: r.time_tag }; }
      if (!isFinite(last.kp)) throw new Error("no Kp");
      const g = last.kp >= 9 ? "G5" : last.kp >= 8 ? "G4" : last.kp >= 7 ? "G3" : last.kp >= 6 ? "G2" : last.kp >= 5 ? "G1" : null;
      const lvl = last.kp >= 7 ? "crit" : last.kp >= 5 ? "warn" : "ok";
      $("#kp").innerHTML = `<div class="kp"><span class="v">Kp ${last.kp.toFixed(1)}</span><span class="tag ${lvl}">${g ? g + " geomagnetic storm" : "No storm"}</span><span class="muted">${last.kp >= 6 ? "Aurora possible at New England latitudes." : "Quiet to unsettled conditions."}</span></div>`;
      setStat("kp", "Kp " + last.kp.toFixed(1), g ? g + " storm" : "Quiet", lvl); fail("kp", false);
    } catch (e) { $("#kp").innerHTML = `<span class="muted">NOAA space weather unavailable right now.</span>`; setStat("kp", "—", "Unavailable", ""); fail("kp", true); }
  }

  /* ---------- GDELT conflict reporting ---------- */
  const GD = "https://api.gdeltproject.org/api/v2/doc/doc";
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const gdDate = (s) => { const m = /^(\d{4})(\d{2})(\d{2})T?(\d{2})(\d{2})(\d{2})/.exec(s || ""); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null; };
  function spark(points) {
    const W = 600, H = 70, L = 4, R = 4, T = 6, B = 16;
    if (points.length < 2) return "";
    const max = Math.max(...points.map((p) => p.v)) || 1;
    const x = (i) => L + (W - L - R) * i / (points.length - 1);
    const y = (v) => T + (H - T - B) * (1 - v / max);
    const d = points.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p.v).toFixed(1)).join("");
    const first = new Date(points[0].t), last = new Date(points[points.length - 1].t);
    const lab = (dt) => dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Seven-day volume of conflict reporting">
      <path d="${d}L${x(points.length - 1)},${H - B}L${x(0)},${H - B}Z" fill="#f2a43a" opacity=".12"/>
      <path d="${d}" fill="none" stroke="#f2a43a" stroke-width="2" vector-effect="non-scaling-stroke"/>
      <text x="${L}" y="${H - 3}">${lab(first)}</text><text x="${W - R}" y="${H - 3}" text-anchor="end">${lab(last)} · share of global news coverage</text></svg>`;
  }
  function renderArticles(arts) {
    $("#conflict").innerHTML = arts.length ? arts.slice(0, 12).map((a) => `<li><a href="${esc(web(a.url))}" target="_blank" rel="noopener">${esc(a.title)}</a><span class="meta">${esc(a.domain || "")}${a.country ? " · " + esc(a.country) : ""}${a.seen ? " · " + ago(a.seen) : ""}</span></li>`).join("")
      : `<li class="muted">No matching reports in the last 24 hours.</li>`;
  }
  function conflictStat(ratio, count) {
    if (ratio != null) {
      const lvl = ratio >= 1.5 ? "crit" : ratio >= 1.15 ? "warn" : "ok";
      setStat("conflict", ratio >= 1.15 ? "Elevated" : ratio <= 0.85 ? "Below normal" : "Normal", `Last day ${ratio.toFixed(1)}× the 7-day average`, lvl);
    } else if (count != null) setStat("conflict", count + " reports", "Last 24 h · trend unavailable", "");
    else if (!STAT.conflict) setStat("conflict", "—", "Unavailable", "");
  }
  const RELEVANT = /\b(air ?strikes?|missiles?|shell(ing|ed|s)?|drones?|rockets?|bomb(s|ing|ed)?|strikes?|attacks?|offensive|troops|soldiers|militar(y|ia)|war|clash(es)?|killed|fighting|artillery|invasion|ceasefire|frontline|insurgents?|militants?|gunmen)\b/i;
  const JUNK = /page \d+ of \d+|\bstocks?\b|\bshares\b|crude|oil price|box office|\bsports?\b/i;
  async function conflictTick() {
    // Prefer the hourly server snapshot: it's steadier than asking GDELT from every browser.
    const snap = PULSE && PULSE.latest && PULSE.latest.conflict;
    const fresh = snap && Date.now() - Date.parse(PULSE.latest.t) < 2 * 3600e3;
    if (fresh && (snap.articles.length || snap.timeline.length)) {
      renderArticles(snap.articles);
      if (snap.timeline.length) $("#conflict-chart").innerHTML = spark(snap.timeline);
      conflictStat(snap.ratio, snap.count);
      $("#u-conflict").className = "upd"; $("#u-conflict").textContent = "Hourly snapshot · " + ago(Date.parse(PULSE.latest.t));
      fail("conflict", false);
      return;
    }
    const q = C.conflictQuery + " sourcelang:english";
    let count = null, ratio = null;
    try {
      const j = await getJSON(`${GD}?query=${encodeURIComponent(q)}&mode=artlist&format=json&maxrecords=100&timespan=24h&sort=datedesc`, 20000);
      const seen = new Set();
      const arts = (j.articles || []).filter((a) => { const title = a.title || ""; const k = title.toLowerCase().slice(0, 60); if (!k || seen.has(k) || !RELEVANT.test(title) || JUNK.test(title)) return false; seen.add(k); return true; })
        .map((a) => ({ title: a.title, url: a.url, domain: a.domain, country: a.sourcecountry, seen: gdDate(a.seendate) }));
      count = arts.length; renderArticles(arts);
      stamp("#u-conflict", true); fail("conflict", false);
    } catch (e) {
      if (snap && snap.articles.length) { renderArticles(snap.articles); $("#u-conflict").textContent = "Last snapshot · " + ago(Date.parse(PULSE.latest.t)); }
      else { $("#conflict").innerHTML = `<li class="muted">GDELT is unavailable right now. It limits requests, so this retries in a few minutes.</li>`; stamp("#u-conflict", false); }
      fail("conflict", true);
    }
    await wait(6000); // GDELT asks for at least 5 s between requests
    try {
      const url = `${GD}?query=${encodeURIComponent(q)}&mode=timelinevol&format=json&timespan=7d`;
      let t;
      try { t = await getJSON(url, 25000); } catch (e1) { await wait(15000); t = await getJSON(url, 25000); }
      const series = ((t.timeline || [])[0] || {}).data || [];
      const pts = series.map((d) => ({ t: gdDate(d.date), v: +d.value || 0 })).filter((p) => p.t);
      $("#conflict-chart").innerHTML = spark(pts);
      if (pts.length > 8) {
        const recent = pts.slice(-Math.max(1, Math.round(pts.length / 7)));
        const avg = (a) => a.reduce((s, p) => s + p.v, 0) / a.length;
        ratio = avg(recent) / (avg(pts) || 1);
      }
    } catch (e) {
      console.warn("GDELT timeline", e);
      if (snap && snap.timeline.length) { $("#conflict-chart").innerHTML = spark(snap.timeline); ratio = snap.ratio; }
    }
    conflictStat(ratio, count ?? (snap ? snap.count : null));
  }

  /* ---------- hourly history (Netlify collector) ---------- */
  async function pulseTick() {
    try { PULSE = await getJSON("/api/pulse?days=7", 10000); } catch (e) { PULSE = PULSE || null; }
    renderTrends(); renderStrip();
  }
  function mini(rows, key, color, fmt) {
    const pts = rows.map((r) => ({ t: Date.parse(r.t), v: r[key] })).filter((p) => p.v != null && isFinite(p.v));
    if (pts.length < 2) return { svg: "", pts };
    const W = 300, H = 60, T = 4, B = 4;
    const fit = ["brent", "vix", "risk"].includes(key); // prices and scores: scale to their own range, not from zero
    const lo = fit ? Math.min(...pts.map((p) => p.v)) * 0.97 : Math.min(...pts.map((p) => p.v), 0), hi = Math.max(...pts.map((p) => p.v)) || 1;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t || t0 + 1;
    const x = (t) => (W * (t - t0)) / (t1 - t0 || 1);
    const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
    const d = pts.map((p, i) => (i ? "L" : "M") + x(p.t).toFixed(1) + "," + y(p.v).toFixed(1)).join("");
    const last = pts[pts.length - 1];
    return { pts, svg: `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}L${x(last.t)},${H - B}L0,${H - B}Z" fill="${color}" opacity=".12"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="${x(last.t)}" cy="${y(last.v)}" r="3" fill="${color}"/></svg>` };
  }
  // 7 days from the hourly history; 90 days and a year from the daily rollups
  let RANGE = store.get("cp-range", "7d");
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-range]"); if (!b) return; RANGE = b.dataset.range; store.set("cp-range", RANGE); document.querySelectorAll("[data-range]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.range === RANGE)); renderTrends(); });
  function renderTrends() {
    const el = $("#trends"); if (!el) return;
    document.querySelectorAll("[data-range]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.range === RANGE));
    const long = RANGE !== "7d", days = RANGE === "1y" ? 366 : 90;
    const daily = ((PULSE && PULSE.daily) || []).map((r) => ({ ...r, t: r.d + "T17:00:00Z" })).filter((r) => Date.now() - Date.parse(r.t) < days * 864e5);
    const rows = long ? daily : (PULSE && PULSE.history) || [];
    const upd = $("#u-trends");
    if (!PULSE) { upd.className = "upd err"; upd.textContent = "Collector not reachable"; el.innerHTML = `<p class="muted">Trends appear once the hourly collector is running on Netlify.</p>`; return; }
    upd.className = "upd"; upd.textContent = PULSE.latest ? "Collector ran " + ago(Date.parse(PULSE.latest.t)) : "Waiting for first run";
    if (long && rows.length < 3) { el.innerHTML = `<p class="muted">Daily history started ${daily.length ? "on " + esc(daily[0].d) : "today"}: ${rows.length} day${rows.length === 1 ? "" : "s"} so far. The ${RANGE === "1y" ? "year" : "90-day"} view fills in as days pass; the full record is also archived every hour in the repository's data branch.</p>`; return; }
    if (rows.length < 3) { el.innerHTML = `<p class="muted">Collecting history: ${rows.length} of 24 hours so far. Trends fill in over the first day, and comparisons to a typical week after 7 days.</p>`; return; }
    const defs = [
      ["ta", "Transit alerts (today's)", "var(--warn)", (v) => String(Math.round(v))],
      ["cv", "Conflict coverage", "var(--amber)", (v) => v.toFixed(2) + "%"],
      ["qc", "Earthquakes M4.5+ in 24 h", "var(--crit)", (v) => String(Math.round(v))],
      ["aqi", "Worst AQI on corridor", "var(--ok)", (v) => String(Math.round(v))],
      ["kp", "Kp index", "var(--cyan)", (v) => v.toFixed(1)]
    ].concat(long ? [
      ["brent", "Brent crude ($)", "var(--cyan)", (v) => "$" + v.toFixed(0)],
      ["vix", "Market fear (VIX)", "var(--crit)", (v) => v.toFixed(1)],
      ["risk", "Top country risk score", "var(--amber)", (v) => String(Math.round(v))]
    ] : []);
    if (long) defs[0][1] = "Transit alerts (daily peak)";
    el.innerHTML = defs.map(([k, label, color, fmt]) => {
      const m = mini(rows, k, color, fmt);
      if (!m.pts.length) return `<div class="trend"><div class="k">${label}</div><div class="muted">No data yet</div></div>`;
      const now = m.pts[m.pts.length - 1].v, avg = m.pts.reduce((s, p) => s + p.v, 0) / m.pts.length;
      const diff = avg ? (now - avg) / avg : 0;
      const cmp = Math.abs(diff) < 0.15 ? "about typical" : diff > 0 ? Math.round(diff * 100) + "% above average" : Math.round(-diff * 100) + "% below average";
      return `<div class="trend"><div class="k">${label}</div><div class="tv">${fmt(now)} <span class="muted">${cmp}</span></div>${m.svg}<div class="meta">${long ? (RANGE === "1y" ? "1-year" : "90-day") : "7-day"} avg ${fmt(avg)} · ${m.pts.length} ${long ? "days" : "h"} of data</div></div>`;
    }).join("");
  }

  /* ---------- start ---------- */
  async function startTransit() {
    await loadRoutes();
    await Promise.all(boards.map(loadStops));
    renderBoards();
    loop(transitTick, C.refresh.transit);
    loop(alertsTick, 60);
    loop(elevatorsTick, 300);
  }
  renderStrip();
  loop(clocks, 1);
  initMap();
  startTransit();
  loop(weatherTick, C.refresh.weather);
  loop(quakesTick, C.refresh.global);
  loop(eonetTick, C.refresh.global);
  loop(kpTick, C.refresh.global);
  pulseTick().then(() => { loop(conflictTick, C.refresh.global); setInterval(pulseTick, 600 * 1000); });
})();
