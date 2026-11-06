/* Corridor Pulse: "What changed" and "Corridor right now".
   Changes come from /api/changes, local data from /api/local, MBTA vehicles straight from the MBTA. */
(function () {
  "use strict";
  const C = window.CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tz = { timeZone: "America/New_York" };
  const hm = (t) => new Date(t).toLocaleTimeString("en-US", { ...tz, hour: "numeric", minute: "2-digit" });
  const dayLabel = (t) => { const d = new Date(t), now = new Date(); const same = d.toLocaleDateString("en-US", tz) === now.toLocaleDateString("en-US", tz); return same ? hm(t) : d.toLocaleDateString("en-US", { ...tz, weekday: "short" }) + " " + hm(t); };
  const ago = (t) => { const m = Math.round((Date.now() - (typeof t === "number" ? t : Date.parse(t))) / 6e4); if (!isFinite(m)) return ""; if (m < 60) return m + " min ago"; if (m < 2880) return Math.round(m / 60) + " h ago"; return Math.round(m / 1440) + " d ago"; };
  async function getJSON(url, ms = 12000) { const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { Accept: "application/json, application/vnd.api+json" } }); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const KIND = { weather: "Weather", transit: "MBTA", air: "Air", quake: "Quake", space: "Space", conflict: "Conflict", shipping: "Shipping", energy: "Oil", sea: "At sea", storm: "Storm", water: "Panama", tide: "Tide", river: "Rivers", disaster: "Disaster", advisory: "Advisory", internet: "Internet", markets: "Markets", convergence: "Warning signs", city: "Chelsea", brief: "Brief", garden: "Garden", snow: "Snow", grid: "Grid", harbor: "Harbor", status: "Sources" };

  /* ---------- headline: one sentence on what matters right now ---------- */
  const LAST = { changes: null, local: null, ship: null };
  function thesis() {
    const el = $("#thesis"); if (!el) return;
    const bits = [], ST = window.__pulseStat || {}, WX = window.__pulseWx || [];
    const ch = WX.find((w) => w.id === "chelsea") || WX[0];
    if (ch && ch.now) bits.push(`Chelsea is <em>${esc(ch.now.temperature)}°</em> and ${esc(String(ch.now.shortForecast || "").toLowerCase())}`);
    const al = WX.flatMap((w) => w.alerts || []).map((a) => a.event); const uniqAl = [...new Set(al)];
    if (uniqAl.length) bits.push(`a <span class="${uniqAl.some((e) => /Warning/i.test(e)) ? "bad" : ""}">${esc(uniqAl[0].toLowerCase())}</span> is in effect`);
    const t = ST.transit;
    if (t && t.lvl) bits.push(t.lvl === "ok" ? `the T is <span class="good">running normally</span>` : t.lvl === "crit" ? `the T has <span class="bad">a major disruption</span>` : `the T has <em>delays</em>`);
    const T = LAST.local && LAST.local.tide;
    if (T && T.ft != null) bits.push(T.flood ? `Boston Harbor is at <span class="bad">${T.ft.toFixed(1)} ft, ${esc(T.flood)} flooding</span>` : T.nextHighFlood ? `the next high tide reaches <span class="bad">flood stage</span>` : `the harbor is at <em>${T.ft.toFixed(1)} ft</em> and ${esc(T.trend || "steady")}`);
    const down = LAST.ship ? Object.entries(LAST.ship.traffic || {}).filter(([, v]) => v && v.status === "disrupted").map(([k]) => SHIPNAME[k] || k) : [];
    if (down.length) bits.push(`shipping is <span class="bad">down sharply</span> at ${esc(down.slice(0, 2).join(" and "))}`);
    if (!bits.length) { el.textContent = "Checking the corridor…"; return; }
    const first = bits[0].charAt(0).toUpperCase() + bits[0].slice(1);
    const rest = bits.slice(1);
    el.innerHTML = first + (rest.length ? ", " + (rest.length > 1 ? rest.slice(0, -1).join(", ") + " and " + rest[rest.length - 1] : rest[0]) : "") + ".";
  }
  document.addEventListener("pulse:stat", thesis);

  /* ---------- Sea lanes: the chokepoint ledger in one row ---------- */
  const SHIPNAME = { hormuz: "Hormuz", malacca: "Malacca", bab: "Bab el-Mandeb", suez: "Suez", cape: "the Cape", panama: "Panama", taiwan: "the Taiwan Strait", turkish: "the Turkish Straits", danish: "the Danish Straits", gibraltar: "Gibraltar", dover: "Dover" };
  const STLBL = { normal: "Normal", reduced: "Below normal", disrupted: "Down sharply", surge: "Surging" }, SEV = { disrupted: 0, reduced: 1, surge: 2, normal: 3 };
  async function seaTick() {
    const el = $("#sea"); if (!el) return;
    try {
      const j = await getJSON("/api/shipping"); const S = j.shipping, M = j.meta || {}; LAST.ship = S; thesis();
      if (!S) throw new Error("none");
      const cps = (M.chokepoints || []).map((c) => ({ ...c, tr: (S.traffic || {})[c.id] })).filter((c) => c.tr).sort((a, b) => SEV[a.tr.status] - SEV[b.tr.status]);
      const b = S.prices && S.prices.brent;
      el.innerHTML = cps.map((c) => `<a class="${esc(c.tr.status)}" href="/shipping.html"><b>${esc(c.name.replace(/^Strait of /, "").replace(/ of Good Hope$/, " of Good Hope"))}</b><span>${esc(STLBL[c.tr.status])}${c.tr.vsBase != null ? " · " + (c.tr.vsBase >= 1 ? "+" : "−") + Math.abs(Math.round((c.tr.vsBase - 1) * 100)) + "%" : ""}</span></a>`).join("")
        + `<a class="more" href="/shipping.html"><b>Open the map →</b><span>${b ? "Brent $" + b.value.toFixed(0) + (b.ch30 != null ? ", " + (b.ch30 >= 0 ? "+" : "−") + Math.abs(b.ch30).toFixed(0) + "% this month" : "") : "Map, prices, incidents"}</span></a>`;
      $("#u-sea").textContent = "vs. 2023 traffic · updated " + ago(S.t);
    } catch (e) { el.innerHTML = '<p class="muted">Shipping data isn’t in yet. <a href="/shipping.html">Open Global Watch</a>.</p>'; }
  }

  /* ---------- What changed ---------- */
  // the week at a glance: every change as a dot by day and how serious it was; chips filter the list by kind
  let CFILTER = null;
  function changesTimeline(all) {
    let tl = $("#changes-tl"); const el = $("#changes"); if (!el) return;
    if (!tl) { tl = document.createElement("div"); tl.id = "changes-tl"; tl.className = "ctl-wrap"; el.parentNode.insertBefore(tl, el);
      tl.addEventListener("click", (e) => { const b = e.target.closest("[data-ckind]"); if (b) { CFILTER = b.dataset.ckind === CFILTER || b.dataset.ckind === "" ? null : b.dataset.ckind; changesTick(true); return; }
        const d = e.target.closest("[data-cid]"); if (d) { const li = el.querySelector('[data-cid="' + d.dataset.cid + '"]'); if (!li) { CFILTER = null; el.classList.add("all"); changesTick(true); } setTimeout(() => { const x = el.querySelector('[data-cid="' + d.dataset.cid + '"]'); if (x) { x.scrollIntoView({ behavior: "smooth", block: "center" }); x.classList.add("flash"); setTimeout(() => x.classList.remove("flash"), 1600); } }, 50); } }); }
    if (!all.length) { tl.innerHTML = ""; return; }
    const now = Date.now(), X = (t) => 100 - ((now - Date.parse(t)) / (7 * 864e5)) * 100, LANE = { crit: 18, warn: 46, info: 72, ok: 72 };
    let grid = ""; for (let d = 0; d <= 7; d++) { const x = 100 - (d / 7) * 100, day = new Date(now - d * 864e5).toLocaleDateString("en-US", { weekday: "short", timeZone: "America/New_York" }); grid += `<i class="g" style="left:${x}%"></i>` + (d < 7 ? `<em style="left:${x}%">${d === 0 ? "now" : day}</em>` : ""); }
    const dots = all.filter((e) => now - Date.parse(e.t) < 7 * 864e5).map((e) => `<button type="button" data-cid="${all.indexOf(e)}" class="dot ${esc(e.sev)}${CFILTER && e.kind !== CFILTER ? " dim" : ""}" style="left:${X(e.t).toFixed(2)}%;top:${LANE[e.sev] || 72}%" title="${esc(dayLabel(e.t) + " · " + e.title)}" aria-label="${esc(dayLabel(e.t) + " · " + e.title)}"></button>`).join("");
    const kinds = {}; for (const e of all) kinds[e.kind] = (kinds[e.kind] || 0) + 1;
    tl.innerHTML = `<div class="ctl" role="group" aria-label="Changes over the last seven days">${grid}${dots}</div>
      <div class="ckinds" role="group" aria-label="Filter by kind"><button type="button" data-ckind="" aria-pressed="${!CFILTER}">All ${all.length}</button>${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button type="button" data-ckind="${esc(k)}" aria-pressed="${CFILTER === k}">${esc(KIND[k] || k)} ${n}</button>`).join("")}</div>`;
  }
  async function changesTick(useLast) {
    const el = $("#changes"); if (!el) return;
    try {
      const j = useLast === true && LAST.changes ? { changes: LAST.changes } : await getJSON("/api/changes");
      const ALL = j.changes || []; LAST.changes = ALL; thesis(); changesTimeline(ALL);
      const list = (CFILTER ? ALL.filter((e) => e.kind === CFILTER) : ALL).slice(0, CFILTER || el.classList.contains("all") ? 80 : 14);
      el.innerHTML = list.length ? list.map((e) => `<li class="${esc(e.sev)}" data-cid="${ALL.indexOf(e)}"><span class="when">${esc(dayLabel(e.t))}</span>
        <span class="what"><span class="kind">${esc(KIND[e.kind] || e.kind)}</span><b>${esc(e.title)}</b>${e.detail ? `<span>${esc(e.detail)}</span>` : ""}</span>
        <span class="go">${e.link ? `<a href="${esc(e.link)}">View</a>` : ""}${e.sim ? `<a class="try" href="/simulator/#shock=${encodeURIComponent(e.sim)}">Try it</a>` : ""}</span></li>`).join("")
        : '<li class="muted empty">Nothing notable has changed in the last week. New alerts, flood tides, chokepoint moves and oil jumps will show up here.</li>';
      $("#u-changes").textContent = list.length ? "Last change " + ago(list[0].t) : "";
    } catch (e) { el.innerHTML = '<li class="muted empty">The change log isn’t available right now. It fills in once the collectors have run twice.</li>'; }
  }

  /* ---------- Corridor right now ---------- */
  const show = { mbta: true, bikes: true, planes: true, water: true, b311: true, air: true };
  const AQC = (a) => (a == null ? "#7f8ea0" : a <= 50 ? "#4cc38a" : a <= 100 ? "#f2c14a" : a <= 150 ? "#f28c3a" : a <= 200 ? "#ff5c62" : "#b04cd8");
  const AQT = (a) => (a <= 50 ? "Good" : a <= 100 ? "Moderate" : a <= 150 ? "Unhealthy for sensitive groups" : a <= 200 ? "Unhealthy" : "Very unhealthy");
  let map = null; const L_ = {};
  function initMap() {
    if (!window.L || !$("#cmap")) return;
    map = L.map("cmap", { zoomControl: true, scrollWheelZoom: false }).fitBounds([[42.326, -71.118], [42.402, -71.012]]);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: "dark-tiles", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    for (const k of Object.keys(show)) L_[k] = L.layerGroup().addTo(map);
    map.on("click", () => map.scrollWheelZoom.enable());
  }
  document.querySelectorAll(".chip[data-cl]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.cl; show[k] = !show[k]; b.setAttribute("aria-pressed", show[k]);
    if (map && L_[k]) { if (show[k]) L_[k].addTo(map); else map.removeLayer(L_[k]); }
  }));

  const RCOL = { Blue: "#3f7ee8", "Green-E": "#00a651", SL3: "#7c878e", Orange: "#ed8b00", Red: "#da291c" };
  async function mbtaTick() {
    if (!map) return;
    const routes = ((C.mbta && C.mbta.alertRoutes) || ["111", "Blue", "Green-E", "SL3"]).join(",");
    const q = new URLSearchParams({ "filter[route]": routes, "fields[vehicle]": "latitude,longitude,bearing,label,current_status" });
    if (C.mbta && C.mbta.apiKey) q.set("api_key", C.mbta.apiKey);
    try {
      const j = await getJSON("https://api-v3.mbta.com/vehicles?" + q);
      L_.mbta.clearLayers();
      for (const v of j.data || []) {
        const a = v.attributes || {}, r = ((v.relationships || {}).route || {}).data || {}; if (a.latitude == null) continue;
        const col = RCOL[r.id] || "#ffc72c";
        L.marker([a.latitude, a.longitude], { icon: L.divIcon({ className: "", html: `<div class="veh-icon" style="background:${col}"></div>`, iconSize: [12, 12] }), keyboard: false })
          .bindTooltip(esc((r.id || "") + (a.label ? " · " + a.label : "") + (a.current_status === "STOPPED_AT" ? " · stopped" : ""))).addTo(L_.mbta);
      }
    } catch (e) {}
  }

  function spark(pts, lines) {
    if (!pts || pts.length < 2) return "";
    const v = pts.map((p) => p[1]), lo = Math.min(...v, ...lines.map((l) => l.v)) - 0.5, hi = Math.max(...v, ...lines.map((l) => l.v)) + 0.5, n = v.length, W = 200, H = 40;
    const y = (x) => H - 2 - ((x - lo) / (hi - lo || 1)) * (H - 4);
    const d = v.map((x, i) => (i ? "L" : "M") + ((i / (n - 1)) * W).toFixed(1) + " " + y(x).toFixed(1)).join("");
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${lines.map((l) => `<line x1="0" x2="${W}" y1="${y(l.v).toFixed(1)}" y2="${y(l.v).toFixed(1)}" stroke="${l.c}" stroke-dasharray="4 3" stroke-width="1"/>`).join("")}<path d="${d}" fill="none" stroke="${css("--cyan")}" stroke-width="1.6"/></svg>`;
  }
  async function localTick() {
    const side = $("#cside"); if (!side) return;
    let D = null;
    try { D = (await getJSON("/api/local")).local; } catch (e) {}
    LAST.local = D; thesis();
    if (!D) { side.innerHTML = '<p class="muted">Local data isn’t in yet. It appears within 10 minutes of the first deploy.</p>'; $("#u-local").textContent = ""; return; }
    const cards = [];
    const T = D.tide;
    if (T) {
      const fl = T.flood ? `<span class="pill ${T.flood === "minor" ? "warn" : "crit"}">${esc(T.flood)} flooding</span>` : "";
      const nh = T.nextHigh ? `Next high tide ${esc(dayLabel(T.nextHigh.t))}: <b>${T.nextHigh.ft.toFixed(1)} ft</b>${T.nextHighFlood ? ` (${esc(T.nextHighFlood)} flood stage)` : ""}` : "";
      cards.push(`<div class="ccard"><h3>Boston Harbor tide <small>NOAA · ${esc(ago(T.t))}</small></h3><div class="big">${T.ft != null ? T.ft.toFixed(1) : "—"} <small>ft ${esc(T.trend || "")}</small> ${fl}</div>
        ${spark(T.pts, [{ v: T.stages.minor, c: css("--warn") }])}<p>${nh}</p><p>Minor flooding starts around ${T.stages.minor} ft on this gauge.</p></div>`);
    }
    const AR = D.air;
    if (AR) cards.push(`<div class="ccard"><h3>Neighborhood air <small>PurpleAir · ${esc(ago(D.airAt))}</small></h3><div class="big" style="color:${AQC(AR.median)}">${AR.median} <small>median AQI · ${esc(AQT(AR.median))}</small></div>
      <p>${AR.n} outdoor sensors. Highest: ${AR.max} at ${esc(AR.worst)}. Sensor readings run a little high next to official monitors.</p></div>`);
    const B = D.bikes;
    if (B) {
      const nm = { chelsea: "Chelsea", maverick: "Maverick", downtown: "Downtown", lma: "Brigham Circle / LMA" };
      cards.push(`<div class="ccard"><h3>Bluebikes <small>${esc(ago(D.t))}</small></h3><div class="rows">${Object.entries(B.byArea).filter(([, a]) => a.stations).map(([k, a]) => `<div><span>${esc(nm[k] || k)} · ${a.stations} stations</span><b>${a.bikes} bikes · ${a.docks} docks</b></div>`).join("")}</div>
        ${Object.values(B.byArea).some((a) => a.empty) ? `<p>${Object.values(B.byArea).reduce((n, a) => n + a.empty, 0)} nearby stations are empty.</p>` : ""}</div>`);
    }
    const P = D.planes;
    cards.push(`<div class="ccard"><h3>Planes around Logan <small>${P && P.src ? esc(P.src) : "OpenSky"}${P && P.t ? " · " + esc(ago(P.t)) : ""}</small></h3>${P ? `<div class="big">${P.airborne} <small>in the air · ${P.ground} on the ground</small></div>` : "<p>Not available right now.</p>"}</div>`);
    const Rv = D.rivers;
    if (Rv && Rv.length) cards.push(`<div class="ccard"><h3>Rivers and streams <small>USGS</small></h3><div class="rows">${Rv.slice(0, 5).map((r) => `<div><span>${esc(r.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/ At /g, " at ").replace(/ Near /g, " near ").replace(/, Ma$/, ", MA").slice(0, 44))}</span><b>${r.stage != null ? r.stage.toFixed(2) + " ft" : ""}${r.flow != null ? (r.stage != null ? " · " : "") + Math.round(r.flow) + " cfs" : ""}</b></div>`).join("")}</div></div>`);
    const S = D.b311;
    if (S) cards.push(`<div class="ccard"><h3>Boston 311 · 7 days <small>${esc(ago(D.b311At))}</small></h3><div class="rows">${S.corridor.slice(0, 5).map((h) => `<div><span>${esc(h.k)}</span><b>${h.n}</b></div>`).join("")}</div>
      ${S.types.length ? `<p>Most common on the corridor: ${S.types.slice(0, 3).map((t) => esc(t.k) + " (" + t.n + ")").join(", ")}.</p>` : ""}</div>`);
    side.innerHTML = cards.join("");
    $("#u-local").textContent = "Updated " + ago(D.t) + (D.errors && D.errors.length ? " · " + D.errors.length + " source" + (D.errors.length > 1 ? "s" : "") + " unavailable" : "");

    if (!map) return;
    for (const k of ["bikes", "planes", "water", "b311", "air"]) L_[k].clearLayers();
    for (const x of (AR && AR.sensors) || []) L.circleMarker([x.lat, x.lon], { radius: 6, color: "#0b1016", weight: 1, fillColor: AQC(x.aqi), fillOpacity: .85 }).bindTooltip(esc(x.name) + `: AQI ${x.aqi} (PM2.5 ${x.pm})`).addTo(L_.air);
    for (const s of (B && B.stations) || []) {
      const col = s.bikes === 0 ? css("--crit") : s.bikes < 3 ? css("--warn") : css("--ok");
      L.circleMarker([s.lat, s.lon], { radius: 4 + Math.min(5, s.bikes / 3), color: col, weight: 1.5, fillOpacity: .5 }).bindTooltip(esc(s.name) + `: ${s.bikes} bikes (${s.ebikes} e-bikes), ${s.docks} docks`).addTo(L_.bikes);
    }
    for (const p of (P && P.planes) || []) {
      L.marker([p.lat, p.lon], { icon: L.divIcon({ className: "", html: `<div class="plane-icon" style="transform:rotate(${(p.hdg || 0) - 45}deg)">✈</div>`, iconSize: [14, 14] }), keyboard: false })
        .bindTooltip(esc(p.cs || p.id) + (p.ground ? " · on the ground" : ` · ${p.alt != null ? p.alt.toLocaleString() + " ft" : ""}${p.kt ? " · " + p.kt + " kt" : ""}`)).addTo(L_.planes);
    }
    if (T) L.circleMarker([42.3548, -71.0534], { radius: 8, color: T.flood ? css("--crit") : css("--cyan"), weight: 2, fillOpacity: .3 }).bindTooltip(`Boston Harbor tide gauge: ${T.ft != null ? T.ft.toFixed(1) : "—"} ft`).addTo(L_.water);
    for (const r of Rv || []) if (isFinite(r.lat)) L.circleMarker([r.lat, r.lon], { radius: 5, color: css("--cyan"), weight: 1.5, fillOpacity: .2 }).bindTooltip(esc(r.name) + (r.stage != null ? ` · ${r.stage.toFixed(2)} ft` : "") + (r.flow != null ? ` · ${Math.round(r.flow)} cfs` : "")).addTo(L_.water);
    for (const q of (S && S.recent) || []) if (isFinite(q.lat) && isFinite(q.lon) && q.lat > 42) L.circleMarker([q.lat, q.lon], { radius: 3.5, color: "#c79bff", weight: 1, fillOpacity: .7 }).bindTooltip(esc(q.type) + " · " + esc(q.hood) + " · " + esc(ago(q.t))).addTo(L_.b311);
  }

  { const mb = $("#changes-more"); if (mb) mb.addEventListener("click", () => { const on = $("#changes").classList.toggle("all"); mb.textContent = on ? "Show fewer" : "Show all changes"; }); }
  initMap();
  seaTick(); setInterval(seaTick, 300000);
  changesTick(); setInterval(changesTick, 120000);
  localTick(); setInterval(localTick, 120000);
  mbtaTick(); setInterval(mbtaTick, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { changesTick(); localTick(); mbtaTick(); } });
})();
