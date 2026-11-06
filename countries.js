/* Countries: every country ranked by live warning signs and World Bank figures, with a profile for each.
   Data: /api/countries (World Bank, weekly), /api/world (live risk), /api/country (headlines). */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const ago = (t) => { const m = Math.round((Date.now() - Date.parse(t)) / 6e4); return m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };
  const big = (v) => { const a = Math.abs(v); return a >= 1e12 ? (v / 1e12).toFixed(1) + " T" : a >= 1e9 ? (v / 1e9).toFixed(1) + " B" : a >= 1e6 ? (v / 1e6).toFixed(1) + " M" : a >= 1e4 ? Math.round(v / 1e3) + " k" : Math.round(v).toLocaleString("en-US"); };
  const fmt = (ind, v) => { if (v == null) return "—"; if (ind.unit === "$") return "$" + big(v); if (/%/.test(ind.unit)) return (Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v)) + "%"; if (ind.unit === "years") return v.toFixed(1); if (ind.unit === "per 100,000") return v.toFixed(1); return big(v); };
  const flag = (iso2) => (/^[A-Z]{2}$/.test(iso2 || "") ? `<img class="flag" src="https://flagcdn.com/w40/${iso2.toLowerCase()}.png" alt="" loading="lazy" width="20" height="15" onerror="this.style.visibility='hidden'">` : "");
  const ADV = ["", "Normal precautions", "Increased caution", "Reconsider travel", "Do not travel"];

  let C = [], IND = [], RISK = new Map(), WORLD = null, sortKey = "risk", region = "", q = "";
  const byK = (k) => IND.find((i) => i.k === k);
  const riskOf = (c) => RISK.get(c.risk) || null;

  /* ---------- boards: top five on what matters most ---------- */
  function boards() {
    // one row per live score (Israel and the Palestinian territories share one)
    const once = (list) => { const seen = new Set(); return list.filter((c) => !seen.has(c.risk) && seen.add(c.risk)); };
    const live = once(C.filter(riskOf).sort((a, b) => riskOf(b).score - riskOf(a).score || (a.name === a.risk ? -1 : 1)));
    const rising = once(C.filter((c) => riskOf(c) && riskOf(c).d24 > 0).sort((a, b) => riskOf(b).d24 - riskOf(a).d24));
    const top = (k, n = 5, asc = false) => C.filter((c) => c.v[k]).sort((a, b) => (asc ? 1 : -1) * (a.v[k][0] - b.v[k][0])).slice(0, n);
    const card = (title, list, val, sub) => `<div class="board"><h3>${title}</h3><ol>${list.slice(0, 5).map((c) => `<li><button data-iso="${c.iso3}">${flag(c.iso2)}<span>${esc(c.name)}</span><b>${val(c)}</b></button></li>`).join("") || '<li class="muted">No data yet</li>'}</ol>${sub ? `<p>${sub}</p>` : ""}</div>`;
    $("#boards").innerHTML = [
      card("Highest risk now", live, (c) => riskOf(c).score, "Live, from Global Watch"),
      card("Rising fastest", rising, (c) => "+" + riskOf(c).d24, "Risk score change in 24 hours"),
      card("Battle deaths", top("battle"), (c) => big(c.v.battle[0]), "Latest year, UCDP"),
      card("Newly displaced by conflict", top("idp"), (c) => big(c.v.idp[0]), "Latest year, IDMC"),
      card("Refugees from", top("refugees"), (c) => big(c.v.refugees[0]), "UNHCR via World Bank"),
      card("Highest inflation", top("infl"), (c) => fmt(byK("infl"), c.v.infl[0])),
      card("Biggest militaries by spending", top("mil"), (c) => fmt(byK("mil"), c.v.mil[0]), "Share of the economy"),
      card("Largest economies", top("gdp"), (c) => fmt(byK("gdp"), c.v.gdp[0]))
    ].join("");
  }

  /* ---------- the table ---------- */
  const COLS = [["pop"], ["gdppc"], ["infl"], ["life"]];
  function table() {
    const ind = sortKey === "risk" ? null : byK(sortKey);
    let rows = C.filter((c) => (!region || c.region === region) && (!q || (c.name + " " + c.capital + " " + c.wb).toLowerCase().includes(q)));
    const val = (c) => (sortKey === "risk" ? (riskOf(c) ? riskOf(c).score : -1) : c.v[sortKey] ? c.v[sortKey][0] : null);
    rows = rows.sort((a, b) => { const x = val(a), y = val(b); if (x == null && y == null) return a.name.localeCompare(b.name); if (x == null) return 1; if (y == null) return -1; return y - x || a.name.localeCompare(b.name); });
    const extra = COLS.map(([k]) => byK(k)).filter((i) => i && i.k !== sortKey);
    $("#ct thead").innerHTML = `<tr><th class="n">#</th><th>Country</th><th class="hide-s">Region</th><th class="num">Risk</th><th class="num hide-s">24 h</th>${ind ? `<th class="num sorted">${esc(ind.label)}</th>` : ""}${extra.map((i) => `<th class="num hide-m">${esc(i.label)}</th>`).join("")}<th class="hide-m">Advisory</th></tr>`;
    let n = 0;
    $("#ct tbody").innerHTML = rows.map((c) => { const r = riskOf(c), v = val(c); if (v != null) n++;
      return `<tr data-iso="${c.iso3}" tabindex="0"><td class="n">${v != null ? n : ""}</td><td class="cn">${flag(c.iso2)}<b>${esc(c.name)}</b><span>${esc(c.capital)}</span></td><td class="hide-s rg">${esc(c.region)}</td>
        <td class="num">${r ? `<span class="rpill" style="--v:${r.score}">${r.score}</span>` : '<span class="muted">—</span>'}</td><td class="num hide-s ${r && r.d24 > 0 ? "up" : r && r.d24 < 0 ? "dn" : ""}">${r && r.d24 ? (r.d24 > 0 ? "+" : "−") + Math.abs(r.d24) : ""}</td>
        ${ind ? `<td class="num sorted">${c.v[ind.k] ? fmt(ind, c.v[ind.k][0]) + `<small>${c.v[ind.k][1]}</small>` : "—"}</td>` : ""}${extra.map((i) => `<td class="num hide-m">${c.v[i.k] ? fmt(i, c.v[i.k][0]) : "—"}</td>`).join("")}
        <td class="hide-m">${r && r.level ? `<span class="adv l${r.level}">${r.level}</span> ${esc(ADV[r.level])}` : ""}</td></tr>`; }).join("") || '<tr><td colspan="9" class="muted">No countries match.</td></tr>';
  }

  /* ---------- a country's profile ---------- */
  function spark(series, unit) {
    if (!series || series.length < 2) return "";
    const W = 220, H = 46, xs = series.map((p) => p[0]), ys = series.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), lo = Math.min(...ys), hi = Math.max(...ys);
    const X = (x) => ((x - x0) / Math.max(1, x1 - x0)) * W, Y = (y) => H - 6 - ((y - lo) / ((hi - lo) || 1)) * (H - 12);
    return `<svg class="csp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${series.map((p, i) => (i ? "L" : "M") + X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("")}"/></svg><div class="csy"><span>${x0}</span><span>${x1}</span></div>`;
  }
  async function profile(iso) {
    const base = C.find((c) => c.iso3 === iso); if (!base) return;
    try { history.replaceState(null, "", "#c=" + iso); } catch (e) {}
    $("#cprof").hidden = false; document.body.classList.add("noscroll");
    render(base, null, null);
    const [full, news] = await Promise.all([get("/api/countries?iso=" + iso), get("/api/country?name=" + encodeURIComponent(base.risk === "Israel and Palestine" ? base.name : base.risk))]);
    if ($("#cprof").hidden || !location.hash.includes(iso)) return;
    render(full && full.country ? full.country : base, news, true);
  }
  function render(c, news, loaded) {
    const r = riskOf(c), W = WORLD || {}, inC = (t) => String(t || "").toLowerCase().includes((c.risk === "Israel and Palestine" ? "israel" : c.risk).toLowerCase());
    const hs = (W.hotspots || []).filter((h) => inC(String(h.name).split(",").pop())).slice(0, 5), dz = (W.disasters || []).filter((d) => inC(d.country));
    const groups = [...new Set(IND.map((i) => i.group))];
    const pct = (rk) => Math.round((1 - (rk[0] - 1) / Math.max(1, rk[1] - 1)) * 100);
    const sig = { conflict: "Conflict reporting", advisory: "Travel advisory", outage: "Internet outage", disaster: "Disaster alert" };
    $("#cp-box").innerHTML = `<div class="cp-head">${flag(c.iso2)}<div><h2>${esc(c.name)}</h2><p>${esc([c.capital && "Capital: " + c.capital, c.region, c.income].filter(Boolean).join(" · "))}</p></div><button class="cp-x" data-close aria-label="Close">✕</button></div>
      <div class="cp-live">
        <div class="cp-score"><b>${r ? r.score : "—"}</b><span>Live risk${r ? ` · #${(W.risk || []).indexOf(r) + 1} of ${(W.risk || []).length} with warning signs` : " · no warning signs right now"}${r && r.d24 ? ` · ${r.d24 > 0 ? "+" : "−"}${Math.abs(r.d24)} in 24 h` : ""}</span></div>
        ${r ? `<div class="cp-sigs">${["conflict", "advisory", "outage", "disaster"].map((k) => `<span class="${r.signals.includes(k) ? "on" : ""}">${sig[k]}</span>`).join("")}</div>
        <ul class="cp-facts"><li>Travel advisory: <b>${r.level ? "Level " + r.level + " · " + ADV[r.level] : "none issued"}</b></li><li>Conflict reporting, 24 h: <b>${(r.articles || 0).toLocaleString()} articles</b></li><li>Internet: <b>${r.outageScore ? "outage score " + Math.round(r.outageScore).toLocaleString() : "no outage flagged"}</b></li><li>Disasters: <b>${dz.length ? dz.map((d) => d.level + " " + d.kind.toLowerCase()).join(", ") : "none"}</b></li></ul>` : ""}
        ${hs.length ? `<p class="cp-places">In the reporting: ${hs.map((h) => esc(String(h.name).split(",")[0])).join(", ")}</p>` : ""}
      </div>
      ${groups.map((g) => `<h3>${esc(g)}</h3><div class="cp-grid">${IND.filter((i) => i.group === g).map((i) => { const v = c.v[i.k], rk = c.rank && c.rank[i.k], h = c.h && c.h[i.k];
        return `<div class="cp-m${v ? "" : " none"}"><span class="l">${esc(i.label)}</span><b>${v ? fmt(i, v[0]) : "—"}${v && !/%|\$/.test(i.unit) && i.unit !== "years" && i.unit !== "people" ? ` <small>${esc(i.unit)}</small>` : ""}</b>${v ? `<span class="y">${v[1]}${rk ? ` · #${rk[0]} of ${rk[1]}` : ""}</span>${rk ? `<i class="pct"><i style="width:${pct(rk)}%"></i></i>` : ""}` : '<span class="y">no recent data</span>'}${h ? spark(h, i.unit) : ""}</div>`; }).join("")}</div>`).join("")}
      <h3>Today’s headlines</h3>
      ${!loaded ? '<p class="muted">Loading…</p>' : news && news.articles && news.articles.length ? `<ul class="cp-news">${news.articles.slice(0, 8).map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a><span>${esc(a.domain)}${a.seen ? " · " + ago(new Date(a.seen).toISOString()) : ""}</span></li>`).join("")}</ul>` : '<p class="muted">No headlines found in the last 24 hours.</p>'}
      <div class="cp-go"><a class="chip act" href="/shipping.html#country=${encodeURIComponent(c.risk)}">Show on the world map</a><a class="chip act" href="/simulator/#shock=warrisk">Play a wider war in the simulator</a></div>
      <p class="note">Rank 1 is the highest value. The bar shows where the country sits among all countries with data. World Bank, latest year for each figure; headlines from GDELT, unverified.</p>`;
  }
  function closeProfile() { $("#cprof").hidden = true; document.body.classList.remove("noscroll"); try { history.replaceState(null, "", location.pathname); } catch (e) {} }

  document.addEventListener("click", (e) => { const b = e.target.closest("[data-iso]"); if (b) { profile(b.dataset.iso); return; } if (e.target.closest("[data-close]") || e.target.id === "cprof") closeProfile(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#cprof").hidden) closeProfile(); if (e.key === "Enter" && e.target.matches && e.target.matches("tr[data-iso]")) profile(e.target.dataset.iso); });
  $("#q").addEventListener("input", (e) => { q = e.target.value.trim().toLowerCase(); table(); });
  $("#region").addEventListener("change", (e) => { region = e.target.value; table(); });
  $("#sort").addEventListener("change", (e) => { sortKey = e.target.value; table(); });

  async function load() {
    const [cs, w] = await Promise.all([get("/api/countries"), get("/api/world")]);
    WORLD = w && w.world; RISK = new Map(((WORLD && WORLD.risk) || []).map((r) => [r.country, r]));
    C = (cs && cs.countries) || []; IND = (cs && cs.indicators) || [];
    if (!C.length) { $("#boards").innerHTML = ""; $("#ct tbody").innerHTML = '<tr><td class="muted">Country figures appear after the first weekly World Bank download (it runs once a day until it succeeds).</td></tr>'; return; }
    $("#region").innerHTML = '<option value="">All regions</option>' + [...new Set(C.map((c) => c.region))].sort().map((r) => `<option>${esc(r)}</option>`).join("");
    $("#sort").innerHTML = '<option value="risk">Live risk score</option>' + IND.map((i) => `<option value="${i.k}">${esc(i.label)}</option>`).join("");
    $("#u-c").textContent = C.length + " countries · World Bank " + ago(cs.t) + (WORLD ? " · risk " + ago(WORLD.t) : "");
    boards(); table();
    const m = /#c=([A-Z]{3})/.exec(location.hash); if (m) profile(m[1]);
    const n = /#name=(.+)$/.exec(location.hash); if (n) { const nm = decodeURIComponent(n[1]); const c = C.find((x) => x.risk === nm || x.name === nm); if (c) profile(c.iso3); }
  }
  load(); setInterval(() => { if ($("#cprof").hidden) load(); }, 15 * 6e4);
  window.__openProfile = (name) => { const c = C.find((x) => x.risk === name || x.name === name); if (c) profile(c.iso3); };
})();
