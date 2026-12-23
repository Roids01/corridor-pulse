// Global Watch (shipping.html): world situation map with conflict, disasters, outages, military air, advisories, markets, cyber, and the sea lanes: tour, ledger, prices, Chelsea Creek, ship trends, Boston Harbor, incidents, weather and water.
// Data comes from /api/shipping (netlify/functions/shipping.mjs), refreshed every 5 minutes.
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ago = (t) => { const m = Math.round((Date.now() - (typeof t === "number" ? t : Date.parse(t))) / 6e4); if (!isFinite(m)) return ""; if (m < 60) return m + " min ago"; if (m < 2880) return Math.round(m / 60) + " h ago"; return Math.round(m / 1440) + " days ago"; };
  const day = (t) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const pct = (v, dp = 0) => (v == null || !isFinite(v) ? "—" : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(dp) + "%");
  const ic = (name, color) => `<svg class="ic"${color ? ` style="color:${color}"` : ""} aria-hidden="true"><use href="#i-${name}"/></svg>`;

  const ZONES = [["London", "Europe/London"], ["Kyiv", "Europe/Kyiv"], ["Tel Aviv", "Asia/Jerusalem"], ["Tehran", "Asia/Tehran"], ["Delhi", "Asia/Kolkata"], ["Beijing", "Asia/Shanghai"], ["Taipei", "Asia/Taipei"], ["Tokyo", "Asia/Tokyo"]];
  function wclocks() { const el = $("#wclocks"); if (!el) return; const d = new Date();
    el.innerHTML = ZONES.map(([n, z]) => { let h = 12; try { h = +new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", hour12: false }).format(d) % 24; } catch (e) {}
      let t = "--:--"; try { t = d.toLocaleTimeString("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit" }); } catch (e) {}
      return `<div class="${h < 6 || h >= 21 ? "night" : ""}"><span>${n}</span><b>${t}</b></div>`; }).join(""); }
  wclocks(); setInterval(wclocks, 15000);
  const tick = () => { const d = new Date(); $("#clock-utc").textContent = d.toISOString().slice(11, 16); $("#clock-local").textContent = d.toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }); };
  tick(); setInterval(tick, 15000);

  // Built-in places so the map draws before the data arrives.
  const FALLBACK = [
    ["hormuz", "Strait of Hormuz", [56.45, 26.55]], ["malacca", "Strait of Malacca", [100.8, 2.9]], ["bab", "Bab el-Mandeb", [43.4, 12.6]],
    ["suez", "Suez Canal", [32.55, 30.4]], ["cape", "Cape of Good Hope", [18.5, -35.2]], ["panama", "Panama Canal", [-79.7, 9.1]],
    ["taiwan", "Taiwan Strait", [119.6, 24.2]], ["turkish", "Turkish Straits", [29.05, 41.1]], ["danish", "Danish Straits", [11.0, 55.6]],
    ["gibraltar", "Strait of Gibraltar", [-5.6, 35.95]], ["dover", "Dover Strait", [1.45, 51.0]]
  ].map(([id, name, at]) => ({ id, name, at }));
  const SHORT = { hormuz: "Hormuz", malacca: "Malacca", bab: "Bab el-Mandeb", suez: "Suez", cape: "the Cape", panama: "Panama", taiwan: "the Taiwan Strait", turkish: "the Turkish Straits", danish: "the Danish Straits", gibraltar: "Gibraltar", dover: "Dover" };
  const CARGO = { hormuz: ["oil"], malacca: ["oil", "box"], bab: ["oil", "box"], suez: ["box", "oil"], cape: ["box", "oil", "grain"], panama: ["box", "grain", "oil"], taiwan: ["box"], turkish: ["grain", "oil"], danish: ["oil"], gibraltar: ["box"], dover: ["box"] };
  const STATUS_LABEL = { normal: "Normal traffic", reduced: "Reduced traffic", disrupted: "Traffic down sharply", surge: "Traffic surging", nodata: "No traffic data" };
  const RISK_LABEL = { normal: "Low risk", watch: "Watch", high: "High risk" };
  const SEV = { disrupted: 0, reduced: 1, surge: 2, nodata: 4, normal: 5 };
  const factIcon = (label) => (/oil|lng|condensate|tanker/i.test(label) ? "oil" : /container/i.test(label) ? "box" : /grain|wheat/i.test(label) ? "grain" : /helium/i.test(label) ? "chip" : "ship");

  // ---- typical flows: [lon, lat] waypoints; weight sets ship count; mix splits ships by cargo ----
  const W = {
    gulf: [[50.2, 26.7], [52.6, 26.4], [56.45, 26.55], [58.3, 24.6], [62, 21], [72, 10], [80.5, 5.5]],
    malacca: [[80.5, 5.5], [95, 6.2], [97.5, 5.6], [100.8, 2.9], [103.5, 1.2], [105, 2.2]],
    scs: [[105, 2.2], [109.5, 9], [114, 18], [117.5, 22.3], [119.6, 24.2], [122.3, 30.6]],
    suez: [[80.5, 5.5], [62, 12.5], [50, 12.3], [43.4, 12.6], [38.5, 20], [34, 27.4], [32.55, 29.9], [32.35, 31.3]],
    med: [[32.35, 31.3], [25, 33.6], [15.5, 36.3], [11.5, 37.4], [5, 37.6], [-1, 36.6], [-5.6, 35.95], [-9.5, 36.5]],
    iberia: [[-9.5, 36.5], [-10.3, 43.2], [-6, 48.4], [1.45, 51.0], [3.9, 52.0]],
    cape: [[80.5, 5.5], [74, 0], [60, -15], [45, -30], [30, -36], [18.5, -35.2], [8, -25], [-5, -5], [-18, 10], [-19, 25], [-12, 38], [-10.3, 43.2], [-6, 48.4], [1.45, 51.0], [3.9, 52.0]]
  };
  const join = (...p) => p.reduce((a, s) => (a.length ? a.concat(s.slice(1)) : s.slice()), []);
  const rev = (a) => a.slice().reverse();
  const LANES = [
    { pts: join(W.gulf, W.malacca, W.scs), weight: 34, mix: { oil: 1 } },
    { pts: join(rev(W.scs), rev(W.malacca), W.cape), weight: 28, mix: { box: .7, oil: .3 } },
    { pts: join(rev(W.malacca), W.suez, W.med, W.iberia), weight: 9, mix: { box: .7, oil: .3 } },
    { pts: [[50.2, 26.7], [52.6, 26.4], [56.45, 26.55], [58.3, 24.6], [62, 19], [52, 13], [43.4, 12.6], [38.5, 20], [34, 27.4], [32.55, 29.9], [32.35, 31.3], [25, 33.6], [15.5, 36.3], [11.5, 37.4], [9, 41], [8.9, 44.3]], weight: 6, mix: { oil: 1 } },
    { pts: [[122.3, 30.6], [131, 33], [142, 36], [165, 42], [-165, 46], [-140, 42], [-118.3, 33.7]], weight: 22, mix: { box: .9, bulk: .1 } },
    { pts: [[3.9, 52.0], [1.45, 51.0], [-6, 49.6], [-25, 46], [-50, 42], [-70.5, 42.3], [-70.95, 42.34]], weight: 6, mix: { oil: .6, box: .4 } },
    { pts: [[3.9, 52.0], [1.45, 51.0], [-6, 49.6], [-25, 46], [-50, 42], [-74, 40.4]], weight: 10, mix: { box: .7, oil: .3 } },
    { pts: [[-94.8, 29.2], [-88, 25.5], [-84.5, 21.5], [-81, 14], [-79.9, 9.4], [-79.5, 8.7], [-85, 6], [-110, 15], [-150, 22], [175, 30], [150, 33], [139.8, 34.9]], weight: 12, mix: { oil: .5, bulk: .5 } },
    { pts: [[-74, 40.4], [-73, 33], [-74, 22], [-76.5, 18], [-79.9, 9.4], [-79.5, 8.7], [-85, 6], [-110, 15], [-150, 22], [175, 30], [150, 33], [139.8, 34.9]], weight: 7, mix: { box: 1 } },
    { pts: [[-94.8, 29.2], [-85, 25], [-80.2, 24.3], [-75, 32], [-70.5, 41], [-70.95, 42.34]], weight: 5, mix: { oil: 1 } },
    { pts: [[30.75, 46.4], [30.5, 43.5], [29.05, 41.1], [26.4, 40.2], [25.5, 38.5], [24.5, 36.3], [28, 34], [32.35, 31.3]], weight: 7, mix: { bulk: .7, oil: .3 } },
    { pts: [[28.6, 60.3], [22, 59.6], [19.5, 57.5], [14.5, 55.2], [11.0, 55.6], [10.8, 57.4], [7.5, 57.6], [4, 54.5], [1.45, 51.0], [-6, 49.6]], weight: 8, mix: { oil: .7, bulk: .3 } },
    { pts: [[-46.3, -24.1], [-35, -28], [-10, -33], [18.5, -35.2], [40, -33], [75, -25], [103, -11], [115.7, -8.8], [118.5, -4], [121, 6], [117.5, 22.3], [119.6, 24.2], [122.3, 30.6]], weight: 10, mix: { bulk: 1 } },
    { pts: [[118.6, -20.2], [116, -14], [115.7, -8.8], [118.5, -4], [123, 5], [125, 15], [123.5, 27], [122.3, 30.6]], weight: 9, mix: { bulk: 1 } },
    { pts: [[51.6, 25.95], [52.6, 26.4], [56.45, 26.55], [58.3, 24.6], [62, 21], [72, 10], [80.5, 5.5], [95, 6.2], [97.5, 5.6], [100.8, 2.9], [103.5, 1.2], [105, 2.2], [109.5, 9], [114, 18], [121, 22], [128, 30], [135.5, 34]], weight: 8, mix: { oil: 1 } }
  ];
  const COLOR = { oil: css("--oil"), box: css("--box"), bulk: css("--bulk") };
  const AIS_COLOR = { tanker: css("--oil"), cargo: css("--box"), passenger: css("--ship-other"), other: css("--ship-other"), unknown: css("--ship-other") };
  const ST_COLOR = { normal: css("--ok"), reduced: css("--warn"), disrupted: css("--crit"), surge: css("--cyan"), nodata: css("--muted") };
  // light or dark: re-read the colors when the theme changes
  document.addEventListener("theme:change", () => { Object.assign(COLOR, { oil: css("--oil"), box: css("--box"), bulk: css("--bulk") }); Object.assign(AIS_COLOR, { tanker: css("--oil"), cargo: css("--box"), passenger: css("--ship-other"), other: css("--ship-other"), unknown: css("--ship-other") }); Object.assign(ST_COLOR, { normal: css("--ok"), reduced: css("--warn"), disrupted: css("--crit"), surge: css("--cyan"), nodata: css("--muted") }); try { renderAll(); } catch (e) {} });
  const KIND_LABEL = { tanker: "Tanker", cargo: "Cargo", passenger: "Passenger", other: "Other", unknown: "Not yet identified" };
  const layers = { flow: true, ais: true, inc: true, storm: true, hot: true, dis: true, mil: true, acled: true, eq: true };
  let EQ = null; // USGS earthquakes, magnitude 4.5+, past week
  let ACL = null, HB = null; // ACLED events (private view only) and the Boston Harbor list
  let shade = "none"; // country shading: none | adv (travel advisories) | out (internet outages)

  LANES.forEach((l) => {
    l.segs = []; l.total = 0;
    for (let i = 0; i < l.pts.length - 1; i++) { const d = d3.geoDistance(l.pts[i], l.pts[i + 1]); l.segs.push({ d, start: l.total, f: d3.geoInterpolate(l.pts[i], l.pts[i + 1]) }); l.total += d; }
    l.geo = { type: "LineString", coordinates: l.pts };
    const n = Math.round(l.weight * 1.6), counts = {};
    l.ships = d3.range(n).map((i) => { const r = (i + .5) / n; let acc = 0, kind = "oil"; for (const [k, v] of Object.entries(l.mix)) { acc += v; if (r <= acc + 1e-9) { kind = k; break; } } counts[kind] = (counts[kind] || 0) + 1; return { t: Math.random(), dir: i % 2 ? 1 : -1, kind, speed: 4e-5 + Math.random() * 2e-5 }; });
    l.main = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  });
  const posOn = (l, t) => { const target = t * l.total; let s = l.segs[l.segs.length - 1]; for (const x of l.segs) if (target <= x.start + x.d) { s = x; break; } return s.f(s.d ? (target - s.start) / s.d : 0); };

  // ---- map ----
  const box = $("#mapbox"), svg = d3.select("#smap"), canvas = $("#ships"), ctx = canvas.getContext("2d"), tip = $("#tip");
  const FLAT = d3.geoNaturalEarth1().rotate([-20, 0]), GLOBE = d3.geoOrthographic().clipAngle(90).precision(0.6);
  let projection = FLAT, path = d3.geoPath(projection);
  let globe = false, rot = [-20, -18], globeBase = 1, globeK = 1, dragging = false, spinOn = true; // globe view: rotation, base scale, zoom
  const g = svg.append("g");
  const gSphere = g.append("path").attr("class", "sphere");
  const gGrat = g.append("path").attr("class", "grat"), gLand = g.append("path").attr("class", "land"), gCountries = g.append("g").attr("class", "countries");
  const gLanes = g.append("g"), gFlow = g.append("g"), gHot = g.append("g"), gEq = g.append("g"), gDis = g.append("g"), gStorm = g.append("g"), gInc = g.append("g"), gCp = g.append("g");
  let countries = null, WD = null; // country outlines for shading; the Global Watch snapshot from /api/world
  let land = null, transform = d3.zoomIdentity, Wd = 0, Ht = 0, current = null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let DATA = null, CPS = FALLBACK;

  fetch("data/land-50m.json").then((r) => r.json()).then((t) => { land = topojson.feature(t, t.objects.land); gLand.attr("d", path(land)); }).catch(() => {});
  let landLow = null; // a lighter coastline for the spinning globe
  fetch("data/countries-110m.json").then((r) => r.json()).then((t) => { countries = topojson.feature(t, t.objects.countries).features; if (t.objects.land) landLow = topojson.feature(t, t.objects.land); drawCountries(); applyZoom(); }).catch(() => {});

  function layout() {
    const r = box.getBoundingClientRect(); Wd = r.width; Ht = r.height;
    svg.attr("viewBox", `0 0 ${Wd} ${Ht}`); canvas.width = Wd * dpr; canvas.height = Ht * dpr;
    if (globe) { GLOBE.rotate([rot[0], rot[1]]).fitExtent([[14, 14], [Wd - 14, Ht - 14]], { type: "Sphere" }); globeBase = GLOBE.scale(); GLOBE.scale(globeBase * globeK); reproject(); return; }
    projection.fitExtent([[8, 8], [Wd - 8, Ht - 8]], { type: "Sphere" });
    if (Wd / Ht < 1.4) { projection.scale(projection.scale() * Math.min(3, (Ht / Wd) * 1.8)).translate([Wd / 2, Ht / 2]); const c = projection([60, 12]), t = projection.translate(); projection.translate([t[0] + Wd / 2 - c[0], t[1] + Ht * 0.42 - c[1]]); }
    gGrat.attr("d", path(d3.geoGraticule10()));
    if (land) gLand.attr("d", path(land));
    gSphere.attr("d", null);
    drawLanes(); drawCountries(); drawWorld(); drawCps(); drawIncidents(); drawStorms(); applyZoom();
  }
  // redraw every path for the current globe rotation and zoom
  function reproject() {
    gSphere.attr("d", path({ type: "Sphere" }));
    gGrat.attr("d", path(d3.geoGraticule10()));
    const L = globe ? landLow || land : land; if (L) gLand.attr("d", path(L));
    drawLanes(); drawCountries(); drawWorld(); drawCps(); drawIncidents(); drawStorms(); applyZoom();
  }
  // on the globe, only the near side shows
  const vis = (ll) => !globe || d3.geoDistance(ll, [-rot[0], -rot[1]]) < Math.PI / 2 - 0.03;
  const place = (ll, extra = "") => { const p = projection(ll); return p && vis(ll) ? `translate(${p[0]},${p[1]}) scale(${1 / transform.k})${extra}` : "translate(-9999,-9999)"; };
  function drawLanes() {
    gLanes.selectAll("path").data(LANES).join("path").attr("class", "lane").attr("d", (l) => path(l.geo)).attr("stroke", (l) => COLOR[l.main]);
    gFlow.selectAll("path").data(LANES).join("path").attr("class", "flow").attr("d", (l) => path(l.geo)).attr("stroke", (l) => COLOR[l.main]).style("animation-duration", (l, i) => (5 + (i % 4)) + "s");
    gLanes.style("display", layers.flow ? null : "none"); gFlow.style("display", layers.flow ? null : "none");
  }
  const trafficOf = (id) => (DATA && DATA.shipping && DATA.shipping.traffic ? DATA.shipping.traffic[id] : null);
  const statusOf = (id) => (trafficOf(id) ? trafficOf(id).status : "nodata");
  function drawCps() {
    const sel = gCp.selectAll("g.cp").data(CPS, (d) => d.id).join((enter) => {
      const e = enter.append("g").attr("class", "cp").attr("tabindex", 0).attr("role", "button");
      e.append("circle").attr("class", "halo").attr("r", 12); e.append("circle").attr("class", "pulse"); e.append("circle").attr("class", "ring").attr("r", 7); e.append("circle").attr("class", "core").attr("r", 3.2);
      e.append("text").attr("class", "lbl").attr("x", 11).attr("y", 3.5);
      e.on("click", (ev, d) => { stopTour(); focusCp(d.id); }).on("keydown", (ev, d) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); stopTour(); focusCp(d.id); } });
      return e;
    });
    sel.attr("aria-label", (d) => d.name + ", " + STATUS_LABEL[statusOf(d.id)]);
    sel.select("text").text((d) => d.name.replace(/^Strait of /, "").replace(/ Straits?$/, "").toUpperCase());
    sel.select(".halo").attr("fill", (d) => ST_COLOR[statusOf(d.id)]);
    sel.select(".pulse").attr("stroke", (d) => ST_COLOR[statusOf(d.id)]).style("display", (d) => (["normal", "nodata"].includes(statusOf(d.id)) ? "none" : null));
    sel.select(".ring").attr("stroke", (d) => ST_COLOR[statusOf(d.id)]);
    sel.select(".core").attr("fill", (d) => ST_COLOR[statusOf(d.id)]);
  }
  function showTip(ev, html) { tip.innerHTML = html; tip.hidden = false; const r = box.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top; tip.style.left = Math.max(4, Math.min(Wd - 290, x + 12)) + "px"; tip.style.top = Math.max(4, y - 40) + "px"; }
  const hideTip = () => { tip.hidden = true; };
  function drawIncidents() {
    const list = (DATA && DATA.shipping && DATA.shipping.asam) || [];
    gInc.style("display", layers.inc ? null : "none");
    gInc.selectAll("rect").data(list, (d) => d.ref + d.t).join("rect").attr("class", "inc").attr("width", 6).attr("height", 6)
      .on("mouseenter", (ev, d) => showTip(ev, `<b>${esc(d.kind || "Incident")}</b> · ${day(d.t)}<br>${esc(d.victim)}<br><span class="muted">${esc(d.text.slice(0, 160))}</span>`)).on("mouseleave", hideTip);
  }
  function drawStorms() {
    const list = (DATA && DATA.shipping && DATA.shipping.storms) || [];
    gStorm.style("display", layers.storm ? null : "none");
    const s = gStorm.selectAll("g.storm").data(list, (d) => d.name).join((e) => { const x = e.append("g").attr("class", "storm"); x.append("path"); x.append("circle").attr("r", 7); return x; });
    s.select("path").attr("d", (d) => (d.track && d.track.length > 1 ? path({ type: "LineString", coordinates: d.track }) : null));
    s.select("circle").on("mouseenter", (ev, d) => showTip(ev, `<b>${esc(d.name)}</b>${d.wind ? " · " + d.wind + " kt" : ""}<br><span class="muted">${esc(d.src)}${d.t ? " · " + esc(ago(d.t)) : ""}</span>`)).on("mouseleave", hideTip);
  }
  function applyZoom() {
    g.attr("transform", transform); const k = transform.k;
    gLand.attr("stroke-width", .6 / k); gGrat.attr("stroke-width", .5 / k);
    gLanes.selectAll("path").attr("stroke-width", 1.1 / k);
    gFlow.selectAll("path").attr("stroke-width", 1.4 / k).attr("stroke-dasharray", `${3 / k} ${17 / k}`).style("opacity", k > 5 ? .35 : 1);
    gCp.selectAll("g.cp").attr("transform", (d) => place(d.at));
    gInc.selectAll("rect").attr("transform", (d) => place([d.lon, d.lat], " rotate(45) translate(-3,-3)"));
    gStorm.selectAll("path").attr("stroke-width", 1.2 / k).attr("stroke-dasharray", `${3 / k} ${3 / k}`);
    gStorm.selectAll("circle").attr("transform", (d) => place([d.lon, d.lat]));
    gCountries.selectAll("path").attr("stroke-width", .5 / k);
    gHot.selectAll("circle").attr("transform", (d) => place([d.lon, d.lat]));
    gDis.selectAll("g").attr("transform", (d) => place([d.lon, d.lat]));
    gEq.selectAll("circle").attr("transform", (d) => place([d.lon, d.lat])).attr("stroke-width", 1 / Math.sqrt(k));
  }
  // ---- Global Watch layers: country shading, conflict hotspots, disasters ----
  const NAME_FIX = { "Burma (Myanmar)": "Myanmar", "Burma": "Myanmar", "Democratic Republic of the Congo": "Dem. Rep. Congo", "Republic of the Congo": "Congo", "Central African Republic": "Central African Rep.", "South Sudan": "S. Sudan", "Bosnia and Herzegovina": "Bosnia and Herz.", "Dominican Republic": "Dominican Rep.", "Equatorial Guinea": "Eq. Guinea", "North Korea": "North Korea", "Korea, North": "North Korea", "Korea, South": "South Korea", "South Korea": "South Korea", "Cote d'Ivoire": "Côte d'Ivoire", "Côte d’Ivoire": "Côte d'Ivoire", "Eswatini": "eSwatini", "Solomon Islands": "Solomon Is.", "Western Sahara": "W. Sahara", "United States": "United States of America", "Czechia": "Czechia", "The Bahamas": "Bahamas", "The Gambia": "Gambia", "Timor-Leste": "Timor-Leste", "North Macedonia": "Macedonia", "Mainland China": "China", "China": "China", "Russia": "Russia", "Iran": "Iran", "Syria": "Syria", "Venezuela": "Venezuela", "Laos": "Laos", "Vietnam": "Vietnam", "Palestine": "Palestine", "Israel, the West Bank and Gaza": "Israel" };
  const RISK_MAP = { "DR Congo": ["Dem. Rep. Congo"], "Israel and Palestine": ["Israel", "Palestine"], "United States": ["United States of America"], "Central African Republic": ["Central African Rep."], "South Sudan": ["S. Sudan"], "North Macedonia": ["Macedonia"], "Bosnia and Herzegovina": ["Bosnia and Herz."], "Dominican Republic": ["Dominican Rep."] };
  const riskFill = (v) => `rgba(255,${Math.round(150 - v)},${Math.round(90 - v * .6)},${(0.12 + 0.6 * v / 100).toFixed(2)})`;
  const norm = (n) => String(n || "").toLowerCase().replace(/[^a-z]/g, "");
  function countryValues() {
    const m = new Map();
    if (!WD) return m;
    if (shade === "adv") for (const a of WD.advisories || []) { const nm = NAME_FIX[a.country] || a.country; m.set(norm(nm), { v: a.level, label: a.country + ": Level " + a.level }); }
    if (shade === "risk") for (const c of WD.risk || []) { const names = RISK_MAP[c.country] || [NAME_FIX[c.country] || c.country]; for (const nm of names) m.set(norm(nm), { v: c.score, label: c.country + ": risk score " + c.score + (c.d24 ? " (" + (c.d24 > 0 ? "+" : "") + c.d24 + " in 24 h)" : "") }); }
    if (shade === "out") for (const o of WD.outages || []) { const nm = NAME_FIX[o.name] || o.name; m.set(norm(nm), { v: o.score, label: o.name + ": internet outage score " + Math.round(o.score).toLocaleString() }); }
    return m;
  }
  const ADV_FILL = { 1: "rgba(76,195,138,.10)", 2: "rgba(242,193,74,.22)", 3: "rgba(242,140,58,.42)", 4: "rgba(255,92,98,.55)" };
  function drawCountries() {
    if (!countries) return;
    const vals = countryValues(), maxOut = Math.max(1, ...[...vals.values()].map((x) => x.v));
    gCountries.selectAll("path").data(countries, (d) => d.id + d.properties.name).join("path").attr("d", path)
      .attr("fill", (d) => { const x = vals.get(norm(d.properties.name)); if (!x) return "transparent"; return shade === "adv" ? ADV_FILL[x.v] || "transparent" : shade === "risk" ? riskFill(x.v) : `rgba(199,155,255,${(0.18 + 0.6 * Math.sqrt(x.v / maxOut)).toFixed(2)})`; })
      .attr("stroke", (d) => (vals.get(norm(d.properties.name)) ? "rgba(255,255,255,.18)" : "transparent"))
      .on("mouseenter", (ev, d) => { const x = vals.get(norm(d.properties.name)); if (x) showTip(ev, esc(x.label)); }).on("mouseleave", hideTip)
      .on("click", (ev, d) => { if (ev.defaultPrevented) return; openCountry(fromMapName(d.properties.name)); })
      .style("cursor", "pointer");
    gCountries.style("display", null);
  }
  function drawWorld() {
    const hs = (layers.hot && WD && WD.hotspots) || [], ds = (layers.dis && WD && WD.disasters ? WD.disasters.filter((d) => d.lat != null) : []);
    const mx = Math.max(1, ...hs.map((h) => h.n));
    gHot.selectAll("circle").data(hs, (d) => d.name + d.lat).join("circle").attr("class", "hot").attr("r", (d) => 2.5 + 11 * Math.sqrt(d.n / mx))
      .on("mouseenter", (ev, d) => showTip(ev, `<b>${esc(d.name)}</b><br>${d.n} reports in 24 h${d.links[0] ? `<br><span class="muted">${esc(d.links[0].title)}</span>` : ""}`)).on("mouseleave", hideTip)
      .on("click", (ev, d) => { stopTour(); if (globe) return turnTo([d.lon, d.lat], 3); svg.transition().duration(reduce ? 0 : 800).call(zoom.transform, d3.zoomIdentity.translate(Wd / 2, Ht / 2).scale(6).translate(-projection([d.lon, d.lat])[0], -projection([d.lon, d.lat])[1])); });
    const sel = gDis.selectAll("g").data(ds, (d) => d.id).join((e) => { const x = e.append("g").attr("class", "dis"); x.append("path").attr("d", "M0,-7 L7,0 L0,7 L-7,0 Z"); x.append("text").attr("y", 3.2).attr("text-anchor", "middle"); return x; });
    sel.attr("data-level", (d) => d.level).select("text").text((d) => d.type.slice(0, 2));
    sel.on("mouseenter", (ev, d) => showTip(ev, `<b>${esc(d.kind)}${d.country ? " · " + esc(d.country) : ""}</b><br>${esc(d.level)} alert${d.sev ? " · " + esc(d.sev) : ""}`)).on("mouseleave", hideTip);
    const qs = layers.eq && EQ ? EQ : [];
    gEq.selectAll("circle").data(qs, (d) => d.id).join("circle").attr("class", (d) => "eq" + (d.age < 864e5 ? " new" : "")).attr("r", (d) => Math.max(2, (d.mag - 4) * 3.2))
      .on("mouseenter", (ev, d) => showTip(ev, `<b>M ${d.mag.toFixed(1)}</b> · ${esc(d.place)}<br>${ago(new Date(d.time).toISOString())}${d.tsunami ? " · tsunami bulletin" : ""}${d.alert ? " · PAGER " + esc(d.alert) : ""}`)).on("mouseleave", hideTip)
      .on("click", (ev, d) => flyTo(d.lon, d.lat));
  }
  function flyTo(lon, lat, k = 5) { stopTour(); if (globe) return turnTo([lon, lat], 3); svg.transition().duration(reduce ? 0 : 800).call(zoom.transform, d3.zoomIdentity.translate(Wd / 2, Ht / 2).scale(k).translate(-projection([lon, lat])[0], -projection([lon, lat])[1])); }
  function parseQuakes(j) {
    const now = Date.now();
    return ((j && j.features) || []).map((f) => { const p = f.properties || {}, c = (f.geometry || {}).coordinates || []; return { id: f.id, mag: +p.mag || 0, place: p.place || "", time: p.time, age: now - p.time, lon: c[0], lat: c[1], depth: c[2], tsunami: !!p.tsunami, alert: p.alert || null, felt: p.felt || 0, url: p.url }; })
      .filter((q) => q.lon != null && q.mag >= 4.5).sort((a, b) => b.mag - a.mag || b.time - a.time);
  }
  function renderQuakes() {
    const el = $("#eqlist"); if (!el) return;
    if (!EQ) { el.innerHTML = '<p class="muted">Couldn\'t reach the USGS feed.</p>'; return; }
    const big = EQ.filter((q) => q.mag >= 6).length, day = EQ.filter((q) => q.age < 864e5).length;
    const ALERT = { green: "ok", yellow: "warn", orange: "crit", red: "crit" };
    el.innerHTML = `<div class="harbor-sum"><div><span class="k">M4.5+ this week</span><span class="v">${EQ.length}</span></div><div><span class="k">M6 and up</span><span class="v">${big}</span></div><div><span class="k">Last 24 h</span><span class="v">${day}</span></div></div>
      <ul class="feed eqf">${EQ.slice(0, 10).map((q) => `<li><button class="eqb" data-eq="${esc(q.id)}"><span class="mag m${Math.min(8, Math.floor(q.mag))}">${q.mag.toFixed(1)}</span><span class="pl">${esc(q.place || "Unnamed location")}<small>${ago(new Date(q.time).toISOString())} · ${Math.round(q.depth || 0)} km deep${q.tsunami ? " · tsunami bulletin" : ""}${q.felt ? " · felt by " + q.felt.toLocaleString() : ""}</small></span>${q.alert ? `<span class="pill ${ALERT[q.alert] || ""}">${esc(q.alert)}</span>` : ""}</button></li>`).join("")}</ul>`;
    $("#u-eq").textContent = "USGS · " + EQ.length + " quakes";
  }
  $("#eqlist") && $("#eqlist").addEventListener("click", (e) => { const b = e.target.closest("[data-eq]"); if (!b || !EQ) return; const q = EQ.find((x) => x.id === b.dataset.eq); if (q) { box.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); flyTo(q.lon, q.lat, 6); } });
  function renderWatch() {
    const el = $("#watchlist"); if (!el) return;
    const W = window.cpWatch ? window.cpWatch.get() : [], R = (WD && WD.risk) || [];
    if (!W.length) { el.innerHTML = '<p class="muted">Nothing starred yet. Open <a href="/countries.html">Countries</a> and tap ☆ next to the places you follow; they\'ll show up here, on Home, and in alerts on this page.</p>'; $("#u-watch").textContent = ""; return; }
    const rows = W.map((n) => { const r = R.find((x) => x.country === n); return { n, r, rank: r ? R.indexOf(r) + 1 : null }; }).sort((a, b) => ((b.r && b.r.score) || 0) - ((a.r && a.r.score) || 0));
    el.innerHTML = `<div class="wl">${rows.map(({ n, r, rank }) => `<button class="wl-r" data-country="${esc(n)}"><b>${esc(n)}</b><span class="rs">${r ? r.score : "—"}</span><span class="rd ${r && r.d24 > 0 ? "up" : r && r.d24 < 0 ? "down" : ""}">${r && r.d24 ? (r.d24 > 0 ? "+" : "−") + Math.abs(r.d24) : r ? "±0" : ""}</span><span class="muted">${rank ? "#" + rank + " of " + R.length : "not on the list today"}</span>${r && r.signals.length ? `<span class="rsig">${r.signals.map((x) => `<em>${esc(x)}</em>`).join("")}</span>` : ""}</button>`).join("")}</div>`;
    const up = rows.filter((x) => x.r && x.r.d24 >= 5).length;
    $("#u-watch").textContent = W.length + " starred" + (up ? " · " + up + " rising" : "");
  }
  $("#watchlist") && $("#watchlist").addEventListener("click", (e) => { const b = e.target.closest("[data-country]"); if (b) openCountry(b.dataset.country); });
  document.addEventListener("watch:change", () => renderWatch());
  const zoom = d3.zoom().scaleExtent([1, 40]).filter((ev) => (globe ? ev.type === "wheel" : (!ev.ctrlKey || ev.type === "wheel") && !ev.button))
    .on("zoom", (ev) => { if (globe) { globeK = Math.min(8, ev.transform.k); GLOBE.scale(globeBase * globeK); transform = d3.zoomIdentity; reproject(); } else { transform = ev.transform; applyZoom(); } hideTip(); if (ev.sourceEvent) stopTour(); });
  svg.call(zoom).on("dblclick.zoom", null);
  // drag to turn the globe
  svg.call(d3.drag().filter(() => globe).on("start", () => { dragging = true; stopTour(); hideTip(); })
    .on("drag", (ev) => { const sens = 75 / (globeBase * globeK); rot = [rot[0] + ev.dx * sens, Math.max(-80, Math.min(80, rot[1] - ev.dy * sens))]; GLOBE.rotate(rot); reproject(); })
    .on("end", () => { dragging = false; }));
  function setGlobe(on) {
    globe = on; const b = $("#globe"); if (b) { b.setAttribute("aria-pressed", on); b.textContent = on ? "◐ Flat map" : "◐ Globe"; }
    box.classList.toggle("globe", on);
    projection = on ? GLOBE : FLAT; path = d3.geoPath(projection);
    transform = d3.zoomIdentity; globeK = 1; svg.call(zoom.transform, d3.zoomIdentity);
    if (!on) { const L = land; if (L) gLand.attr("d", path(L)); }
    layout();
    try { localStorage.setItem("gw-globe", on ? "1" : "0"); } catch (e) {}
  }
  // turn the globe to a point (and zoom in a little)
  function turnTo(ll, k = 2.2, dur = 1100) {
    const from = rot.slice(), to = [-ll[0], Math.max(-70, Math.min(70, -ll[1] + 8))], k0 = globeK;
    if (to[0] - from[0] > 180) from[0] += 360; if (from[0] - to[0] > 180) from[0] -= 360;
    if (reduce || !dur) { rot = to; globeK = k; GLOBE.rotate(rot).scale(globeBase * globeK); reproject(); return; }
    const t0 = performance.now(); spinOn = false;
    const step = (now) => { const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      rot = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; globeK = k0 + (k - k0) * e; GLOBE.rotate(rot).scale(globeBase * globeK); reproject();
      if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  let last = performance.now();
  let spinAcc = 0;
  function frame(now) {
    const dt = Math.min(64, now - last); last = now;
    if (globe && spinOn && !dragging && !tourTimer && !current && !reduce && !document.hidden) { spinAcc += dt; if (spinAcc > 40) { rot = [rot[0] + 0.0045 * spinAcc, rot[1]]; spinAcc = 0; GLOBE.rotate(rot); reproject(); } }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, Wd, Ht);
    ctx.setTransform(dpr * transform.k, 0, 0, dpr * transform.k, dpr * transform.x, dpr * transform.y);
    const k = transform.k;
    if (layers.flow) {
      const rad = 1.8 / k, fade = k > 6 ? .3 : 1;
      for (const l of LANES) for (const s of l.ships) {
        if (!reduce) { s.t += s.dir * s.speed * dt * (.35 / l.total); if (s.t > 1) s.t -= 1; if (s.t < 0) s.t += 1; }
        const ll = posOn(l, s.t); if (!vis(ll)) continue; const p = projection(ll); if (!p) continue;
        ctx.fillStyle = COLOR[s.kind]; ctx.globalAlpha = .85 * fade; ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, 6.283); ctx.fill();
        ctx.globalAlpha = .16 * fade; ctx.beginPath(); ctx.arc(p[0], p[1], rad * 2.8, 0, 6.283); ctx.fill();
      }
    }
    const ships = layers.ais && DATA && DATA.ais ? DATA.ais.ships : null;
    if (ships) {
      const r = Math.max(.6, 2.2 / Math.sqrt(k)) / Math.sqrt(k);
      ctx.globalAlpha = .95;
      for (const s of ships) {
        if (!vis([s.lon, s.lat])) continue; const p = projection([s.lon, s.lat]); if (!p) continue;
        ctx.fillStyle = AIS_COLOR[s.k] || AIS_COLOR.other;
        if (k > 8 && s.cog != null && s.sog > 1) {
          const a = (s.cog - 90) * Math.PI / 180, L = 5 / k;
          ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L);
          ctx.lineTo(p[0] + Math.cos(a + 2.5) * L * .6, p[1] + Math.sin(a + 2.5) * L * .6); ctx.lineTo(p[0] + Math.cos(a - 2.5) * L * .6, p[1] + Math.sin(a - 2.5) * L * .6); ctx.closePath(); ctx.fill();
        } else { ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); }
      }
    }
    if (layers.acled && ACL && ACL.events) {
      ctx.globalAlpha = .8; ctx.fillStyle = "#ff2e7a";
      for (const e of ACL.events) {
        if (!vis([e.lon, e.lat])) continue; const p = projection([e.lon, e.lat]); if (!p) continue;
        const r = (1.2 + Math.min(4, Math.sqrt(e.dead || 0) * .8)) / Math.sqrt(k);
        ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
      }
    }
    const mil = layers.mil && WD && WD.mil ? WD.mil.ac : null;
    if (mil) {
      const L = Math.max(2.2, 5 / Math.sqrt(k)) / k;
      ctx.globalAlpha = .95; ctx.fillStyle = css("--mil"); ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = .6 / k;
      for (const a of mil) {
        if (!vis([a.lon, a.lat])) continue; const p = projection([a.lon, a.lat]); if (!p) continue;
        const ang = ((a.hdg || 0) - 90) * Math.PI / 180;
        ctx.beginPath(); ctx.moveTo(p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L);
        ctx.lineTo(p[0] + Math.cos(ang + 2.4) * L * .75, p[1] + Math.sin(ang + 2.4) * L * .75); ctx.lineTo(p[0] + Math.cos(ang - 2.4) * L * .75, p[1] + Math.sin(ang - 2.4) * L * .75); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  // ---- shared pieces ----
  function spark(vals, opts = {}) {
    if (!vals || vals.length < 2) return "";
    const { base = null, color = css("--amber"), w = 200, h = 38, low = null, area = true } = opts;
    const lo = opts.min != null ? opts.min : 0, max = Math.max(...vals, base || 0, low || 0) * (opts.min != null ? 1.002 : 1.1) || 1, n = vals.length;
    const x = (i) => (i / (n - 1)) * w, y = (v) => h - 2 - ((v - lo) / (max - lo || 1)) * (h - 4);
    const d = vals.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join("");
    const hl = (v, cls) => `<line class="${cls}" x1="0" x2="${w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`;
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${area ? `<path class="ar" fill="${color}" d="${d}L${w} ${h}L0 ${h}Z"/>` : ""}<path class="ln" stroke="${color}" d="${d}"/>${base ? hl(base, "base") : ""}${low ? hl(low, "lowline") : ""}</svg>`;
  }
  const sortedCps = () => CPS.slice().sort((a, b) => (SEV[statusOf(a.id)] - SEV[statusOf(b.id)]) || ((b.risk === "high") - (a.risk === "high")) || ((b.risk === "watch") - (a.risk === "watch")));
  const cargoIcons = (id) => (CARGO[id] || []).map((c) => ic(c === "grain" ? "grain" : c, c === "oil" ? COLOR.oil : c === "box" ? COLOR.box : COLOR.bulk)).join("");
  const aisSeries = (id) => ((DATA && DATA.aisHistory) || []).map((r) => (r.c || {})[id]).filter((v) => v != null);

  // ---- headline ----
  function renderThesis() {
    const S = DATA && DATA.shipping; const el = $("#thesis");
    if (!S) { el.textContent = DATA === null ? "Reading the world's sea lanes…" : "The live data isn't in yet. Typical flows are shown below."; return; }
    const down = CPS.filter((c) => statusOf(c.id) === "disrupted").map((c) => SHORT[c.id] || c.name);
    const low = CPS.filter((c) => statusOf(c.id) === "reduced").map((c) => SHORT[c.id] || c.name);
    const b = S.prices && S.prices.brent;
    const list = (a) => (a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0]);
    let lead = "";
    if (WD) { const red = (WD.disasters || []).filter((d) => d.level === "red"), top = (WD.hotspots || [])[0], bigOut = (WD.outages || []).filter((o) => o.score >= 1e4);
      const bits = [];
      if (top) bits.push(`conflict reporting centers on <em>${esc(top.name.split(",")[0])}</em>`);
      if (red.length) bits.push(`<span class="bad">${red.length} red disaster alert${red.length > 1 ? "s" : ""}</span>${red[0].country ? " (" + esc(red[0].kind.toLowerCase()) + ", " + esc(red[0].country) + ")" : ""}`);
      if (bigOut.length) bits.push(`the internet is <span class="bad">down</span> in ${esc(bigOut.slice(0, 2).map((o) => o.name).join(" and "))}`);
      if (bits.length) lead = bits.join(", ").replace(/^./, (c) => c.toUpperCase()) + ". "; }
    let txt = down.length ? `Traffic is <span class="bad">down sharply</span> at ${esc(list(down))}` : low.length ? `Traffic is <em>below normal</em> at ${esc(list(low))}` : "Traffic is moving normally through the major chokepoints";
    if (low.length && down.length) txt += `, and below normal at ${esc(list(low))}`;
    if (b) txt += `. Brent is <em>$${b.value.toFixed(0)}</em>, ${pct(b.ch30, 0)} in a month`;
    el.innerHTML = lead + txt.replace(/^Traffic is/, lead ? "Shipping traffic is" : "Traffic is") + ".";
  }

  // ---- strip ----
  function renderStrip() {
    const S = DATA && DATA.shipping, A = DATA && DATA.ais, P = (S && S.prices) || {};
    const tr = S ? Object.values(S.traffic || {}).filter(Boolean) : [];
    const bad = tr.filter((t) => t.status === "disrupted").length, low = tr.filter((t) => t.status === "reduced").length;
    const inc90 = S ? (S.asam || []).filter((a) => Date.now() - a.t < 90 * 864e5).length : null;
    const gat = S && S.gatun;
    const cell = (k, v, s, cls) => `<div class="stat ${cls || ""}"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    const px = (p, dp) => (p ? "$" + p.value.toFixed(dp) : "—");
    $("#strip").innerHTML = [
      cell("Chokepoints", tr.length ? `${bad} down · ${low} low` : "—", tr.length ? `of ${tr.length} with data` : "Waiting for data", bad ? "crit" : low ? "warn" : tr.length ? "ok" : ""),
      cell(ic("oil", COLOR.oil) + " Brent crude", px(P.brent, 2), P.brent ? pct(P.brent.ch30, 1) + " in 30 days" : "", P.brent && P.brent.ch30 > 10 ? "warn" : ""),
      cell(ic("oil", COLOR.oil) + " Heating oil", px(P.heat, 2), P.heat ? "NY Harbor · " + pct(P.heat.ch30, 1) : "", P.heat && P.heat.ch30 > 10 ? "warn" : ""),
      cell(ic("water") + " Gatun Lake", gat ? gat.ft.toFixed(1) + " ft" : "—", gat ? (gat.status === "low" ? "Low: Panama limits likely" : gat.status === "watch" ? "Near the low mark" : "Panama water is fine") : "Panama Canal water", gat ? (gat.status === "low" ? "crit" : gat.status === "watch" ? "warn" : "ok") : ""),
      cell("Incidents at sea", inc90 ?? "—", "last 90 days (NGA)", inc90 > 10 ? "warn" : ""),
      cell("Conflict hotspots", WD && WD.hotspots ? WD.hotspots.length : "—", WD && WD.hotspots && WD.hotspots[0] ? "Most reported: " + esc(WD.hotspots[0].name.split(",")[0]) : "places in the news, 24 h", ""),
      cell("Disaster alerts", WD && WD.disasters ? `${WD.disasters.filter((d) => d.level === "red").length} red · ${WD.disasters.filter((d) => d.level === "orange").length} orange` : "—", "GDACS, last 10 days", WD && WD.disasters && WD.disasters.some((d) => d.level === "red") ? "crit" : WD && WD.disasters && WD.disasters.some((d) => d.level === "orange") ? "warn" : WD ? "ok" : ""),
      cell("Internet outages", WD && WD.outages ? WD.outages.filter((o) => o.score >= 1e4).length + " major" : "—", WD && WD.outages && WD.outages[0] ? "Worst: " + esc(WD.outages[0].name) : "countries, 24 h", WD && WD.outages && WD.outages.some((o) => o.score >= 1e4) ? "warn" : WD ? "ok" : ""),
      cell("Military aircraft", WD && WD.mil ? WD.mil.n : "—", "broadcasting on ADS-B", ""),
      cell("Market fear (VIX)", WD && WD.markets && WD.markets.vix ? WD.markets.vix.value.toFixed(1) : "—", WD && WD.markets && WD.markets.vix ? (WD.markets.vix.value >= 30 ? "High stress" : WD.markets.vix.value >= 20 ? "Elevated" : "Calm") : "", WD && WD.markets && WD.markets.vix ? (WD.markets.vix.value >= 30 ? "crit" : WD.markets.vix.value >= 20 ? "warn" : "ok") : ""),
      cell(ic("ship") + " Live ships", A ? A.ships.length : "—", A ? "sampled " + ago(A.t) : DATA && DATA.aisStatus && DATA.aisStatus.error ? "feed error" : "waiting for the first sample", A ? "ok" : "")
    ].join("");
  }

  // ---- ledger and detail ----
  const trafficLine = (tr) => (tr ? `<b>${tr.last7}</b> ships/day${tr.vsBase != null ? ` · ${pct((tr.vsBase - 1) * 100)} vs. 2023` : ""}` : "No traffic data yet");
  function renderLedger() {
    const S = DATA && DATA.shipping, A = DATA && DATA.ais;
    $("#ledger").innerHTML = sortedCps().map((c) => {
      const tr = trafficOf(c.id), st = tr ? tr.status : "nodata", live = A && A.boxes && A.boxes[c.id];
      const extra = c.id === "panama" && S && S.gatun ? ` · Gatun ${S.gatun.ft.toFixed(1)} ft` : "";
      return `<button class="cpcard ${st}" data-cp="${c.id}" aria-current="${current === c.id}">
        <span class="hd"><b>${esc(c.name)}</b><span class="cargo">${cargoIcons(c.id)}</span></span>
        <span class="pills"><span class="pill ${st}">${STATUS_LABEL[st]}</span>${c.risk ? `<span class="pill ${c.risk}">${RISK_LABEL[c.risk]}</span>` : ""}</span>
        <span class="fig">${trafficLine(tr)}</span>
        ${S && S.series && S.series[c.id] ? spark(S.series[c.id].map((r) => r.n), { base: tr && tr.baseline, color: ST_COLOR[st] }) : ""}
        <span class="fig">${tr ? "Through " + day(tr.latest + "T12:00:00Z") : ""}${live ? `${tr ? " · " : ""}${live.seen} ships in view` : ""}${extra}</span>
      </button>`;
    }).join("");
    $("#u-ledger").textContent = S ? "Updated " + ago(S.t) : "";
  }
  $("#ledger").addEventListener("click", (e) => { const b = e.target.closest("[data-cp]"); if (b) { stopTour(); focusCp(b.dataset.cp); box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); } });
  function renderDetail() {
    const d = $("#detail"), c = CPS.find((x) => x.id === current);
    d.classList.toggle("idle", !c);
    if (!c) { d.innerHTML = `<h3>World view</h3><p>Tap a chokepoint to zoom in. Drag to pan; scroll or pinch to zoom. Close in, live ships show their heading.</p>`; return; }
    const S = DATA && DATA.shipping, tr = trafficOf(c.id), st = tr ? tr.status : "nodata", live = DATA && DATA.ais && DATA.ais.boxes && DATA.ais.boxes[c.id];
    const rows = [];
    if (tr) { rows.push(["ship", "Ships/day, last 7 days", tr.last7]); if (tr.baseline) rows.push(["ship", "2023 average", tr.baseline]); if (tr.vsPrev != null) rows.push(["ship", "vs. previous 4 weeks", pct((tr.vsPrev - 1) * 100)]); }
    if (live) rows.push(["ship", "In view now", `${live.seen} · ${live.tanker} tankers · ${live.cargo} cargo`]);
    if (c.id === "panama" && S && S.gatun) rows.push(["water", "Gatun Lake", S.gatun.ft.toFixed(1) + " ft"]);
    for (const f of c.facts || []) rows.push([factIcon(f[0]), f[0], f[1]]);
    const a7 = aisSeries(c.id);
    d.innerHTML = `<button class="close" id="detail-close">Close</button><h3>${esc(c.name)}</h3>
      <div class="pills"><span class="pill ${st}">${STATUS_LABEL[st]}</span>${c.risk ? `<span class="pill ${c.risk}">${RISK_LABEL[c.risk]}</span>` : ""}</div>
      ${c.riskNote ? `<p>${esc(c.riskNote)}</p>` : ""}<dl class="kv">${rows.map(([i, a, b]) => `<div><dt>${ic(i)}${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>
      ${S && S.series && S.series[c.id] ? spark(S.series[c.id].map((r) => r.n), { base: tr && tr.baseline, color: ST_COLOR[st], h: 30 }) : ""}
      ${a7.length > 2 ? `<p>Ships in view, last 7 days</p>${spark(a7, { color: css("--cyan"), h: 30 })}` : ""}`;
    const cl = $("#detail-close"); if (cl) cl.addEventListener("click", resetView);
  }
  function caption(c) {
    const el = $("#caption"); if (!c) { el.hidden = true; return; }
    const tr = trafficOf(c.id), st = tr ? tr.status : "nodata";
    const big = tr && tr.vsBase != null && st !== "normal" ? `${esc((SHORT[c.id] || c.name).replace(/^the /, ""))} <em>${pct((tr.vsBase - 1) * 100)}</em>` : esc(c.name);
    const f = (c.facts || [])[0];
    el.innerHTML = `<div class="big">${big}</div><div class="small">${esc(STATUS_LABEL[st])}${f ? " · " + esc(f[0]) + ": " + esc(f[1]) : ""}</div>`;
    el.hidden = false; el.classList.remove("in"); void el.offsetWidth; el.classList.add("in");
  }
  function focusCp(id, dur) {
    const c = CPS.find((x) => x.id === id); if (!c) return;
    current = id; renderDetail(); renderLedger();
    if (globe) { turnTo(c.at, 2.6, dur || 1100); return; }
    const p = projection(c.at), k = Wd < 640 ? 9 : 7;
    svg.transition().duration(reduce ? 0 : dur || 900).call(zoom.transform, d3.zoomIdentity.translate(Wd < 640 ? Wd / 2 : Wd * .6, Ht * (Wd < 640 ? .32 : .42)).scale(k).translate(-p[0], -p[1]));
  }
  function resetView() { stopTour(); current = null; caption(null); renderDetail(); renderLedger(); if (globe) { spinOn = true; turnTo([20, 18], 1, 700); return; } svg.transition().duration(reduce ? 0 : 700).call(zoom.transform, d3.zoomIdentity); }
  $("#reset").addEventListener("click", resetView);
  document.querySelectorAll(".chip[data-l]").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.l; layers[k] = !layers[k]; b.setAttribute("aria-pressed", layers[k]); drawWorld(); drawLanes(); drawIncidents(); drawStorms(); applyZoom(); }));

  // ---- tour: glide through the chokepoints, most disrupted first ----
  let tourTimer = null, tourIdx = 0;
  function tourStep() { const list = sortedCps(); const c = list[tourIdx % list.length]; tourIdx++; focusCp(c.id, 2200); caption(c); tourTimer = setTimeout(tourStep, 12000); }
  function startTour() { if (tourTimer) return; $("#tour").setAttribute("aria-pressed", "true"); $("#tour").textContent = "■ Stop tour"; tourIdx = 0; tourStep(); }
  function stopTour() { if (!tourTimer) return; clearTimeout(tourTimer); tourTimer = null; $("#tour").setAttribute("aria-pressed", "false"); $("#tour").textContent = "▶ Tour"; caption(null); }
  $("#tour").addEventListener("click", () => (tourTimer ? stopTour() : startTour()));

  // ---- prices ----
  function renderPrices() {
    const S = DATA && DATA.shipping, meta = (DATA && DATA.meta && DATA.meta.prices) || [];
    if (!S) { $("#prices").innerHTML = '<p class="muted">Price data isn’t available yet.</p>'; return; }
    $("#prices").innerHTML = meta.map((m) => {
      const p = S.prices[m.id]; if (!p) return `<div class="price"><div><div class="k">${esc(m.name)}</div><div class="v">—</div></div></div>`;
      const c = (v) => `<span class="${v > 0 ? "up" : "down"}">${pct(v, 1)}</span>`, v = p.pts.slice(-90).map((x) => x[1]);
      return `<div class="price"><div><div class="k">${ic(m.id === "gas" ? "chip" : "oil", m.id === "gas" ? css("--ink") : COLOR.oil)}${esc(m.name)}</div><div class="v">$${p.value.toFixed(m.dp)} <small>${esc(m.unit)}</small></div>
        <div class="ch">${c(p.ch30)} 30d · ${c(p.ch90)} 90d · ${c(p.ch365)} 1y <span class="muted">· ${day(p.date + "T12:00:00Z")}</span></div></div>${spark(v, { min: Math.min(...v), w: 120, area: false })}</div>`;
    }).join("");
    $("#u-prices").textContent = "Updated " + ago(S.t);
  }

  // ---- Chelsea Creek ----
  let gallons = 700;
  try { gallons = +localStorage.getItem("cp-gallons") || 700; } catch (e) {}
  function heatDelta(p, days) {
    if (!p || !p.pts.length) return null; const cut = new Date(Date.parse(p.date) - days * 864e5).toISOString().slice(0, 10);
    let then = null; for (const x of p.pts) { if (x[0] <= cut) then = x[1]; else break; } return then == null ? null : p.value - then;
  }
  function renderLocal() {
    if (document.activeElement && document.activeElement.id === "gal") return; // don't redraw under someone typing
    const S = DATA && DATA.shipping, P = (S && S.prices) || {}, A = DATA && DATA.ais, harbor = A && A.boxes && A.boxes.boston;
    const v = (p, dp, unit) => (p ? `<span class="live">$${p.value.toFixed(dp)}${unit}</span> (${pct(p.ch30, 1)} in 30 days)` : '<span class="live">—</span>');
    const hz = trafficOf("hormuz");
    $("#local").innerHTML = `<ol class="chain">
      <li><div><b>A chokepoint tightens</b><p>About a fifth of the world's oil passes Hormuz.${hz ? ` Last week: <span class="live">${hz.last7}</span> ships a day.` : ""} When traffic drops or insurance jumps, crude prices move first. Brent today: ${v(P.brent, 2, "/bbl")}.</p></div></li>
      <li><div><b>New York Harbor sets the wholesale price</b><p>Heating oil and diesel for New England are priced off NY Harbor: ${v(P.heat, 3, "/gal")}. Jet fuel: ${v(P.jet, 3, "/gal")}.</p></div></li>
      <li><div><b>Tankers unload on Chelsea Creek</b><p>Terminals along the creek in Chelsea, Revere and East Boston (Gulf Oil, Chelsea Sandwich, Global, Irving Oil, Sunoco) store much of New England's heating fuel and all of Logan Airport's jet fuel.${harbor ? ` Ships in Boston Harbor right now: <span class="live">${harbor.seen}</span>${harbor.tanker ? `, ${harbor.tanker} of them tankers` : ""}.` : ""}</p></div></li>
      <li><div><b>Your tank, the airport and the trucks</b><p>Dealers pass wholesale changes on within weeks, so a jump at Hormuz shows up in heating bills, flight costs and delivery prices here.</p></div></li>
      <li><div><b>Gas comes in by ship too</b><p>The Everett Marine Terminal, across the Mystic River, imports LNG that utilities draw on during cold snaps. Their contracts run through 2030, and the state has found that ending reliance on it by then isn't feasible. Henry Hub gas: ${v(P.gas, 2, "/MMBtu")}.</p></div></li>
    </ol>
    <div class="calc"><label for="gal">Gallons of heating oil a winter <input id="gal" type="number" min="0" max="5000" step="50" value="${gallons}"> <span class="muted">(example; use your own)</span></label>
      <div class="out" id="calc-out"></div></div>`;
    $("#gal").addEventListener("input", (e) => { gallons = Math.max(0, +e.target.value || 0); try { localStorage.setItem("cp-gallons", gallons); } catch (x) {} calc(); });
    calc();
    $("#u-local").textContent = S ? "Updated " + ago(S.t) : "";
  }
  function calc() {
    const p = DATA && DATA.shipping && DATA.shipping.prices && DATA.shipping.prices.heat, d = heatDelta(p, 90), el = $("#calc-out"); if (!el) return;
    if (d == null) { el.textContent = "Waiting for the heating oil price."; return; }
    const amt = d * gallons;
    el.innerHTML = `Wholesale heating oil moved <span class="${d > 0 ? "up" : "down"}">${d >= 0 ? "+" : "−"}$${Math.abs(d).toFixed(2)}/gal</span> over 90 days: about <span class="${amt > 0 ? "up" : "down"}">${amt >= 0 ? "+" : "−"}$${Math.abs(amt).toFixed(0)}</span> on a ${gallons}-gallon winter, before dealer margins and taxes.`;
  }

  // ---- ship trends and Boston Harbor ----
  function renderTrends() {
    const H = (DATA && DATA.aisHistory) || [];
    if (H.length < 3) { $("#trends7").innerHTML = `<p class="muted">${DATA && DATA.ais ? "The 7-day lines fill in as the sampler runs every 30 minutes." : "Waiting for the first live-ship samples."}</p>`; $("#u-trends").textContent = ""; return; }
    $("#trends7").innerHTML = sortedCps().map((c) => {
      const s = aisSeries(c.id); if (!s.length) return "";
      const now = s[s.length - 1], avg = s.reduce((a, b) => a + b, 0) / s.length;
      return `<button class="t7" data-cp="${c.id}"><span class="k">${esc(c.name)}</span><span class="v">${now} <small>now · avg ${avg.toFixed(0)}</small></span>${spark(s, { color: css("--cyan"), h: 28, w: 150 })}</button>`;
    }).join("");
    $("#u-trends").textContent = `${H.length} samples since ${day(H[0].t)}`;
  }
  $("#trends7").addEventListener("click", (e) => { const b = e.target.closest("[data-cp]"); if (b) { stopTour(); focusCp(b.dataset.cp); box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); } });
  const ZONE_NAME = { mystic: "Mystic River", creek: "Chelsea Creek", conley: "Conley Terminal", inner: "Inner Harbor", outer: "Outer Harbor" };
  function renderHarbor() {
    const A = DATA && DATA.ais, el = $("#harbor");
    if (!A && !(HB && HB.t)) { el.innerHTML = '<p class="muted">Live ships appear here once the Open Waters AIS sampler has run.</p>'; return; }
    const b = (A && A.boxes && A.boxes.boston) || { seen: HB ? HB.n : 0, tanker: HB ? HB.tankers : 0, cargo: HB ? HB.cargo : 0, moving: 0 };
    const a7 = aisSeries("boston");
    const ships = HB && HB.ships ? HB.ships : (A ? A.ships.filter((s) => s.box === "boston") : []);
    const moving = HB && HB.ships ? HB.ships.filter((s) => s.moving).length : b.moving;
    const zones = HB && HB.byZone ? `<div class="zones">${Object.entries(HB.byZone).map(([z, n]) => `<span class="${(z === "mystic" || z === "creek") && n ? "hot" : ""}">${ZONE_NAME[z]} <b>${n}</b></span>`).join("")}</div>` : "";
    const where = (s) => (s.zone ? ZONE_NAME[s.zone] : "—");
    el.innerHTML = `<div class="harbor-sum"><div><span class="k">Ships</span><span class="v">${HB ? HB.n : b.seen}</span></div><div><span class="k">${ic("oil", COLOR.oil)} Tankers</span><span class="v">${HB ? HB.tankers : b.tanker}</span></div><div><span class="k">${ic("box", COLOR.box)} Cargo</span><span class="v">${HB ? HB.cargo : b.cargo}</span></div><div><span class="k">Under way</span><span class="v">${moving}</span></div></div>
      ${zones}${a7.length > 2 ? spark(a7, { color: css("--cyan"), h: 30 }) : ""}
      ${ships.length ? `<div class="tbl"><table><thead><tr><th>Ship</th><th>Type</th><th class="hide-s">Where</th><th>Speed</th><th class="hide-s">Bound for</th></tr></thead><tbody>${ships.slice(0, 16).map((s) => `<tr><td class="n">${esc(s.n || "MMSI " + s.m)}${s.len ? ` <span class="muted">${s.len} m</span>` : ""}</td><td><span class="kind">${ic(s.k === "tanker" ? "oil" : s.k === "cargo" ? "box" : "ship", AIS_COLOR[s.k])}${KIND_LABEL[s.k] || s.k}</span></td><td class="hide-s">${esc(where(s))}</td><td>${s.sog == null ? "—" : s.sog < 0.5 ? "Berthed" : s.sog.toFixed(1) + " kn"}</td><td class="hide-s">${esc(s.d || "—")}</td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">No ships reported in the harbor in the last sample.</p>'}
      <p class="note">A tanker in the Mystic River is almost always an LNG carrier for the Everett terminal; tankers in Chelsea Creek are fuel deliveries to the terminals along the Chelsea shore. Both send an alert. Destinations are what each crew typed into its transponder.</p>`;
    $("#u-harbor").textContent = "Sampled " + ago((HB && HB.t) || A.t);
  }

  // ---- ACLED (private) ----
  function renderAcled() {
    const p = $("#p-acled"); if (!p) return;
    if (!ACL) { p.hidden = true; $("#l-acled").hidden = true; return; }
    p.hidden = false; $("#l-acled").hidden = false;
    if (!ACL.countries) { $("#acled").innerHTML = `<p class="muted">${ACL.error ? "ACLED: " + esc(ACL.error) : ACL.enabled === false ? "Add ACLED_EMAIL and ACLED_PASSWORD in Netlify to turn this on." : "Waiting for the first ACLED download."}</p>`; return; }
    const mx = Math.max(1, ...ACL.countries.map((c) => c.dead));
    $("#acled").innerHTML = `<div class="harbor-sum"><div><span class="k">Events, 30 days</span><span class="v">${ACL.n.toLocaleString()}</span></div><div><span class="k">Reported deaths</span><span class="v">${ACL.dead.toLocaleString()}</span></div><div><span class="k">Latest event</span><span class="v" style="font-size:16px">${esc(ACL.latest)}</span></div></div>
      <div class="tbl"><table class="ac-t"><thead><tr><th>Country</th><th>Events</th><th>Deaths</th><th class="hide-s">Most common</th></tr></thead><tbody>${ACL.countries.slice(0, 12).map((c) => `<tr><td class="n">${esc(c.country)}</td><td>${c.n}</td><td><span class="ac-bar" style="width:${Math.round(60 * c.dead / mx)}px"></span>${c.dead.toLocaleString()}</td><td class="hide-s">${esc(c.top)}</td></tr>`).join("")}</tbody></table></div>`;
    $("#u-acled").textContent = "ACLED · " + ago(ACL.t);
  }

  // ---- map replay: hourly frames from the last two weeks ----
  const RP = { on: false, days: null, frames: [], idx: 0, timer: null, live: null };
  function rpApply() {
    const f = RP.frames[RP.idx]; if (!f) return;
    if (!RP.live) RP.live = { ais: DATA && DATA.ais, storms: DATA && DATA.shipping && DATA.shipping.storms, WD };
    const L = RP.live;
    WD = { ...(L.WD || {}), hotspots: f.hot, disasters: f.dis, mil: { ...((L.WD && L.WD.mil) || {}), ac: f.mil, n: f.mil.length } };
    DATA = { ...(DATA || {}), ais: { ...((L.ais) || { boxes: {} }), ships: f.ships, t: f.t }, shipping: { ...((DATA && DATA.shipping) || {}), storms: f.storms } };
    drawWorld(); drawStorms(); applyZoom();
    const t = new Date(f.t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric" });
    $("#rp-lbl").textContent = t; $("#rp-hr").value = RP.idx;
    let tag = box.querySelector(".rp-tag"); if (!tag) { tag = document.createElement("div"); tag.className = "rp-tag"; box.appendChild(tag); }
    tag.textContent = "Replay · " + t; box.classList.add("replaying");
  }
  function rpExit() {
    if (RP.timer) { clearInterval(RP.timer); RP.timer = null; $("#rp-play").textContent = "▶"; }
    if (RP.live) { const L = RP.live; WD = L.WD; DATA = { ...(DATA || {}), ais: L.ais, shipping: { ...((DATA && DATA.shipping) || {}), storms: L.storms } }; RP.live = null; }
    box.classList.remove("replaying"); const tag = box.querySelector(".rp-tag"); if (tag) tag.remove();
    renderAll();
  }
  async function rpLoadDay(day) {
    try { const r = await fetch("/api/replay?day=" + day); const j = await r.json(); RP.frames = j.frames || []; } catch (e) { RP.frames = []; }
    const hr = $("#rp-hr"); hr.max = Math.max(0, RP.frames.length - 1); RP.idx = Math.max(0, RP.frames.length - 1);
    if (RP.frames.length) rpApply(); else $("#rp-lbl").textContent = "No frames saved that day";
  }
  async function rpInit() {
    try { const r = await fetch("/api/replay", { signal: AbortSignal.timeout(8000) }); if (!r.ok) return; const j = await r.json(); RP.days = j.days || []; } catch (e) { return; }
    if (!RP.days.length) return;
    $("#replay").hidden = false;
    $("#rp-day").innerHTML = RP.days.slice().reverse().map((d) => `<option value="${d}">${new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</option>`).join("");
  }
  $("#rp-toggle").addEventListener("click", () => {
    RP.on = !RP.on; $("#rp-toggle").setAttribute("aria-pressed", RP.on); $("#rp-toggle").textContent = RP.on ? "● Back to live" : "⟲ Replay"; $("#rp-ctl").hidden = !RP.on;
    if (RP.on) { stopTour(); rpLoadDay($("#rp-day").value); } else rpExit();
  });
  $("#rp-day").addEventListener("change", (e) => rpLoadDay(e.target.value));
  $("#rp-hr").addEventListener("input", (e) => { RP.idx = +e.target.value; rpApply(); });
  $("#rp-play").addEventListener("click", () => {
    if (RP.timer) { clearInterval(RP.timer); RP.timer = null; $("#rp-play").textContent = "▶"; return; }
    if (RP.idx >= RP.frames.length - 1) RP.idx = 0;
    $("#rp-play").textContent = "❚❚";
    RP.timer = setInterval(() => { if (RP.idx >= RP.frames.length - 1) { clearInterval(RP.timer); RP.timer = null; $("#rp-play").textContent = "▶"; return; } RP.idx++; rpApply(); }, 900);
  });

  // ---- incidents ----
  const CPNAME = (id) => (CPS.find((c) => c.id === id) || {}).name;
  function renderIncidents() {
    const S = DATA && DATA.shipping;
    if (!S) { $("#news").innerHTML = $("#asam").innerHTML = '<li class="muted">Not available yet.</li>'; return; }
    $("#news").innerHTML = (S.news || []).slice(0, 10).map((a) => `<li><a href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener">${esc(a.title)}</a><span class="meta">${a.tag ? `<span class="tag">${esc(CPNAME(a.tag) || a.tag)}</span> · ` : ""}${esc(a.domain || "")}${a.seen ? " · " + ago(a.seen) : ""}</span></li>`).join("") || '<li class="muted">No shipping headlines in the last 3 days.</li>';
    $("#asam").innerHTML = (S.asam || []).slice(0, 8).map((a) => `<li><span><b>${esc(a.kind || "Incident")}</b>${a.victim ? " · " + esc(a.victim) : ""}</span><span class="meta">${day(a.t)} · ${a.lat.toFixed(1)}°, ${a.lon.toFixed(1)}°</span><span class="muted">${esc(a.text.slice(0, 200))}${a.text.length > 200 ? "…" : ""}</span></li>`).join("") || '<li class="muted">No reports in the last 180 days.</li>';
    $("#u-inc").textContent = "Updated " + ago(S.t);
  }

  // ---- weather and water ----
  function renderWeather() {
    const S = DATA && DATA.shipping, G = S && S.gatun;
    $("#gatun").innerHTML = !G ? `<p class="muted">${S ? "The Panama Canal Authority's lake levels aren't in yet." : "Not available yet."}</p>` :
      `<div class="gatun"><div><div class="v">${G.ft.toFixed(1)} <small>ft</small> <span class="pill ${G.status}">${G.status === "low" ? "Low" : G.status === "watch" ? "Watch" : "Normal"}</span></div>
        <div class="s">${G.ch30 != null ? (G.ch30 >= 0 ? "Up " : "Down ") + Math.abs(G.ch30).toFixed(1) + " ft in 30 days" : ""}${G.yearAgo != null ? ` · ${G.yearAgo.toFixed(1)} ft a year ago` : ""} · ${day(G.date + "T12:00:00Z")}</div>
        <div class="s">The lake fills the canal's locks. Around ${G.low} ft the canal cut daily transits and how deep ships could load in 2023–24.</div></div>
        ${spark(G.pts.map((p) => p[1]), { min: Math.min(G.low - 1, ...G.pts.map((p) => p[1])), low: G.low, color: css("--cyan"), w: 160, h: 56 })}</div>`;
    $("#storms").innerHTML = !S ? '<li class="muted">Not available yet.</li>' : (S.storms || []).map((s) => `<li><span><b>${esc(s.name)}</b>${s.wind ? " · " + s.wind + " kt" : ""}</span><span class="meta">${s.lat.toFixed(1)}°, ${s.lon.toFixed(1)}° · ${esc(s.src)}${s.t ? " · " + esc(ago(s.t)) : ""}</span></li>`).join("") || '<li class="muted">No active tropical storms.</li>';
    if (S) $("#u-storm").textContent = "Updated " + ago(S.t);
  }

  // ---- simulator ----
  function renderSim() {
    const b = DATA && DATA.shipping && DATA.shipping.prices && DATA.shipping.prices.brent, cards = [];
    if (b && b.ch90 != null && b.ch90 >= 5) cards.push({ amp: Math.min(2, b.ch90 / 100), t: "Today's oil market", d: `Brent is ${pct(b.ch90, 0)} over 90 days. Run that rise through the economy for a year.` });
    cards.push({ amp: 0.5, t: "Red Sea stays shut", d: "Energy costs up about half for a year.", hyp: true });
    cards.push({ amp: 1, t: "Hormuz closes", d: "Energy costs double for a year.", hyp: true });
    cards.push({ amp: 1.5, t: "Hormuz and the Red Sea shut", d: "Energy costs up 150% for a year.", hyp: true });
    const note = b && b.ch90 != null && b.ch90 < 5 ? `<p class="note">Brent is ${pct(b.ch90, 0)} over 90 days, so there's no real price shock to run right now.</p>` : "";
    $("#simgo").innerHTML = cards.map((c) => `<a class="${c.hyp ? "hyp" : ""}" href="/simulator/#shock=energy:${c.amp.toFixed(2)}"><span class="tag">${c.hyp ? "Hypothetical" : "From today's prices"}</span><b>${esc(c.t)}</b><span class="amt">+${Math.round(c.amp * 100)}%</span><span>${esc(c.d)}</span></a>`).join("") + note;
  }

  // ---- Global Watch panels ----
  const LVL_LABEL = { red: "Red", orange: "Orange", green: "Green" };
  function renderWorld() {
    const w = WD, upd = (id, t) => { const el = $(id); if (el) el.textContent = t; };
    if (!w) { for (const id of ["#hotlist", "#dislist"]) $(id).innerHTML = '<li class="muted">The world feeds aren’t in yet. They arrive within 15 minutes of the first deploy.</li>'; for (const id of ["#outlist", "#millist", "#advlist", "#mkgrid", "#cylist"]) $(id).innerHTML = '<p class="muted">Not available yet.</p>'; return; }
    const age = "Updated " + ago(w.t);
    const H = w.hotspots || [], mx = Math.max(1, ...H.map((h) => h.n));
    $("#hotlist").innerHTML = H.slice(0, 8).map((h) => `<li><b>${esc(h.name)}</b><span class="n">${h.n}</span><span class="hbar"><i style="width:${Math.round(100 * h.n / mx)}%"></i></span>${h.links[0] ? `<a href="${esc(safeUrl(h.links[0].url))}" target="_blank" rel="noopener">${esc(h.links[0].title)}</a>` : ""}</li>`).join("") || '<li class="muted">No conflict reporting matched in the last 24 hours.</li>';
    upd("#u-hot", H.length ? H.length + " places · " + age : age);
    const D = (w.disasters || []).filter((d) => d.level !== "green").concat((w.disasters || []).filter((d) => d.level === "green")).slice(0, 9);
    $("#dislist").innerHTML = D.map((d) => `<li><span><span class="lvl ${d.level}">${LVL_LABEL[d.level]}</span><b>${esc(d.kind)}</b>${d.country ? " · " + esc(d.country) : d.name ? " · " + esc(d.name) : ""}</span><span class="meta">${d.sev ? esc(d.sev) + " · " : ""}${d.from ? day(d.from) : ""} · <a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener">GDACS</a></span></li>`).join("") || '<li class="muted">No alerts in the last ten days.</li>';
    const nRed = (w.disasters || []).filter((d) => d.level === "red").length, nOr = (w.disasters || []).filter((d) => d.level === "orange").length;
    upd("#u-dis", `${nRed} red · ${nOr} orange · ${age}`);
    const O = w.outages || [], omx = Math.max(1, ...O.map((o) => o.score));
    $("#outlist").innerHTML = O.length ? `<div class="bars">${O.slice(0, 8).map((o) => `<div><span>${esc(o.name)}</span><b>${o.score >= 1e4 ? Math.round(o.score / 1e3) + "k" : Math.round(o.score)}</b><i><span style="width:${Math.max(3, Math.round(100 * Math.sqrt(o.score / omx)))}%;background:#c79bff"></span></i></div>`).join("")}</div>` : '<p class="muted">No country-level outages detected in the last day.</p>';
    upd("#u-out", age);
    const M = w.mil, tn = Object.fromEntries(((DATA_W_META && DATA_W_META.theaters) || []).map((t) => [t.id, t.name]));
    if (M) { const tmx = Math.max(1, ...Object.values(M.byTheater));
      $("#millist").innerHTML = `<div class="bigline"><b>${M.n}</b><span>military aircraft broadcasting now</span></div><div class="bars">${Object.entries(M.byTheater).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div><span>${esc(tn[k] || k)}</span><b>${n}</b><i><span style="width:${Math.round(100 * n / tmx)}%;background:var(--mil)"></span></i></div>`).join("")}</div>`
        + (M.topTypes.length ? `<div class="chips2">${M.topTypes.map(([t, n]) => `<span>${esc(t)} ×${n}</span>`).join("")}</div>` : "");
    } else $("#millist").innerHTML = '<p class="muted">Not available right now.</p>';
    upd("#u-mil", age);
    const A = w.advisories || [], l4 = A.filter((a) => a.level === 4), l3 = A.filter((a) => a.level === 3);
    $("#advlist").innerHTML = A.length ? `<div class="bigline"><b>${l4.length}</b><span>countries at Level 4 · ${l3.length} at Level 3</span></div><div class="advl">${l4.slice(0, 10).map((a) => `<a href="${esc(safeUrl(a.link))}" target="_blank" rel="noopener"><span>${esc(a.country)}</span><span class="lvl red">L4</span></a>`).join("")}</div>${l4.length > 10 ? `<p class="note">and ${l4.length - 10} more</p>` : ""}` : '<p class="muted">Not available right now.</p>';
    upd("#u-adv", w.slowAt ? "Checked " + ago(w.slowAt) : "");
    const meta = (DATA_W_META && DATA_W_META.markets) || [], MK = w.markets || {};
    $("#mkgrid").innerHTML = meta.map((m) => { const x = MK[m.id]; if (!x) return `<div class="mk"><div class="k">${esc(m.name)}</div><div class="v">—</div></div>`;
      const v = m.unit === "$" ? "$" + x.value.toLocaleString("en-US", { maximumFractionDigits: m.dp }) : x.value.toLocaleString("en-US", { minimumFractionDigits: m.dp, maximumFractionDigits: m.dp }) + m.unit;
      const ch = m.unit === "%" ? (x.d1 >= 0 ? "+" : "−") + Math.abs(x.d1).toFixed(2) + " pts" : pct(x.ch1, 1);
      const up = m.id === "vix" ? x.d1 > 0 : null; const cls = up === null ? (x.d1 >= 0 ? "down" : "up") : up ? "up" : "down";
      return `<div class="mk"><div class="k">${esc(m.name)}</div><div class="v">${v}</div><div class="c ${cls}">${ch} <span class="muted">· ${day(x.date + "T12:00:00Z")}</span></div>${spark(x.pts.map((p) => p[1]), { min: Math.min(...x.pts.map((p) => p[1])), w: 150, h: 28, area: false, color: m.id === "vix" && x.value >= 30 ? css("--crit") : css("--cyan") })}</div>`; }).join("");
    upd("#u-mk", w.slowAt ? "Checked " + ago(w.slowAt) : "");
    const K = w.kev;
    $("#cylist").innerHTML = K ? `<div class="bigline"><b>${K.last30}</b><span>added in the last 30 days · ${K.total.toLocaleString()} in the catalog</span></div><ul class="cyl">${K.recent.slice(0, 6).map((v) => `<li><b>${esc(v.vendor)} ${esc(v.product)}</b>${v.ransomware ? '<span class="rw">Ransomware</span>' : "<span></span>"}<span class="meta">${esc(v.id)} · added ${day(v.added + "T12:00:00Z")} · ${esc(v.name)}</span></li>`).join("")}</ul>` : '<p class="muted">Not available right now.</p>';
    upd("#u-cy", w.slowAt ? "Checked " + ago(w.slowAt) : "");
  }
  function renderRisk() {
    const el = $("#risklist"); if (!el) return;
    const R = (WD && WD.risk) || [];
    if (!R.length) { el.innerHTML = '<p class="muted">Scores appear once the world collector has run.</p>'; return; }
    const SIG = { conflict: "Conflict", advisory: "Advisory", outage: "Internet", disaster: "Disaster" };
    el.innerHTML = R.slice(0, 16).map((c, i) => `<button class="rk${c.signals.length >= 3 ? " conv" : ""}" data-country="${esc(c.country)}"><span class="rn">${i + 1}</span><b>${esc(c.country)}</b>
      <span class="rs">${c.score}</span><span class="rd ${c.d24 > 0 ? "up" : c.d24 < 0 ? "down" : ""}">${c.d24 == null ? "" : c.d24 === 0 ? "±0" : (c.d24 > 0 ? "+" : "−") + Math.abs(c.d24)}</span>
      <span class="rbar"><i class="c1" style="width:${c.conflict}%"></i><i class="c2" style="width:${c.advisory}%"></i><i class="c3" style="width:${c.outage}%"></i><i class="c4" style="width:${c.disaster}%"></i></span>
      <span class="rsig">${c.signals.map((x) => `<em>${SIG[x]}</em>`).join("")}</span></button>`).join("");
    const conv = R.filter((c) => c.signals.length >= 3);
    $("#u-risk").textContent = (conv.length ? conv.length + " with 3+ warning signs · " : "") + "updated " + ago(WD.t);
  }
  $("#risklist") && $("#risklist").addEventListener("click", (e) => { const b = e.target.closest("[data-country]"); if (!b) return; const sel = $("#shade"); sel.value = "risk"; shade = "risk"; drawCountries(); applyZoom(); openCountry(b.dataset.country); });

  // ---- country briefing: everything the page knows about one country, plus today's headlines ----
  const MAP_TO = {}; for (const [k, v] of Object.entries(RISK_MAP)) for (const n of v) MAP_TO[n] = k;
  const fromMapName = (n) => MAP_TO[n] || ({ "Dem. Rep. Congo": "DR Congo", "Central African Rep.": "Central African Republic", "S. Sudan": "South Sudan", "Bosnia and Herz.": "Bosnia and Herzegovina", "Dominican Rep.": "Dominican Republic", "Macedonia": "North Macedonia", "Eq. Guinea": "Equatorial Guinea", "W. Sahara": "Western Sahara", "Solomon Is.": "Solomon Islands", "eSwatini": "Eswatini" }[n]) || n;
  const ALIASES = { "Israel and Palestine": ["israel", "palestine", "gaza", "west bank"], "DR Congo": ["democratic republic of the congo", "dr congo", "congo (kinshasa)"], "United States": ["united states", "usa"], "Myanmar": ["myanmar", "burma"] };
  const inCountry = (txt, c) => { const t = String(txt || "").toLowerCase(), names = ALIASES[c] || [c.toLowerCase()]; return names.some((n) => t.includes(n)); };
  const lastPart = (n) => String(n || "").split(",").pop().trim();
  let drawer = null, drawerFor = null, CFACTS = null, lastNews = null;
  const loadFacts = () => (CFACTS ? Promise.resolve(CFACTS) : fetch("/api/countries").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => (CFACTS = j || { countries: [], indicators: [] })));
  function openCountry(name) {
    if (!name) return; drawerFor = name;
    if (!drawer) { drawer = document.createElement("aside"); drawer.className = "cdrawer"; drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-label", "Country briefing"); document.body.appendChild(drawer);
      drawer.addEventListener("click", (e) => { if (e.target.closest("[data-cclose]")) closeCountry(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drawer && !drawer.hidden) closeCountry(); }); }
    drawer.hidden = false; lastNews = null; renderCountry(null);
    loadFacts().then(() => { if (drawerFor === name) renderCountry(lastNews); });
    try { history.replaceState(null, "", "#country=" + encodeURIComponent(name)); } catch (e) {}
    fetch("/api/country?name=" + encodeURIComponent(name), { signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { lastNews = j || { articles: [], error: "unavailable" }; if (drawerFor === name) renderCountry(lastNews); });
    // show it on the map
    const f = countries && countries.find((d) => fromMapName(d.properties.name) === name || d.properties.name === name);
    if (f) { if (globe) turnTo(d3.geoCentroid(f), 2.2); else { const b = path.bounds(f), dx = b[1][0] - b[0][0], dy = b[1][1] - b[0][1], k = Math.max(1, Math.min(12, 0.7 / Math.max(dx / Wd, dy / Ht))); svg.transition().duration(reduce ? 0 : 800).call(zoom.transform, d3.zoomIdentity.translate(Wd / 2, Ht / 2).scale(k).translate(-(b[0][0] + b[1][0]) / 2, -(b[0][1] + b[1][1]) / 2)); } }
  }
  function closeCountry() { if (drawer) drawer.hidden = true; drawerFor = null; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
  function renderCountry(news) {
    const c = drawerFor, W = WD || {}, R = (W.risk || []).find((x) => x.country === c), rank = R ? (W.risk || []).indexOf(R) + 1 : null;
    const hs = (W.hotspots || []).filter((h) => inCountry(lastPart(h.name), c)).slice(0, 6);
    const dz = (W.disasters || []).filter((d) => inCountry(d.country, c));
    const adv = (W.advisories || []).find((a) => inCountry(a.country, c) && (ALIASES[c] || [c.toLowerCase()]).some((n) => a.country.toLowerCase().startsWith(n)));
    const out = (W.outages || []).find((o) => inCountry(o.name, c));
    const ac = ACL && ACL.countries ? ACL.countries.find((x) => inCountry(x.country, c)) : null;
    const mil = W.mil && W.mil.ac && countries ? (() => { const f = countries.find((d) => fromMapName(d.properties.name) === c); return f ? W.mil.ac.filter((a) => d3.geoContains(f, [a.lon, a.lat])).length : null; })() : null;
    const row = (k, v, cls = "") => `<div class="crow ${cls}"><span>${k}</span><b>${v}</b></div>`;
    const lvl = (n) => ["", "Exercise normal precautions", "Exercise increased caution", "Reconsider travel", "Do not travel"][n] || "";
    drawer.innerHTML = `<div class="chead"><div><div class="ck">Country briefing</div><h2>${esc(c)}</h2></div><button class="chip act" data-cclose aria-label="Close">✕</button></div>
      ${R ? `<div class="cscore"><b>${R.score}</b><span>risk score${rank ? " · #" + rank + " on our list" : ""}${R.d24 ? " · " + (R.d24 > 0 ? "+" : "−") + Math.abs(R.d24) + " in 24 h" : ""}</span></div>
        <div class="rbar big"><i class="c1" style="width:${R.conflict}%"></i><i class="c2" style="width:${R.advisory}%"></i><i class="c3" style="width:${R.outage}%"></i><i class="c4" style="width:${R.disaster}%"></i></div>` : `<p class="muted">No warning signs in our sources right now.</p>`}
      <div class="cbgrid">
        ${row("Travel advisory", adv ? "Level " + adv.level + " · " + lvl(adv.level) : "—", adv && adv.level >= 3 ? "crit" : "")}
        ${row("Internet", out ? "Outage score " + Math.round(out.score).toLocaleString() : "No outage flagged", out && out.score >= 1e4 ? "crit" : out ? "warn" : "")}
        ${row("Disaster alerts", dz.length ? dz.map((d) => d.level + " " + d.kind.toLowerCase()).join(", ") : "None", dz.some((d) => d.level === "red") ? "crit" : dz.length ? "warn" : "")}
        ${row("Conflict reporting, 24 h", R && R.articles ? R.articles.toLocaleString() + " articles" : "Little or none", R && R.signals.includes("conflict") ? "warn" : "")}
        ${mil != null ? row("Military aircraft broadcasting", String(mil)) : ""}
        ${ac ? row("ACLED, 30 days", ac.n + " events · " + ac.dead.toLocaleString() + " deaths reported", "crit") : ""}
      </div>
      ${factsHTML(c)}
      ${hs.length ? `<h3>Places in the reporting</h3><ul class="clist">${hs.map((h) => `<li><b>${esc(h.name.split(",")[0])}</b><span>${h.n.toLocaleString()} articles</span></li>`).join("")}</ul>` : ""}
      <h3>Today’s headlines</h3>
      ${!news ? '<p class="muted">Loading…</p>' : news.articles && news.articles.length ? `<ul class="cnews">${news.articles.map((a) => `<li><a href="${esc(safeUrl(a.url))}" target="_blank" rel="noopener">${esc(a.title)}</a><span>${esc(a.domain)}${a.seen ? " · " + esc(ago(new Date(a.seen).toISOString())) : ""}</span></li>`).join("")}</ul><p class="note">From GDELT’s monitoring of English-language news. Headlines are unverified.</p>` : '<p class="muted">No headlines found in the last 24 hours' + (news.error ? " (GDELT didn’t answer)" : "") + ".</p>"}
      <div class="row"><a class="chip act" href="/countries.html#name=${encodeURIComponent(c)}">Full country profile</a><a class="chip act" href="/simulator/#shock=warrisk">Play a wider war in the simulator</a></div>`;
  }
  // a few World Bank facts with where the country ranks
  function factsHTML(name) {
    if (!CFACTS || !CFACTS.countries) return "";
    const list = CFACTS.countries.filter((x) => x.risk === name), f = list.find((x) => x.name === name) || list[0]; if (!f) return "";
    const I = Object.fromEntries((CFACTS.indicators || []).map((i) => [i.k, i]));
    const big = (v) => { const a = Math.abs(v); return a >= 1e12 ? (v / 1e12).toFixed(1) + " T" : a >= 1e9 ? (v / 1e9).toFixed(1) + " B" : a >= 1e6 ? (v / 1e6).toFixed(1) + " M" : a >= 1e4 ? Math.round(v / 1e3) + " k" : Math.round(v).toLocaleString(); };
    const fm = (k) => { const v = f.v[k]; if (!v) return null; const u = (I[k] || {}).unit || ""; return u === "$" ? "$" + big(v[0]) : /%/.test(u) ? (Math.abs(v[0]) < 10 ? v[0].toFixed(1) : Math.round(v[0])) + "%" : u === "years" ? v[0].toFixed(1) + " yrs" : big(v[0]); };
    const cells = ["pop", "gdppc", "growth", "infl", "life", "mil", "battle", "refugees"].filter((k) => f.v[k]).map((k) => `<div><span>${esc((I[k] || {}).label || k)}</span><b>${fm(k)}</b><em>${f.v[k][1]}${f.rank && f.rank[k] ? " · #" + f.rank[k][0] + " of " + f.rank[k][1] : ""}</em></div>`).join("");
    return cells ? `<h3>${esc(f.name)} in numbers</h3><div class="cfacts">${cells}</div><p class="note">${esc([f.capital && "Capital " + f.capital, f.region, f.income].filter(Boolean).join(" · "))}. World Bank, latest year.</p>` : "";
  }
  { const m = /^#country=(.+)$/.exec(location.hash); if (m) setTimeout(() => { try { openCountry(decodeURIComponent(m[1])); } catch (e) {} }, 1800); }
  window.__openCountry = (n) => openCountry(n);
  $("#globe") && $("#globe").addEventListener("click", () => setGlobe(!globe));
  try { if (localStorage.getItem("gw-globe") === "1") setTimeout(() => setGlobe(true), 0); } catch (e) {}
  let DATA_W_META = null;
  document.getElementById("shade").addEventListener("change", (e) => { shade = e.target.value; drawCountries(); applyZoom(); });

  // ---- load ----
  function renderAll() {
    if (DATA && DATA.meta && DATA.meta.chokepoints) CPS = DATA.meta.chokepoints;
    $("#risk-asof").textContent = DATA && DATA.meta ? new Date(DATA.meta.riskAsOf + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—";
    drawCountries(); drawWorld(); drawCps(); drawIncidents(); drawStorms(); applyZoom();
    renderWorld(); renderRisk(); renderThesis(); renderStrip(); renderLedger(); renderDetail(); renderPrices(); renderLocal(); renderTrends(); renderHarbor(); renderAcled(); renderQuakes(); renderWatch(); renderIncidents(); renderWeather(); renderSim();
    const S = DATA && DATA.shipping, A = DATA && DATA.ais;
    $("#u-map").textContent = A ? `${A.ships.length} live ships · sampled ${ago(A.t)}` : S ? "Live ships appear after the first 15-minute sample" : "";
    $("#u-map").classList.toggle("err", !S);
    $("#live-dot").classList.toggle("stale", !S || Date.now() - Date.parse(S.t) > 3 * 36e5);
  }
  async function load() {
    try { const r = await fetch("/api/shipping", { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error("HTTP " + r.status); DATA = await r.json(); }
    catch (e) { if (!DATA) { DATA = DATA || undefined; $("#u-map").textContent = "Couldn't reach the shipping data. Showing typical flows only."; $("#u-map").classList.add("err"); } }
    try { const r = await fetch("/api/world", { signal: AbortSignal.timeout(12000) }); if (r.ok) { const j = await r.json(); WD = j.world; DATA_W_META = j.meta; } } catch (e) {}
    try { const r = await fetch("/api/harbor", { signal: AbortSignal.timeout(8000) }); if (r.ok) HB = await r.json(); } catch (e) {}
    try { const r = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson", { signal: AbortSignal.timeout(10000) }); if (r.ok) EQ = parseQuakes(await r.json()); } catch (e) {}
    let vk = null; try { vk = localStorage.getItem("cp-view"); } catch (e) {}
    if (vk) { try { const r = await fetch("/api/acled?k=" + encodeURIComponent(vk), { signal: AbortSignal.timeout(12000), cache: "no-store" }); ACL = r.ok ? await r.json() : null; } catch (e) {} }
    RP.live = null; // fresh live data underneath any replay
    renderAll();
    if (RP.on && RP.frames.length) rpApply();
  }
  new ResizeObserver(layout).observe(box);
  layout(); renderAll(); load(); rpInit(); setInterval(load, 300000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  if (location.hash === "#tour") setTimeout(startTour, 2500);
  // wall mode: spin up the globe and run the tour
  if (/[?&]wall\b/.test(location.search)) setTimeout(() => { box.scrollIntoView({ block: "start" }); if (!globe) setGlobe(true); startTour(); }, 2500);
  requestAnimationFrame(frame);
})();
