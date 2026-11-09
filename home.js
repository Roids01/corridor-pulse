/* Home panels: door-to-door commute against a usual day, the winter watch, the garden, and the New England
   power grid. Everything comes from /api/home (netlify/functions/home-collect.mjs, every 20 minutes). */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hm = (t) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).replace(/\s?[AP]M$/, "");
  const clock = (t) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
  const ago = (t) => { const m = Math.round((Date.now() - Date.parse(t)) / 6e4); return m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " d ago"; };
  const dayName = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { weekday: "short" });
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const ROUTE = { "111": ["111", "#ffc72c", "#111"], "Green-E": ["E", "#00843d", "#fff"], Blue: ["Blue", "#003da5", "#fff"] };
  const routeTag = (r) => { const x = ROUTE[r] || [r, "#666", "#fff"]; return `<span class="rtag" style="background:${x[1]};color:${x[2]}">${esc(x[0])}</span>`; };
  const nowMin = () => { const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, hour: "2-digit", minute: "2-digit" }).formatToParts(new Date()); const g = (k) => +p.find((x) => x.type === k).value; return (g("hour") % 24) * 60 + g("minute"); };

  /* ---------- commute ---------- */
  function trip(label, T, usual, curve) {
    if (!T) return `<div class="trip"><div class="tk">${label}</div><div class="tv muted">—</div><div class="ts muted">No connection in the next hour of predictions</div></div>`;
    const d = usual != null ? T.min - usual : null;
    const lvl = d == null ? "" : d >= 15 ? "crit" : d >= 6 ? "warn" : "ok";
    const vs = d == null ? `<span class="muted">learning your usual trip</span>` : `<span class="${lvl}">${d > 0 ? "+" + d : d === 0 ? "±0" : d} vs. usual ${usual}</span>`;
    const legs = T.legs.map((l) => `${routeTag(l.route)} <span>${hm(l.dep)}</span><span class="arr">→</span><span>${hm(l.arr)}</span>`).join('<span class="xfer">walk</span>');
    return `<div class="trip ${lvl}"><div class="tk">${label}</div><div class="tv">${T.min}<small> min</small></div><div class="ts">${vs} · arrive ${clock(T.legs[T.legs.length - 1].arr)}</div><div class="legs">${legs}</div>${curveSvg(curve, T.min)}</div>`;
  }
  function curveSvg(curve, cur) {
    if (!curve || curve.filter((v) => v != null).length < 3) return "";
    const w = 300, h = 46, vals = curve.filter((v) => v != null), lo = Math.min(...vals, cur) - 3, hi = Math.max(...vals, cur) + 3;
    const x = (i) => (i / 23) * w, y = (v) => h - 4 - ((v - lo) / (hi - lo || 1)) * (h - 10);
    let d = "", on = false; curve.forEach((v, i) => { if (v == null) { on = false; return; } d += (on ? "L" : "M") + x(i).toFixed(1) + "," + y(v).toFixed(1); on = true; });
    const nx = (nowMin() / 1440) * w;
    return `<svg class="tcurve" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Typical trip time by hour of day"><path d="${d}" fill="none" stroke="${css("--muted")}" stroke-width="1.4" vector-effect="non-scaling-stroke"/><circle cx="${nx.toFixed(1)}" cy="${y(cur).toFixed(1)}" r="3.5" fill="${css("--amber")}"/><text x="2" y="${h - 1}" class="ax">12a</text><text x="${w / 2}" y="${h - 1}" class="ax" text-anchor="middle">noon</text><text x="${w - 2}" y="${h - 1}" class="ax" text-anchor="end">11p</text></svg>`;
  }
  // how dependable each weekday hour is: typical door-to-door time, a bad day, and how often within 5 minutes of typical
  let relWay = new Date().getHours() >= 12 ? "home" : "work";
  function relHTML(R) {
    const rows = R && R[relWay]; if (!rows || rows.length < 3) return "";
    const H = rows.filter((r) => r.h >= 5 && r.h <= 21), mx = Math.max(...H.map((r) => r.bad)), best = H.slice().sort((a, b) => b.onTime - a.onTime || a.typical - b.typical)[0];
    const fmtH = (h) => (h % 12 || 12) + (h < 12 ? "a" : "p");
    return `<div class="rel"><div class="rel-h"><b>When is it dependable?</b><span class="seg rel-seg" role="group" aria-label="Which trip"><button data-rel="work" aria-pressed="${relWay === "work"}">To work</button><button data-rel="home" aria-pressed="${relWay === "home"}">Home</button></span></div>
      <div class="rel-bars" role="img" aria-label="Typical and bad-day trip time by hour">${H.map((r) => `<div class="rb" title="${fmtH(r.h)}: typical ${r.typical} min, bad day ${r.bad} min, within 5 min ${r.onTime}% of days (${r.n} samples)"><i class="bad" style="height:${Math.round((100 * r.bad) / mx)}%"></i><i class="typ" style="height:${Math.round((100 * r.typical) / mx)}%"></i><span>${fmtH(r.h)}</span><em class="${r.onTime >= 80 ? "ok" : r.onTime >= 60 ? "warn" : "crit"}">${r.onTime}%</em></div>`).join("")}</div>
      <p class="note">Weekdays, last ${R.days || 28} days: solid bar is the typical trip, faint bar a bad day (1 in 10 is worse); the % is how often the trip came within 5 minutes of typical. Most dependable: <b>${fmtH(best.h)}</b> (${best.onTime}%, about ${best.typical} min).</p></div>`;
  }
  function renderCommute(H) {
    const c = H.commute, el = $("#commute");
    if (!c) { el.innerHTML = '<p class="muted">The commute timer starts with the first 10-minute run of the home collector.</p>'; return; }
    el.innerHTML = `<div class="trips">${trip("To Brigham Circle", c.work, c.usualWork, c.curveWork)}${trip("Home to Chelsea", c.home, c.usualHome, c.curveHome)}</div>` +
      (c.samples < 300 ? `<p class="note">Learning what a usual trip looks like: ${c.samples} samples so far. The comparison gets steady after about a week.</p>` : "") + relHTML(H.reliability);
    $("#u-commute").textContent = "If you left now · " + ago(c.t);
    const rs = el.querySelector(".rel-seg"); if (rs) rs.addEventListener("click", (e) => { const b = e.target.closest("[data-rel]"); if (!b) return; relWay = b.dataset.rel; renderCommute(H); });
  }

  /* ---------- winter watch ---------- */
  function renderWinter(H) {
    const w = H.winter, el = $("#winter");
    if (!w) { el.innerHTML = '<p class="muted">Waiting for the first check of the city pages.</p>'; return; }
    const P = ["chelsea", "boston"].map((k) => (w.places || {})[k]).filter(Boolean);
    const pills = P.map((p) => `<div class="wplace ${p.active ? "on" : ""}"><span class="wk">${esc(p.name)}</span><span class="pill ${p.active ? "crit" : "ok"}">${p.active ? "Parking ban" : "No ban"}</span>${p.snow[0] ? `<span class="wtx">${esc(p.snow[0].text)}</span>` : ""}<a href="${esc(p.url)}" target="_blank" rel="noopener">source</a></div>`).join("");
    const al = (w.alerts || []).map((a) => `<li><span class="tag warn">NWS</span>${esc(a.event)}${a.ends ? ` <span class="muted">until ${esc(new Date(a.ends).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric" }))}</span>` : ""}</li>`).join("");
    const st = P.flatMap((p) => p.street.map((s) => ({ ...s, who: p.name })));
    const wz = (w.work || []).slice(0, 8);
    el.innerHTML = `<div class="wplaces">${pills}</div>
      ${al ? `<ul class="alerts wl">${al}</ul>` : ""}
      <h3 class="subh">Street work and closures</h3>
      <ul class="alerts wl">${st.map((s) => `<li><span class="tag info">${esc(s.who)}</span>${esc(s.text)}</li>`).join("")}${wz.map((z) => `<li><span class="tag info">Boston</span><b>${esc(z.where)}</b>${z.what ? ": " + esc(z.what) : ""}${z.to ? ` <span class="muted">until ${esc(z.to)}</span>` : ""}</li>`).join("") || '<li class="muted">No street work notices on the corridor right now.</li>'}</ul>
      <p class="note">Read from Chelsea's news page and Boston's home page every 30 minutes (neither city publishes this as data), plus Boston's public works zones on Huntington, Tremont, Longwood and the other corridor streets. Check the city before you move the car.</p>`;
    $("#u-winter").textContent = H.snowAt ? "Checked " + ago(H.snowAt) : "";
  }

  /* ---------- garden ---------- */
  const LVL = { "hard freeze": "crit", frost: "warn", "frost possible": "warn" };
  function renderGarden(H) {
    const g = H.garden, el = $("#garden");
    if (!g) { el.innerHTML = '<p class="muted">Waiting for the first forecast.</p>'; return; }
    const days = (g.days || []).slice(0, 7);
    const lo = Math.min(28, ...days.map((d) => d.lo ?? 99)), hi = Math.max(60, ...days.map((d) => d.hi ?? 0));
    const Y = (v) => 70 - ((v - lo) / (hi - lo)) * 60;
    const bars = days.map((d, i) => { const x = 18 + i * 40; return d.lo == null ? "" : `<g><rect x="${x}" y="${Y(d.hi).toFixed(1)}" width="14" height="${Math.max(2, Y(d.lo) - Y(d.hi)).toFixed(1)}" rx="3" fill="${d.lo <= 32 ? css("--cyan") : css("--ok")}" opacity=".8"/><text x="${x + 7}" y="${(Y(d.hi) - 3).toFixed(1)}" text-anchor="middle" class="ax">${d.hi}</text><text x="${x + 7}" y="${(Y(d.lo) + 10).toFixed(1)}" text-anchor="middle" class="ax">${d.lo}</text><text x="${x + 7}" y="94" text-anchor="middle" class="ax">${i ? dayName(d.d) : "Today"}</text></g>`; }).join("");
    const fz = `<line x1="8" x2="300" y1="${Y(32).toFixed(1)}" y2="${Y(32).toFixed(1)}" stroke="${css("--cyan")}" stroke-dasharray="3 3" stroke-width="1"/><text x="300" y="${(Y(32) - 2).toFixed(1)}" text-anchor="end" class="ax">32°</text>`;
    el.innerHTML = `<div class="gtop"><div><div class="tk">Tonight's low</div><div class="tv ${LVL[g.tonightLevel] || ""}">${g.tonight ?? "—"}°</div><div class="ts">${g.tonightLevel ? `<span class="pill ${LVL[g.tonightLevel]}">${esc(g.tonightLevel)}</span> cover tender plants` : "No frost tonight"}</div></div>
      <div><div class="tk">Soil, 2 in.</div><div class="tv">${g.soil ?? "—"}°</div><div class="ts">${g.soil == null ? "" : g.soil >= 60 ? "Warm enough for peppers" : g.soil >= 50 ? "Cool-season crops grow" : g.soil >= 40 ? "Garlic and cover crops" : "Dormant"}</div></div>
      <div><div class="tk">Next frost</div><div class="tv sm">${g.nextFrost ? esc(dayName(g.nextFrost.d)) + " " + g.nextFrost.lo + "°" : "None in 7 days"}</div><div class="ts">${g.sunrise ? "Sun " + clock(g.sunrise) + "–" + clock(g.sunset) : ""}</div></div></div>
      <svg class="gbars" viewBox="0 0 310 98" role="img" aria-label="Seven-day highs and lows">${fz}${bars}</svg>
      ${g.season ? `<p class="note">Since ${esc(new Date(g.season.since + "T12:00").toLocaleDateString("en-US", { month: "long", day: "numeric" }))}: <b>${g.season.gdd.toLocaleString()}</b> growing degree days (base 50°F) and ${g.season.rain} in. of rain. Hot peppers want about 1,500 from transplant to harvest.</p>` : ""}`;
    $("#u-garden").textContent = "Open-Meteo · " + ago(H.t);
  }

  /* ---------- power grid ---------- */
  const FUEL_C = { gas: "#f2a43a", nuclear: "#c79bff", hydro: "#3f7ee8", wind: "#58c4d8", solar: "#f2e14a", oil: "#ff5c62", coal: "#8a6a50", wood: "#9ad27a", refuse: "#8a97a6", "landfill gas": "#7fa08a", other: "#556" };
  function renderGrid(H) {
    const g = H.grid, el = $("#grid");
    if (!g) { el.innerHTML = '<p class="muted">Waiting for ISO New England.</p>'; return; }
    const bar = g.mix.map((m) => `<span style="flex:${m.mw};background:${FUEL_C[m.k] || "#556"}" title="${esc(m.k)} ${m.pct}%"></span>`).join("");
    const leg = g.mix.filter((m) => m.pct >= 1).map((m) => `<span><i style="background:${FUEL_C[m.k] || "#556"}"></i>${esc(m.k)} <b>${Math.round(m.pct)}%</b></span>`).join("");
    const S = g.series || []; let sp = "";
    if (S.length > 3) { const w = 300, h = 44, v = S.map((p) => p[1]), lo = Math.min(...S.map((p) => p[2])) * .9, hi = Math.max(...v) * 1.02, x = (i) => (i / (S.length - 1)) * w, y = (q) => h - ((q - lo) / (hi - lo || 1)) * h;
      sp = `<svg class="tcurve" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Generation today"><path d="${S.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p[1]).toFixed(1)).join("")}" fill="none" stroke="${css("--cyan")}" stroke-width="1.5" vector-effect="non-scaling-stroke"/><path d="${S.map((p, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(p[2]).toFixed(1)).join("")}" fill="none" stroke="#f2a43a" stroke-width="1" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/></svg>`; }
    const D = H.demand;
    el.innerHTML = `<div class="gtop"><div><div class="tk">Generating now</div><div class="tv">${(g.total / 1000).toFixed(1)}<small> GW</small></div><div class="ts">${clock(g.t)}</div></div>
      <div><div class="tk">Clean share</div><div class="tv ${g.cleanPct >= 40 ? "ok" : ""}">${g.cleanPct}%</div><div class="ts">nuclear, hydro, wind, solar</div></div>
      <div><div class="tk">Burning oil</div><div class="tv ${g.oilPct >= 5 ? "crit" : g.oilPct >= 1 ? "warn" : ""}">${g.oilPct}%</div><div class="ts">${g.oilPct >= 1 ? "a cold-snap sign" : "none right now"}</div></div></div>
      <div class="mixbar">${bar}</div><div class="mixleg">${leg}</div>${sp}
      <p class="note">Generation inside New England from ISO New England's fuel mix, today so far (solid: total; dashed: natural gas). Imports from Québec and New York aren't counted.${D ? ` Demand ${(D.mw / 1000).toFixed(1)} GW${D.vsYesterday != null ? `, ${D.vsYesterday >= 0 ? "+" : ""}${D.vsYesterday}% vs. this time yesterday` : ""} (EIA).` : ""}</p>`;
    $("#u-grid").textContent = "ISO New England · " + ago(g.t);
  }

  /* ---------- sky tonight (worked out here, no feed needed) ---------- */
  const dur = (ms) => { const m = Math.round(Math.abs(ms) / 6e4); return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min"; };
  const mmss = (ms) => { const s = Math.round(Math.abs(ms) / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const dayOf = (ms) => new Date(ms).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" });
  function moonSvg(m) {
    // lit part of the disc: an ellipse terminator across a half circle
    const r = 26, k = Math.cos(2 * Math.PI * m.age / 29.530588853), sweepOuter = m.waxing ? 1 : 0, rx = Math.abs(k) * r;
    const lit = `M30,${30 - r} A${r},${r} 0 0 ${sweepOuter} 30,${30 + r} A${rx.toFixed(2)},${r} 0 0 ${(k > 0) === m.waxing ? 0 : 1} 30,${30 - r} Z`;
    return `<svg class="moon" viewBox="0 0 60 60" role="img" aria-label="${esc(m.name)}, ${Math.round(m.lit * 100)}% lit"><circle cx="30" cy="30" r="${r}" class="dark"/><path d="${lit}" class="lit"/></svg>`;
  }
  function renderSky() {
    const el = $("#sky"); if (!el || !window.cpSky) return;
    const now = Date.now(), S = window.cpSky.sky(now), M = S.moon;
    const after = S.set && now > S.set, next = after ? window.cpSky.sunTimes(window.cpSky.nyDay(now + 864e5), 42.3918, -71.0328) : null;
    const pos = S.rise && S.set ? Math.max(0, Math.min(1, (now - S.rise) / (S.set - S.rise))) : 0;
    const arcX = 10 + pos * 280, arcY = 70 - Math.sin(pos * Math.PI) * 55;
    el.innerHTML = `<div class="sky-top">
        <div><div class="tk">Sunrise</div><div class="tv sm">${clock(after ? next.rise : S.rise)}</div><div class="ts">${after ? "tomorrow · " : ""}first light ${clock(S.dawn)}</div></div>
        <div><div class="tk">Sunset</div><div class="tv sm">${clock(S.set)}</div><div class="ts">dark by ${clock(S.dusk)}</div></div>
        <div><div class="tk">Daylight</div><div class="tv sm">${dur(S.len)}</div><div class="ts">${S.change < 0 ? "−" : "+"}${mmss(S.change)} vs. yesterday</div></div></div>
      <svg class="sunarc" viewBox="0 0 300 80" role="img" aria-label="${S.up ? "Where the sun is between sunrise and sunset" : "The sun is down"}"><path d="M10,70 Q150,-40 290,70" class="arc"/><line x1="0" x2="300" y1="70" y2="70" class="hz"/>${S.up ? `<circle cx="${arcX.toFixed(1)}" cy="${arcY.toFixed(1)}" r="7" class="sun"/>` : ""}<text x="10" y="79" class="ax">${clock(S.rise)}</text><text x="290" y="79" text-anchor="end" class="ax">${clock(S.set)}</text><text x="150" y="79" text-anchor="middle" class="ax">noon ${clock(S.noon)}</text></svg>
      <div class="moonrow">${moonSvg(M)}<div><b>${esc(M.name)}</b>, ${Math.round(M.lit * 100)}% lit<div class="ts">Full moon ${dayOf(M.nextFull)} · new moon ${dayOf(M.nextNew)}</div></div></div>
      <p class="note">${S.daysToSolstice > 0 && S.daysToSolstice < 183 ? `${S.daysToSolstice} days to the shortest day (${dur(S.winterLen)} of daylight on December 21). ` : S.change > 0 ? "Days are getting longer. " : ""}Golden hour starts about ${clock(S.golden)}. Times for Chelsea, worked out on this device.</p>`;
    $("#u-sky").textContent = dayOf(now);
  }
  /* ---------- countries you starred on the Countries page ---------- */
  async function renderWatch() {
    const el = $("#watch"); if (!el) return;
    const W = window.cpWatch ? window.cpWatch.get() : [];
    if (!W.length) { el.innerHTML = '<p class="muted">Star the countries you follow on the <a href="/countries.html">Countries</a> page and their live risk scores show up here.</p>'; $("#u-watch").textContent = ""; return; }
    let R = [];
    try { const r = await fetch("/api/world", { signal: AbortSignal.timeout(12000) }); if (r.ok) { const j = await r.json(); R = (j.world && j.world.risk) || []; } } catch (e) {}
    const rows = W.map((n) => { const r = R.find((x) => x.country === n); return { n, r }; }).sort((a, b) => ((b.r && b.r.score) || 0) - ((a.r && a.r.score) || 0));
    el.innerHTML = `<div class="wstrip">${rows.map(({ n, r }) => `<a class="wcard${r && r.d24 >= 5 ? " rising" : ""}" href="/countries.html#name=${encodeURIComponent(n)}"><span class="wn">${esc(n)}</span><span class="ws">${r ? r.score : "—"}</span><span class="wd ${r && r.d24 > 0 ? "up" : r && r.d24 < 0 ? "dn" : ""}">${r ? (r.d24 > 0 ? "▲ " + r.d24 : r.d24 < 0 ? "▼ " + -r.d24 : "steady") : "quiet"}</span></a>`).join("")}</div>`;
    $("#u-watch").textContent = W.length + " starred";
  }
  document.addEventListener("watch:change", renderWatch);
  renderSky(); renderWatch(); setInterval(renderSky, 60000); setInterval(renderWatch, 600000);

  async function load() {
    let H = null;
    try { const r = await fetch("/api/home", { signal: AbortSignal.timeout(12000) }); if (r.ok) H = await r.json(); } catch (e) {}
    if (!H || !H.t) { for (const id of ["commute", "winter", "garden", "grid"]) { const el = $("#" + id); if (el && /skel/.test(el.innerHTML)) el.innerHTML = '<p class="muted">Not available yet. The home collector runs every 20 minutes once deployed.</p>'; } return; }
    for (const f of [renderCommute, renderWinter, renderGarden, renderGrid]) { try { f(H); } catch (e) { console.error(e); } }
    window.__home = H; document.dispatchEvent(new Event("home:data"));
  }
  load(); setInterval(load, 120000);
  document.addEventListener("theme:change", () => { if (window.__home) for (const f of [renderCommute, renderWinter, renderGarden, renderGrid]) { try { f(window.__home); } catch (e) {} } });
})();
