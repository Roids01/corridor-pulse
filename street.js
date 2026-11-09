/* My street: everything near one point in Chelsea. Address search uses OpenStreetMap's Nominatim; the ward and the
   FEMA flood zone come from /api/place; the rest from data the site already has. */
(() => {
  "use strict";
  const $ = (q) => document.querySelector(q);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en);
  if (ES) { const T = { sub: "Mi calle", h1: "Qué pasa en mi calle", lede: "Escribe una dirección en Chelsea o toca el mapa. Verás audiencias de zonificación y obras cerca, lo que dicen las páginas de la ciudad sobre tu calle, el riesgo de inundación, el aire, las instalaciones reguladas y quién te representa.", find: "Buscar", mine: "Mi calle", here: "Donde estoy", lflood: "Zonas de inundación FEMA", lfac: "Instalaciones EPA", lair: "Sensores de aire", start: "Elige un lugar para empezar." }; document.querySelectorAll("[data-t]").forEach((e) => { if (T[e.dataset.t]) e.textContent = T[e.dataset.t]; }); }
  const P = window.cpPrefs ? window.cpPrefs.get() : { streets: [], district: "" };
  const CHELSEA = [42.3918, -71.0328], dist = (a, b) => { const R = 6371e3, t = Math.PI / 180, x = Math.sin(((b[0] - a[0]) * t) / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(((b[1] - a[1]) * t) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const mi = (m) => (m < 160 ? Math.round(m * 3.28084 / 10) * 10 + " ft" : (m / 1609).toFixed(1) + " mi");
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(12000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const map = L_map();
  function L_map() {
    if (!window.L) { $("#msmap").innerHTML = '<p class="muted" style="padding:12px">Map unavailable.</p>'; return null; }
    const m = window.L.map("msmap", { zoomControl: true }).setView(CHELSEA, 14);
    window.L.tileLayer("https://{s}.basemaps.cartocdn.com/" + (document.documentElement.dataset.theme === "light" ? "light_all" : "dark_all") + "/{z}/{x}/{y}{r}.png", { attribution: "© OpenStreetMap, © CARTO", maxZoom: 19 }).addTo(m);
    m.on("click", (e) => go([e.latlng.lat, e.latlng.lng], null));
    return m;
  }
  let pin = null, ring = null, layers = { fac: null, air: null, flood: null };
  const DATA = { civic: null, nb: null, home: null, local: null };
  const ready = Promise.all([get("/api/civic"), get("/api/neighborhood"), get("/api/home"), get("/api/local")]).then(([c, n, h, l]) => { DATA.civic = c && c.civic; DATA.nb = n; DATA.home = h; DATA.local = l && l.local; drawLayers(); });
  function drawLayers() {
    if (!map) return; const W = window.L;
    const F = ((DATA.nb && DATA.nb.env && DATA.nb.env.facilities) || []).filter((f) => f.lat);
    layers.fac = W.layerGroup(F.map((f) => W.circleMarker([f.lat, f.lon], { radius: f.snc ? 8 : 5, color: f.snc || f.qtrsNC ? "#ff5c5c" : "#9aa7b4", weight: 2, fillOpacity: 0.3 }).bindPopup(`<b>${esc(f.name)}</b><br>${esc(f.street)}<br>${f.qtrsNC ? f.qtrsNC + L(" quarters out of compliance", " trimestres fuera de cumplimiento") : L("in compliance", "en cumplimiento")}`)));
    const A = (DATA.local && DATA.local.air && DATA.local.air.sensors) || [];
    const ac = (q) => (q > 150 ? "#a0007c" : q > 100 ? "#ff5c5c" : q > 50 ? "#f2c94c" : "#3ecf8e");
    layers.air = W.layerGroup(A.map((s) => W.circleMarker([s.lat, s.lon], { radius: 7, color: ac(s.aqi), weight: 2, fillOpacity: 0.6 }).bindPopup(`${esc(s.name)}: AQI ${s.aqi}`)));
    layers.flood = W.tileLayer.wms("https://hazards.fema.gov/arcgis/services/public/NFHL/MapServer/WMSServer", { layers: "28", format: "image/png", transparent: true, opacity: 0.55, attribution: "FEMA NFHL" });
    for (const k of ["fac", "air", "flood"]) { const box = $("#l-" + k); if (box.checked) layers[k].addTo(map); box.onchange = () => (box.checked ? layers[k].addTo(map) : map.removeLayer(layers[k])); }
  }
  // geocoding (OpenStreetMap Nominatim), kept in this browser so each address is looked up once
  const gcache = (() => { try { return JSON.parse(localStorage.getItem("cp-geo") || "{}"); } catch (e) { return {}; } })();
  let last = 0;
  async function geocode(q) {
    const k = q.toLowerCase().trim(); if (gcache[k]) return gcache[k];
    const wait = 1100 - (Date.now() - last); if (wait > 0) await new Promise((r) => setTimeout(r, wait)); last = Date.now();
    const j = await get("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&bounded=1&viewbox=-71.065,42.42,-70.99,42.375&q=" + encodeURIComponent(q + ", Chelsea, MA"));
    const r = j && j[0] ? { ll: [+j[0].lat, +j[0].lon], road: (j[0].address || {}).road || "", label: j[0].display_name.split(",").slice(0, 2).join(",") } : null;
    gcache[k] = r; try { localStorage.setItem("cp-geo", JSON.stringify(gcache)); } catch (e) {}
    return r;
  }
  async function reverse(ll) { const j = await get(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=${ll[0]}&lon=${ll[1]}`); return j && j.address ? { road: j.address.road || "", label: [j.address.house_number, j.address.road].filter(Boolean).join(" ") || j.display_name.split(",")[0] } : null; }
  const streetOf = (road) => String(road || "").replace(/\b(Street)\b/i, "St").replace(/\b(Avenue)\b/i, "Ave").replace(/\b(Road)\b/i, "Rd").trim();
  const roadRe = (road) => { const base = String(road || "").replace(/\s+(street|st|avenue|ave|road|rd|place|pl|terrace|ter|court|ct|square|sq|parkway|pkwy|way|lane|ln)\.?$/i, "").trim(); return base.length >= 3 ? new RegExp("\\b" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i") : null; };

  async function go(ll, label, road) {
    if (map) { if (pin) map.removeLayer(pin); if (ring) map.removeLayer(ring); pin = window.L.marker(ll).addTo(map); ring = window.L.circle(ll, { radius: 600, color: "#4fc3f7", weight: 1, fillOpacity: 0.04 }).addTo(map); map.setView(ll, 16); }
    $("#msr").innerHTML = `<p class="muted">${L("Looking around…", "Revisando la zona…")}</p>`;
    if (!road || !label) { const r = await reverse(ll); if (r) { road = road || r.road; label = label || r.label; } }
    const [place] = await Promise.all([get(`/api/place?lat=${ll[0].toFixed(4)}&lon=${ll[1].toFixed(4)}`), ready]);
    render(ll, label || ll.map((x) => x.toFixed(4)).join(", "), road || "", place);
  }
  async function render(ll, label, road, place) {
    const C = DATA.civic || {}, re = roadRe(road), out = [];
    // who represents you
    const W = place && place.ward, inChelsea = W && /chelsea/i.test(W.town || "");
    const co = (C.council || []), byDist = inChelsea ? co.find((c) => c.seat === W.ward) : null, al = co.filter((c) => c.seat === "at-large");
    out.push(`<section class="panel"><h2>${esc(label)}</h2>${W ? `<div class="big">${inChelsea ? L("Ward ", "Distrito electoral ") + esc(W.ward) + L(", precinct ", ", precinto ") + esc(W.precinct) : esc(W.label || W.town)}</div>` : ""}
      ${byDist ? `<p>${L("District councillor (Chelsea's council districts follow its wards; confirm on the city's map):", "Concejal de distrito (los distritos siguen los distritos electorales; confírmalo en el mapa de la ciudad):")} <a href="/council.html?m=${encodeURIComponent(byDist.name)}"><b>${esc(byDist.name)}</b></a></p>` : ""}
      ${al.length ? `<p class="muted">${L("At-large:", "Generales:")} ${al.map((c) => `<a href="/council.html?m=${encodeURIComponent(c.name)}">${esc(c.name)}</a>`).join(", ")}</p>` : ""}
      <div class="acts">${road ? `<button type="button" data-street="${esc(streetOf(road))}">${P.streets.some((s) => s.toLowerCase() === streetOf(road).toLowerCase()) ? "★ " + L("Your street", "Tu calle") : "☆ " + L("Make this my street", "Hacer esta mi calle")}</button>` : ""}${inChelsea && P.district !== W.ward ? `<button type="button" data-district="${esc(W.ward)}">${L("Set District ", "Elegir Distrito ")}${esc(W.ward)}${L(" as mine", " como el mío")}</button>` : ""}<a class="btn-l" href="https://www.sec.state.ma.us/wheredoivotema/bal/myelectioninfo.aspx" target="_blank" rel="noopener">${L("Where do I vote?", "¿Dónde voto?")}</a></div></section>`);
    // flood risk
    const F = place && place.flood;
    out.push(`<section class="panel"><h2>${L("Flood risk", "Riesgo de inundación")}</h2>${F && F.zone ? `<p><span class="risk ${F.risk}">${esc(F.risk)}</span>${L("FEMA zone", "Zona FEMA")} ${esc(F.zone)}${F.bfe ? ` · ${L("base flood elevation", "elevación base")} ${F.bfe} ft` : ""}</p><p class="muted">${esc(F.text)}. ${L("Turn on “FEMA flood zones” on the map to see the area.", "Activa “Zonas de inundación FEMA” en el mapa para ver la zona.")}</p>` : `<p class="muted">${L("FEMA's map didn't answer for this point. Turn on the flood layer, or check FEMA's Flood Map Service Center.", "El mapa de FEMA no respondió para este punto. Activa la capa de inundación o revisa el centro de mapas de FEMA.")} <a href="https://msc.fema.gov/portal/search" target="_blank" rel="noopener">FEMA</a></p>`}
      ${DATA.local && DATA.local.tide ? `<p class="muted">${L("Boston Harbor now:", "Puerto de Boston ahora:")} ${DATA.local.tide.ft != null ? DATA.local.tide.ft.toFixed(1) + " ft" : "—"}${DATA.local.tide.flood ? " · " + esc(DATA.local.tide.flood) + L(" coastal flooding", " inundación costera") : ""}</p>` : ""}</section>`);
    // city business near you: zoning items within 600 m (their addresses are looked up as needed), lines naming your street
    const Z = (C.zoning || []).slice(0, 12), zn = [];
    for (const z of Z) { const g = await geocode(z.addr); if (g) { const d = dist(ll, g.ll); if (d <= 600) zn.push({ ...z, d }); } }
    const lines = re ? [...(C.mentions || []).filter((m) => re.test(m.text)), ...((C.agendas || []).flatMap((a) => ((a.sum && a.sum.en) || []).filter((x) => re.test(x)).map((x) => ({ text: x, source: a.url, page: L("Agenda ", "Agenda ") + (a.d || "") }))))] : [];
    const work = [...((DATA.home && DATA.home.winter && DATA.home.winter.places && DATA.home.winter.places.chelsea && DATA.home.winter.places.chelsea.street) || []), ...((DATA.home && DATA.home.winter && DATA.home.winter.places && DATA.home.winter.places.chelsea && DATA.home.winter.places.chelsea.snow) || [])].filter((w) => re && re.test(w.text));
    out.push(`<section class="panel"><h2>${L("City business nearby", "Asuntos de la ciudad cerca")}</h2>${zn.length || lines.length || work.length ? `<ul>${zn.sort((a, b) => a.d - b.d).map((z) => `<li><b>${esc(z.addr)}</b> · ${mi(z.d)}<span class="m">${esc(z.text)} · <a href="${esc(safe(z.source))}">${L("city page", "página")}</a></span></li>`).join("")}${work.map((w) => `<li>🚧 ${esc(w.text)}</li>`).join("")}${lines.slice(0, 8).map((m) => `<li>${esc(m.text)}<span class="m">${esc(m.page || "")} · <a href="${esc(safe(m.source))}">${L("source", "fuente")}</a></span></li>`).join("")}</ul>` : `<p class="muted">${L("Nothing on the city's watched pages within about a third of a mile, or naming this street, right now.", "Nada en las páginas vigiladas a un tercio de milla, ni que nombre esta calle, por ahora.")}</p>`}</section>`);
    // environment: facilities within 1 km and the nearest air sensors
    const fac = ((DATA.nb && DATA.nb.env && DATA.nb.env.facilities) || []).filter((f) => f.lat).map((f) => ({ ...f, d: dist(ll, [f.lat, f.lon]) })).filter((f) => f.d <= 1000).sort((a, b) => a.d - b.d);
    const air = ((DATA.local && DATA.local.air && DATA.local.air.sensors) || []).map((s) => ({ ...s, d: dist(ll, [s.lat, s.lon]) })).sort((a, b) => a.d - b.d).slice(0, 3);
    out.push(`<section class="panel"><h2>${L("Air and industry", "Aire e industria")}</h2>${air.length ? `<p>${air.map((s) => `${esc(s.name)} <span class="aqi">AQI ${s.aqi}</span> <span class="muted">(${mi(s.d)})</span>`).join(" · ")}</p>` : ""}
      ${fac.length ? `<ul>${fac.slice(0, 8).map((f) => `<li><b>${esc(f.name)}</b> · ${mi(f.d)}<span class="m">${f.qtrsNC ? f.qtrsNC + L(" of 12 quarters out of compliance", " de 12 trimestres fuera de cumplimiento") : L("in compliance", "en cumplimiento")}${f.penalties ? " · $" + f.penalties.toLocaleString() + L(" penalties", " en multas") : ""} · <a href="https://echo.epa.gov/detailed-facility-report?fid=${encodeURIComponent(f.id)}" target="_blank" rel="noopener">EPA</a></span></li>`).join("")}</ul>` : `<p class="muted">${L("No EPA-regulated facilities within about half a mile.", "No hay instalaciones reguladas por la EPA a media milla.")}</p>`}</section>`);
    // what's next at City Hall
    const nextM = (C.meetings || []).find((m) => m.t > Date.now());
    if (nextM) out.push(`<section class="panel"><h2>${L("Next at City Hall", "Próximo en la Alcaldía")}</h2><p>${esc(nextM.title)} · ${new Date(nextM.t).toLocaleDateString(ES ? "es-US" : "en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" })}</p><p class="muted"><a href="/civic.html#coming-up">${L("All meetings and agendas", "Todas las reuniones y agendas")}</a> · <a href="webcal://${location.host}/api/calendar.ics">${L("Add to calendar", "Añadir al calendario")}</a></p></section>`);
    $("#msr").innerHTML = out.join("");
    try { history.replaceState(null, "", "?at=" + ll.map((x) => x.toFixed(5)).join(",")); } catch (e) {}
  }
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-street]"); if (s && window.cpPrefs) { const p = window.cpPrefs.get(); if (!p.streets.some((x) => x.toLowerCase() === s.dataset.street.toLowerCase())) { p.streets.unshift(s.dataset.street); window.cpPrefs.set(p); } s.textContent = "★ " + L("Your street", "Tu calle"); }
    const d = e.target.closest("[data-district]"); if (d && window.cpPrefs) { const p = window.cpPrefs.get(); p.district = d.dataset.district; window.cpPrefs.set(p); d.remove(); }
  });
  $("#msf").addEventListener("submit", async (e) => { e.preventDefault(); const q = $("#addr").value.trim(); if (!q) return; $("#msr").innerHTML = `<p class="muted">${L("Finding it…", "Buscando…")}</p>`; const g = await geocode(q); if (g) go(g.ll, g.label, g.road); else $("#msr").innerHTML = `<p class="muted">${L("Couldn't find that address in Chelsea. Try the street and number, or tap the map.", "No se encontró esa dirección en Chelsea. Prueba con número y calle, o toca el mapa.")}</p>`; });
  $("#loc").addEventListener("click", () => navigator.geolocation && navigator.geolocation.getCurrentPosition((p) => go([p.coords.latitude, p.coords.longitude]), () => { $("#msr").innerHTML = `<p class="muted">${L("Location isn't available; type an address instead.", "La ubicación no está disponible; escribe una dirección.")}</p>`; }, { timeout: 8000 }));
  if (P.streets && P.streets[0]) { const b = $("#mine"); b.hidden = false; b.textContent = "★ " + P.streets[0]; b.onclick = () => { $("#addr").value = P.streets[0]; $("#msf").requestSubmit(); }; }
  const at = /[?&]at=(-?[\d.]+),(-?[\d.]+)/.exec(location.search); if (at) go([+at[1], +at[2]]);
})();
