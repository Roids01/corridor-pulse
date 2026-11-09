/* Today: the three things that matter right now, in plain words, at the top of My Pulse. Built from what the
   other panels already load (weather, the T, home, the city, countries you watch) plus your own settings. */
(function () {
  "use strict";
  const el = document.getElementById("today"); if (!el) return;
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ES = window.cpLang === "es", L = (en, es) => (ES ? es : en), LOC = ES ? "es-US" : "en-US";
  const tz = { timeZone: "America/New_York" };
  const clock = (t) => new Date(t).toLocaleTimeString(LOC, { ...tz, hour: "numeric", minute: "2-digit" });
  const day = (t) => new Date(t).toLocaleDateString(LOC, { ...tz, weekday: "long" });
  const nyHour = () => +new Intl.DateTimeFormat("en-US", { ...tz, hour: "numeric", hour12: false }).format(new Date()) % 24;
  const D = { civic: null, world: null, mine: null, status: null };
  const prefs = () => (window.cpPrefs ? window.cpPrefs.get() : { stops: [], streets: [], words: [], district: "" });

  function items() {
    const out = [], add = (pri, icon, html, href) => out.push({ pri, icon, html, href });
    const H = window.__home, WX = window.__pulseWx || [], ST = window.__pulseStat || {}, now = Date.now(), mo = new Date().getMonth() + 1;
    // safety first: snow emergencies and weather warnings
    for (const p of Object.values((H && H.winter && H.winter.places) || {})) if (p.active) add(9, "❄", L(`<b>Snow emergency in ${esc(p.name)}.</b> Move your car off posted streets.`, `<b>Emergencia de nieve en ${esc(p.name)}.</b> Retira tu carro de las calles señalizadas.`), "#p-winter");
    const al = [...new Set(WX.flatMap((w) => w.alerts || []).map((a) => a.event))];
    if (al.length) add(/Warning/i.test(al[0]) ? 8 : 6, "⚠", L(`<b>${esc(al[0])}</b> in effect${al.length > 1 ? ` (and ${al.length - 1} more)` : ""}.`, `<b>${esc(al[0])}</b> vigente${al.length > 1 ? ` (y ${al.length - 1} más)` : ""}.`), "#p-weather");
    // getting around
    const t = ST.transit; if (t && (t.lvl === "crit" || t.lvl === "warn")) add(t.lvl === "crit" ? 7 : 5, "🚇", L(`<b>The T: ${esc(t.v)}.</b> ${esc(t.s || "")}`, `<b>El T: ${esc(t.v)}.</b> ${esc(t.s || "")}`), "#p-transit");
    const C = H && H.commute, h = nyHour();
    if (C) { const k = h >= 5 && h < 11 ? "work" : h >= 14 && h < 20 ? "home" : null, T = k && C[k], u = k && C[k === "work" ? "usualWork" : "usualHome"];
      if (T && u) { const d = T.min - u; add(d >= 10 ? 6 : d >= 5 ? 4 : 2, "⏱", d >= 5 ? L(`<b>Door to door: ${T.min} min</b>, ${d} slower than usual. Leave a little early.`, `<b>Puerta a puerta: ${T.min} min</b>, ${d} más de lo normal. Sal un poco antes.`) : L(`Door to door ${k === "work" ? "to work" : "home"}: <b>${T.min} min</b>, about usual.`, `Puerta a puerta ${k === "work" ? "al trabajo" : "a casa"}: <b>${T.min} min</b>, lo normal.`), "#p-commute"); } }
    // the garden and the weather
    const g = H && H.garden; if (g && g.tonightLevel && (mo <= 5 || mo >= 9)) add(g.tonightLevel === "hard freeze" ? 5 : 4, "🌱", L(`<b>${g.tonightLevel === "hard freeze" ? "Hard freeze" : "Frost"} tonight</b> (${g.tonight}°). Cover or bring in tender plants.`, `<b>${g.tonightLevel === "hard freeze" ? "Helada fuerte" : "Helada"} esta noche</b> (${g.tonight}°). Cubre o entra las plantas delicadas.`), "#p-garden");
    // the city
    const CV = D.civic, P = prefs();
    if (CV) {
      const soon = (CV.meetings || []).filter((m) => m.t > now && m.t - now < 3 * 864e5)[0];
      if (soon) add(3, "🏛", L(`<b>${esc(soon.title)}</b> ${day(soon.t)}${soon.timed ? " at " + clock(soon.t) : ""}.`, `<b>${esc(soon.title)}</b> el ${day(soon.t)}${soon.timed ? " a las " + clock(soon.t) : ""}.`), "/civic.html#coming-up");
      const ag = (CV.agendas || []).find((a) => a.sum && a.d && Date.parse(a.d) > now - 864e5 && Date.parse(a.d) < now + 10 * 864e5);
      if (ag) add(3, "📋", L(`<b>On the agenda ${esc(ag.d.slice(5).replace("-", "/"))}:</b> ${esc(ag.sum.en[0] || "")}`, `<b>En la agenda del ${esc(ag.d.slice(8))}/${esc(ag.d.slice(5, 7))}:</b> ${esc((ag.sum.es || ag.sum.en)[0] || "")}`), "/civic.html#agendas");
      const st = P.streets.map((s) => s.toLowerCase());
      const near = (CV.zoning || []).find((z) => z.near || st.some((s) => z.addr.toLowerCase().includes(s.replace(/\s+(street|st|avenue|ave)\.?$/, ""))));
      if (near) add(4, "📍", L(`<b>Zoning near you:</b> ${esc(near.addr)}. ${esc(near.text.slice(0, 110))}${near.text.length > 110 ? "…" : ""}`, `<b>Zonificación cerca de ti:</b> ${esc(near.addr)}. ${esc(near.text.slice(0, 110))}${near.text.length > 110 ? "…" : ""}`), "/civic.html#coming-up");
      const fresh = (CV.mentions || []).filter((m) => now - Date.parse(m.first) < 2 * 864e5)[0];
      if (fresh) add(2, "🔎", L(`<b>City pages mention “${esc(fresh.kw[0])}”:</b> ${esc(fresh.text.slice(0, 100))}`, `<b>Las páginas de la ciudad mencionan “${esc(fresh.kw[0])}”:</b> ${esc(fresh.text.slice(0, 100))}`), "/civic.html#mentions-card");
    }
    // items you follow: on an upcoming agenda, or in minutes from the last ten days
    if (CV && window.cpFollow && window.cpFollowMatch) for (const f of window.cpFollow.get().slice(0, 10)) {
      const ag = (CV.agendas || []).find((a) => a.d && Date.parse(a.d) > now - 864e5 && Date.parse(a.d) < now + 14 * 864e5 && ((a.sum && a.sum.en) || []).some((x) => window.cpFollowMatch(f, x)));
      const mi = (CV.minutes || []).find((m) => m.d && now - Date.parse(m.d) < 10 * 864e5 && [...((m.sum && m.sum.en) || []), ...((m.sum && m.sum.votes) || []).map((v) => v.item)].some((x) => window.cpFollowMatch(f, x)));
      if (ag) add(3.5, "★", L(`<b>${esc(f)}</b> is on the agenda for ${day(Date.parse(ag.d + "T12:00:00"))}.`, `<b>${esc(f)}</b> está en la agenda del ${day(Date.parse(ag.d + "T12:00:00"))}.`), "/civic.html#follow-card");
      else if (mi) add(3, "★", L(`<b>${esc(f)}</b> came up at the council; see what happened.`, `<b>${esc(f)}</b> se trató en el concejo; mira qué pasó.`), "/civic.html#follow-card");
    }
    if (D.mine && D.mine.length) add(4, "🔎", L(`<b>Your words on city pages:</b> “${esc(D.mine[0].kw[0])}” on ${esc(D.mine[0].page)}${D.mine.length > 1 ? `, and ${D.mine.length - 1} more` : ""}.`, `<b>Tus palabras en las páginas de la ciudad:</b> “${esc(D.mine[0].kw[0])}” en ${esc(D.mine[0].page)}${D.mine.length > 1 ? `, y ${D.mine.length - 1} más` : ""}.`), "/civic.html#mine");
    // the world you watch
    const W = window.cpWatch ? window.cpWatch.get() : [], R = (D.world && D.world.risk) || [];
    const up = R.filter((r) => W.includes(r.country) && r.d24 >= 5).sort((a, b) => b.d24 - a.d24)[0];
    if (up) add(3, "🌍", L(`<b>${esc(up.country)}</b> risk up ${up.d24} to ${up.score} in 24 hours.`, `<b>${esc(up.country)}</b>: el riesgo subió ${up.d24} a ${up.score} en 24 horas.`), "/countries.html#name=" + encodeURIComponent(up.country));
    // always something: the weather and the light
    const ch = WX.find((w) => w.id === "chelsea") || WX[0];
    if (ch && ch.now) add(1, "☁", L(`Chelsea is <b>${esc(ch.now.temperature)}°</b> and ${esc(String(ch.now.shortForecast || "").toLowerCase())}.`, `En Chelsea hace <b>${esc(ch.now.temperature)}°</b>: ${esc(String(ch.now.shortForecast || "").toLowerCase())}.`), "#p-weather");
    if (window.cpSky) { const S = window.cpSky.sky(now); if (S.set && now < S.set) add(0.5, "🌇", L(`Sunset at <b>${clock(S.set)}</b>; ${S.change < 0 ? "a little shorter" : "a little longer"} than yesterday.`, `Atardece a las <b>${clock(S.set)}</b>.`), "#p-sky"); }
    return out.sort((a, b) => b.pri - a.pri);
  }

  /* next departures from your saved stops, straight from the MBTA */
  let DEP = null, depAt = 0;
  async function loadDepartures() {
    const S = prefs().stops; if (!S.length) { DEP = null; return; }
    if (Date.now() - depAt < 50000 && DEP) return; depAt = Date.now();
    DEP = await Promise.all(S.map(async (s) => { try {
      const r = await fetch(`https://api-v3.mbta.com/predictions?filter[stop]=${encodeURIComponent(s.stop)}&filter[route]=${encodeURIComponent(s.route)}&filter[direction_id]=${s.dir}&sort=departure_time&page[limit]=4&fields[prediction]=departure_time,arrival_time`, { signal: AbortSignal.timeout(10000) });
      const j = await r.json(); return { s, mins: (j.data || []).map((p) => Date.parse(p.attributes.departure_time || p.attributes.arrival_time)).filter((x) => x > Date.now() - 3e4).slice(0, 3).map((x) => Math.max(0, Math.round((x - Date.now()) / 6e4))) };
    } catch (e) { return { s, mins: null }; } }));
  }
  function depHTML() {
    if (!DEP) return `<a class="td-set" href="/settings.html">${L("＋ Add your stops for live departures here", "＋ Añade tus paradas para ver las salidas aquí")}</a>`;
    return `<div class="td-deps">${DEP.map(({ s, mins }) => `<div class="td-dep"><span class="td-rt" style="background:#${esc(s.color || "666")};color:#${esc(s.tcolor || "fff")}">${esc(s.rshort)}</span><span class="sn">${esc(s.sname)}<small>→ ${esc(s.dest)}</small></span><span class="mn">${mins == null ? "—" : mins.length ? mins.map((m) => (m === 0 ? L("now", "ya") : m + "′")).join(" · ") : L("none soon", "ninguno pronto")}</span></div>`).join("")}</div>`;
  }

  // how fresh is what you're reading: the age of each feed behind this card, and any source that's failing
  const age = (t) => { if (!t) return "—"; const m = Math.round((Date.now() - Date.parse(t)) / 6e4); return m < 60 ? m + L(" min", " min") : m < 2880 ? Math.round(m / 60) + " h" : Math.round(m / 1440) + L(" d", " d"); };
  function trustHTML() {
    const H = window.__home, bits = [[L("home", "casa"), H && H.t], [L("city", "ciudad"), D.civic && D.civic.t], [L("world", "mundo"), D.world && D.world.t]].filter((x) => x[1]);
    const bad = D.status ? Object.entries(D.status.collectors || {}).filter(([, c]) => c && ((c.errors || []).length || Date.now() - Date.parse(c.t) > 6 * 36e5)).length : 0;
    return `<p class="td-trust">${L("Checked", "Revisado")}: ${bits.map(([k, t]) => `${k} ${age(t)}`).join(" · ")}${bad ? ` · <a href="/status.html">${bad} ${L(bad === 1 ? "source having trouble" : "sources having trouble", bad === 1 ? "fuente con problemas" : "fuentes con problemas")}</a>` : ` · <a href="/status.html">${L("all sources answering", "todas las fuentes responden")}</a>`}</p>`;
  }
  let open = false;
  function render() {
    const I = items(), top = I.slice(0, 3), rest = I.slice(3);
    const greet = (() => { const h = nyHour(); return h < 12 ? L("Good morning", "Buenos días") : h < 18 ? L("Good afternoon", "Buenas tardes") : L("Good evening", "Buenas noches"); })();
    const dt = new Date().toLocaleDateString(LOC, { ...tz, weekday: "long", month: "long", day: "numeric" });
    el.innerHTML = `<div class="ph"><h2>${greet}</h2><span class="upd">${esc(dt)}</span></div>
      ${top.length ? `<ol class="td-list">${top.map((x) => `<li class="p${Math.min(9, Math.round(x.pri))}"><span class="ic" aria-hidden="true">${x.icon}</span><a href="${esc(x.href)}">${x.html}</a></li>`).join("")}</ol>` : `<p class="muted">${L("Checking the corridor…", "Revisando el corredor…")}</p>`}
      ${rest.length ? `<details class="td-more"${open ? " open" : ""}><summary>${L(rest.length + " more", rest.length + " más")}</summary><ol class="td-list sm">${rest.map((x) => `<li><span class="ic" aria-hidden="true">${x.icon}</span><a href="${esc(x.href)}">${x.html}</a></li>`).join("")}</ol></details>` : ""}
      ${depHTML()}${trustHTML()}`;
    const d = el.querySelector(".td-more"); if (d) d.addEventListener("toggle", () => { open = d.open; });
    const th = document.getElementById("thesis"); if (th && top.length) th.hidden = true;
  }
  let rt = null; const soon = () => { clearTimeout(rt); rt = setTimeout(render, 150); };
  async function load() {
    const get = (u) => fetch(u, { signal: AbortSignal.timeout(12000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const P = prefs();
    const [c, w, m, st] = await Promise.all([get("/api/civic"), get("/api/world"), P.words.length ? get("/api/civicsearch?q=" + encodeURIComponent(P.words.join(","))) : null, get("/api/status")]);
    D.civic = c && c.civic; D.world = w && w.world; D.mine = m && m.hits; D.status = st; await loadDepartures(); soon();
  }
  for (const ev of ["pulse:stat", "home:data", "watch:change", "prefs:change"]) document.addEventListener(ev, soon);
  render(); load(); setInterval(load, 120000); setInterval(async () => { await loadDepartures(); soon(); }, 60000);
})();
