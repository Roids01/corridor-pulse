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
  const KIND = { weather: "Weather", transit: "MBTA", air: "Air", quake: "Quake", space: "Space", conflict: "Conflict", shipping: "Shipping", energy: "Oil", sea: "At sea", storm: "Storm", water: "Panama", tide: "Tide", river: "Rivers" };

  /* ---------- What changed ---------- */
  async function changesTick() {
    const el = $("#changes"); if (!el) return;
    try {
      const j = await getJSON("/api/changes");
      const list = (j.changes || []).slice(0, 14);
      el.innerHTML = list.length ? list.map((e) => `<li class="${esc(e.sev)}"><span class="when">${esc(dayLabel(e.t))}</span>
        <span class="what"><span class="kind">${esc(KIND[e.kind] || e.kind)}</span><b>${esc(e.title)}</b>${e.detail ? `<span>${esc(e.detail)}</span>` : ""}</span>
        <span class="go">${e.link ? `<a href="${esc(e.link)}">View</a>` : ""}${e.sim ? `<a class="try" href="/simulator/#shock=${encodeURIComponent(e.sim)}">Try it</a>` : ""}</span></li>`).join("")
        : '<li class="muted empty">Nothing notable has changed in the last week. New alerts, flood tides, chokepoint moves and oil jumps will show up here.</li>';
      $("#u-changes").textContent = list.length ? "Last change " + ago(list[0].t) : "";
    } catch (e) { el.innerHTML = '<li class="muted empty">The change log isn’t available right now. It fills in once the collectors have run twice.</li>'; }
  }

  /* ---------- Corridor right now ---------- */
  const show = { mbta: true, bikes: true, planes: true, water: true, b311: true };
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
    if (!D) { side.innerHTML = '<p class="muted">Local data isn’t in yet. It appears within 10 minutes of the first deploy.</p>'; $("#u-local").textContent = ""; return; }
    const cards = [];
    const T = D.tide;
    if (T) {
      const fl = T.flood ? `<span class="pill ${T.flood === "minor" ? "warn" : "crit"}">${esc(T.flood)} flooding</span>` : "";
      const nh = T.nextHigh ? `Next high tide ${esc(dayLabel(T.nextHigh.t))}: <b>${T.nextHigh.ft.toFixed(1)} ft</b>${T.nextHighFlood ? ` (${esc(T.nextHighFlood)} flood stage)` : ""}` : "";
      cards.push(`<div class="ccard"><h3>Boston Harbor tide <small>NOAA · ${esc(ago(T.t))}</small></h3><div class="big">${T.ft != null ? T.ft.toFixed(1) : "—"} <small>ft ${esc(T.trend || "")}</small> ${fl}</div>
        ${spark(T.pts, [{ v: T.stages.minor, c: css("--warn") }])}<p>${nh}</p><p>Minor flooding starts around ${T.stages.minor} ft on this gauge.</p></div>`);
    }
    const B = D.bikes;
    if (B) {
      const nm = { chelsea: "Chelsea", maverick: "Maverick", downtown: "Downtown", lma: "Brigham Circle / LMA" };
      cards.push(`<div class="ccard"><h3>Bluebikes <small>${esc(ago(D.t))}</small></h3><div class="rows">${Object.entries(B.byArea).filter(([, a]) => a.stations).map(([k, a]) => `<div><span>${esc(nm[k] || k)} · ${a.stations} stations</span><b>${a.bikes} bikes · ${a.docks} docks</b></div>`).join("")}</div>
        ${Object.values(B.byArea).some((a) => a.empty) ? `<p>${Object.values(B.byArea).reduce((n, a) => n + a.empty, 0)} nearby stations are empty.</p>` : ""}</div>`);
    }
    const P = D.planes;
    cards.push(`<div class="ccard"><h3>Planes around Logan <small>OpenSky${P && P.t ? " · " + esc(ago(P.t)) : ""}</small></h3>${P ? `<div class="big">${P.airborne} <small>in the air · ${P.ground} on the ground</small></div>` : "<p>Not available right now.</p>"}</div>`);
    const Rv = D.rivers;
    if (Rv && Rv.length) cards.push(`<div class="ccard"><h3>Rivers and streams <small>USGS</small></h3><div class="rows">${Rv.slice(0, 5).map((r) => `<div><span>${esc(r.name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/ At /g, " at ").replace(/ Near /g, " near ").replace(/, Ma$/, ", MA").slice(0, 44))}</span><b>${r.stage != null ? r.stage.toFixed(2) + " ft" : ""}${r.flow != null ? (r.stage != null ? " · " : "") + Math.round(r.flow) + " cfs" : ""}</b></div>`).join("")}</div></div>`);
    const S = D.b311;
    if (S) cards.push(`<div class="ccard"><h3>Boston 311 · 7 days <small>${esc(ago(D.b311At))}</small></h3><div class="rows">${S.corridor.slice(0, 5).map((h) => `<div><span>${esc(h.k)}</span><b>${h.n}</b></div>`).join("")}</div>
      ${S.types.length ? `<p>Most common on the corridor: ${S.types.slice(0, 3).map((t) => esc(t.k) + " (" + t.n + ")").join(", ")}.</p>` : ""}</div>`);
    side.innerHTML = cards.join("");
    $("#u-local").textContent = "Updated " + ago(D.t) + (D.errors && D.errors.length ? " · " + D.errors.length + " source" + (D.errors.length > 1 ? "s" : "") + " unavailable" : "");

    if (!map) return;
    for (const k of ["bikes", "planes", "water", "b311"]) L_[k].clearLayers();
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

  initMap();
  changesTick(); setInterval(changesTick, 120000);
  localTick(); setInterval(localTick, 120000);
  mbtaTick(); setInterval(mbtaTick, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { changesTick(); localTick(); mbtaTick(); } });
})();
