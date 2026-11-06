/* Chelsea Civic, live from City Hall: meetings, agendas in plain language, who represents you, legislators,
   zoning, city-page mentions (with a link to try the policy in the simulator), your own words, and where to
   report a problem. English or Spanish (cp-lang). */
(() => {
  "use strict";
  const $ = (q) => document.querySelector(q);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en), LOC = ES ? "es-US" : "en-US";
  const tz = { timeZone: "America/New_York" };
  const ago = (t) => { const m = Math.round((Date.now() - Date.parse(t)) / 6e4); return ES ? (m < 60 ? "hace " + m + " min" : m < 2880 ? "hace " + Math.round(m / 60) + " h" : "hace " + Math.round(m / 1440) + " días") : (m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"); };
  const T = { brand: "Chelsea Cívico", comingUp: "Próximamente", agendas: "Agendas en palabras sencillas", district: "Quién te representa", setDistrict: "elige tu distrito", legis: "Tus legisladores estatales", zoning: "Zonificación y planificación en Chelsea", report: "Reporta un problema", mine: "Tus palabras en las páginas de la ciudad", editWords: "edita tus palabras", mentions: "Menciones en las páginas de la ciudad", permits: "Permisos de construcción cerca de Brigham Circle", loading: "Cargando…" };
  if (ES) document.querySelectorAll("[data-t]").forEach((e) => { const v = T[e.dataset.t]; if (v) e.textContent = v; });
  const P = window.cpPrefs ? window.cpPrefs.get() : { streets: [], words: [], district: "" };
  const myStreets = P.streets.map((s) => s.toLowerCase().replace(/\s+(street|st|avenue|ave|road|rd)\.?$/, "")).filter(Boolean);
  const nearMe = (addr) => myStreets.some((s) => String(addr || "").toLowerCase().includes(s));

  // a city-page topic and the simulator comparison that shows what such a policy would do
  const TRY = [[/\brent\b|rent stabili[sz]ation|rent control|alquiler/i, "rentcap", "Cap rent increases", "Limitar alzas de alquiler"], [/evict|desalojo/i, "counsel", "Eviction protections", "Protección contra desalojos"], [/voucher|affordable housing|vales? de alquiler|vivienda asequible/i, "vouchers", "More rental vouchers", "Más vales de alquiler"], [/minimum wage|salario mínimo/i, "minWage", "A higher minimum wage", "Un salario mínimo más alto"], [/child ?care|cuidado infantil/i, "childcare", "Affordable childcare", "Cuidado infantil asequible"], [/\bfares?\b|fare-free|free bus|tarifa|pasaje/i, "freeFares", "Fare-free transit", "Transporte gratis"], [/job training|workforce|capacitación laboral/i, "training", "Job training", "Capacitación laboral"], [/tax rate|property tax|impuesto/i, "tax", "Higher taxes", "Impuestos más altos"]];
  const tryFor = (txt) => { const t = TRY.find(([re]) => re.test(txt)); return t ? `<a class="try" href="/simulator/#try=${t[1]}" title="${esc(L("What would “" + t[2].toLowerCase() + "” do to Chelsea? Run it in A Thousand Households", "¿Qué haría “" + t[3].toLowerCase() + "” en Chelsea? Pruébalo en Mil Hogares"))}">${L("What would it do?", "¿Qué haría?")} →</a>` : ""; };
  const mark = (t, ks) => ks.reduce((h, k) => h.replace(new RegExp("\\b(" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "s?)\\b", "gi"), "<mark>$1</mark>"), esc(t));

  // report a problem: the city's own channels
  $("#report-body").innerHTML = `<div class="rp"><a class="big" href="tel:+16174664209">617-466-4209</a><span class="muted">${L("Chelsea 311, during City Hall hours: potholes, trash, streetlights, snow, rodents, parking.", "Chelsea 311, en horario de la Alcaldía: baches, basura, alumbrado, nieve, roedores, estacionamiento.")}</span>
    <div class="acts2"><a href="https://chelseama.gov/departments/public_works/report_a_problem.php" target="_blank" rel="noopener">${L("Report online", "Reportar en línea")}</a><a href="https://www.chelseama.gov/city-council" target="_blank" rel="noopener">${L("Contact the council", "Contactar al concejo")}</a></div>
    <span class="muted" style="font-size:12.5px">${L("Emergencies: call 911.", "Emergencias: llama al 911.")}</span></div>`;

  // your own words, searched across the stored city page text
  const mineCard = $("#mine-card");
  if (!P.words.length) $("#mine").innerHTML = `<li class="muted">${L("Add words to watch (a street, a business, a project) in", "Añade palabras para vigilar (una calle, un negocio, un proyecto) en")} <a href="/settings.html#s-words">${L("Settings", "Ajustes")}</a>.</li>`;
  else fetch("/api/civicsearch?q=" + encodeURIComponent(P.words.join(","))).then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => {
    const H = (j && j.hits) || [];
    $("#mine").innerHTML = H.length ? H.slice(0, 10).map((m) => `<li><span class="kw">${esc(m.kw.join(" · "))}</span> <span class="meta" style="display:inline">${esc(m.page)}</span><br>${mark(m.text, m.kw)} ${tryFor(m.text)} <a href="${esc(safe(m.source))}">${L("page", "página")}</a></li>`).join("")
      : `<li class="muted">${L("None of your words are on the watched city pages right now:", "Ninguna de tus palabras aparece ahora en las páginas vigiladas:")} ${esc(P.words.join(", "))}.</li>`;
  });
  if (mineCard) mineCard.id = "mine-card";

  fetch("/api/civic").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => {
    const C = j && j.civic;
    if (!C) { for (const id of ["meetings", "zoning", "mentions", "agendas", "permits"]) $("#" + id).innerHTML = `<li class="muted">${L("Not available yet.", "Todavía no está disponible.")}</li>`; $("#legis").innerHTML = $("#district").innerHTML = `<p class="muted">${L("Not available yet.", "Todavía no está disponible.")}</p>`; return; }
    // meetings
    const M = (C.meetings || []).filter((m) => m.t > Date.now() - 6 * 36e5).slice(0, 6);
    $("#meetings").innerHTML = M.length ? M.map((m) => { const d = new Date(m.t);
      return `<li><span class="dt">${d.toLocaleDateString(LOC, { ...tz, month: "short" })}<b>${d.toLocaleDateString(LOC, { ...tz, day: "numeric" })}</b></span><span class="ti">${esc(m.title)}<span>${d.toLocaleDateString(LOC, { ...tz, weekday: "long" })}${m.timed ? " · " + d.toLocaleTimeString(LOC, { ...tz, hour: "numeric", minute: "2-digit" }) : ""} · <a href="${esc(safe(m.source))}">${L("city page", "página de la ciudad")}</a></span></span></li>`; }).join("")
      : `<li class="muted">${L("No upcoming dates found on the city’s pages. The council usually meets two Mondays a month, except in July and August.", "No hay fechas próximas en las páginas de la ciudad. El concejo suele reunirse dos lunes al mes, excepto en julio y agosto.")}</li>`;
    $("#mt-src").textContent = "chelseama.gov · " + ago(C.t);
    // agendas, summarized by Claude in both languages
    const AG = (C.agendas || []).slice(0, 5);
    $("#agendas").innerHTML = AG.length ? AG.map((a, i) => { const S = a.sum && (ES ? a.sum.es && a.sum.es.length ? a.sum.es : a.sum.en : a.sum.en);
      return `<li><a class="ad" href="${esc(safe(a.url))}" target="_blank" rel="noopener">${esc(a.title)}</a>${a.d ? ` <span class="meta" style="display:inline">${esc(new Date(a.d + "T12:00:00").toLocaleDateString(LOC, { month: "short", day: "numeric" }))}</span>` : ""}
        ${S && S.length ? `<ul class="ag-sum">${S.slice(0, i ? 3 : 6).map((x) => `<li>${esc(x)} ${tryFor(x)}</li>`).join("")}</ul>` : `<span class="meta">${L("PDF · summary coming", "PDF · resumen en camino")}</span>`}</li>`; }).join("")
      : `<li class="muted">${L("No agendas found on the watched pages yet. Agendas are posted on the", "Aún no hay agendas en las páginas vigiladas. Se publican en el")} <a href="https://www.chelseama.gov/calendar.php">${L("city calendar", "calendario de la ciudad")}</a>.</li>`;
    $("#ag-src").textContent = AG.some((a) => a.sum) ? L("summaries by Claude · check the PDF", "resúmenes de Claude · revisa el PDF") : "";
    // who represents you
    const CO = C.council || [], dist = P.district, mine = CO.find((c) => c.seat === dist), AL = CO.filter((c) => c.seat === "at-large");
    $("#district").innerHTML = CO.length ? `<div class="dist">${mine ? `<div class="me"><span class="muted">${L("Your district councillor", "Tu concejal de distrito")} · ${L("District", "Distrito")} ${esc(dist)}</span><br><b>${esc(mine.name)}</b></div>` : `<p class="muted">${L("Pick your district in", "Elige tu distrito en")} <a href="/settings.html#s-place">${L("Settings", "Ajustes")}</a> ${L("to see your councillor here.", "para ver aquí a tu concejal.")}</p>`}
        ${AL.length ? `<div><span class="muted">${L("Citywide (at-large)", "Por toda la ciudad")}</span>: ${AL.map((c) => esc(c.name)).join(", ")}</div>` : ""}
        <div class="al">${CO.filter((c) => c.seat !== "at-large" && c.seat !== dist).map((c) => `${L("D", "D")}${esc(c.seat)} ${esc(c.name)}`).join(" · ")}</div>
        <a href="https://www.chelseama.gov/city-council" target="_blank" rel="noopener" style="font-size:13px">${L("Emails, phone numbers and district maps", "Correos, teléfonos y mapas de distritos")}</a></div>`
      : `<p class="muted">${L("The council roster appears after the next city check.", "La lista del concejo aparecerá tras la próxima revisión.")} <a href="https://www.chelseama.gov/city-council">${L("City Council page", "Página del Concejo")}</a></p>`;
    // state legislators
    const LG = C.legislators || [];
    if (!C.openStates && !LG.length) $("#legis").innerHTML = `<p class="muted">${L("Add a free Open States API key to Netlify as <code>OPENSTATES_API_KEY</code> to see Chelsea’s state representative and senator.", "Hace falta una clave de Open States para mostrar a los legisladores.")}</p>`;
    else if (!LG.length) $("#legis").innerHTML = `<p class="muted">${L("Not available right now.", "No disponible ahora.")}</p>`;
    else $("#legis").innerHTML = '<div class="lgs">' + LG.map((l) => { const B = (C.bills || {})[l.id] || [];
      return `<div><div class="lwho">${l.image ? `<img src="${esc(safe(l.image))}" alt="" loading="lazy">` : ""}<div><b>${esc(l.name)}</b><span>${esc(l.chamber === "Senate" ? L("State senator", "Senador(a) estatal") : L("State representative", "Representante estatal"))} · ${esc(l.district)}${l.party ? " · " + esc(l.party) : ""}</span></div></div>`
        + (B.length ? `<ul>${B.slice(0, 3).map((b) => `<li><a class="bid" href="${esc(safe(b.url))}">${esc(b.id)}</a>${esc(b.title)}<span class="act">${esc(b.action)}${b.date ? " · " + esc(String(b.date).slice(0, 10)) : ""}</span></li>`).join("")}</ul>` : "") + "</div>"; }).join("") + "</div>";
    // zoning, flagged near your streets
    const Z = (C.zoning || []).map((z) => ({ ...z, near: z.near || nearMe(z.addr) })).sort((a, b) => b.near - a.near);
    $("#zoning").innerHTML = Z.length ? Z.slice(0, 8).map((z) => `<li><span class="ad${z.near ? " near" : ""}">${esc(z.addr)}</span>${z.near ? ` <span class="pill warn">${L("near you", "cerca de ti")}</span>` : ""}<span class="meta">${esc(z.text)} · <a href="${esc(safe(z.source))}">${L("city page", "página de la ciudad")}</a></span></li>`).join("")
      : `<li class="muted">${L("No addressed zoning or planning items on the city pages we watch right now.", "No hay asuntos de zonificación con dirección en las páginas vigiladas ahora.")}</li>`;
    // permits near Brigham Circle
    const PM = C.permits;
    $("#permits").innerHTML = PM && PM.list && PM.list.length ? (PM.big && PM.big.length ? PM.big : PM.list).slice(0, 8).map((p) => `<li><span class="ad">${esc(p.addr)}</span><span class="val">${p.value ? "$" + (p.value >= 1e6 ? (p.value / 1e6).toFixed(1) + "M" : Math.round(p.value / 1e3) + "k") : ""}</span><span class="meta">${esc(p.what)}${p.note ? ": " + esc(p.note) : ""} · ${L("issued", "emitido")} ${esc(p.issued)}</span></li>`).join("") : `<li class="muted">${L("Not available yet.", "Todavía no está disponible.")}</li>`;
    if (PM && PM.big && PM.big.length) $("#pm-src").textContent = L("$250k and up", "$250k o más") + " · data.boston.gov";
    // mentions, filterable, with a link to the simulator where a policy fits
    const MN = (C.mentions || []).map((m) => ({ ...m, near: nearMe(m.text) })), KW = (C.keywords || []).filter((k) => MN.some((m) => m.kw.includes(k)));
    let kwSel = "";
    const draw = () => {
      const LS = MN.filter((m) => !kwSel || m.kw.includes(kwSel)).sort((a, b) => b.near - a.near);
      $("#mentions").innerHTML = LS.length ? LS.slice(0, 12).map((m) => `<li><span class="kw">${esc(m.kw.join(" · "))}</span>${m.near ? ` <span class="pill warn">${L("near you", "cerca de ti")}</span>` : ""} <span class="meta" style="display:inline">${esc(m.page)} · ${L("first seen", "visto")} ${esc(ago(m.first))}</span><br>${mark(m.text, m.kw)} ${tryFor(m.text)} <a href="${esc(safe(m.source))}">${L("page", "página")}</a></li>`).join("")
        : `<li class="muted">${MN.length ? L("No mentions of that one right now.", "Ninguna mención de esa ahora.") : L("None of the watched words are on the city pages right now.", "Ninguna de las palabras vigiladas aparece ahora.")}</li>`;
      $("#kwchips").innerHTML = KW.map((k) => `<button type="button" data-kw="${esc(k)}" aria-pressed="${kwSel === k}">${esc(k)}<b>${MN.filter((m) => m.kw.includes(k)).length}</b></button>`).join("");
    };
    $("#kwchips").addEventListener("click", (e) => { const b = e.target.closest("[data-kw]"); if (!b) return; kwSel = kwSel === b.dataset.kw ? "" : b.dataset.kw; draw(); });
    draw();
    $("#mn-src").textContent = (C.keywords || []).length ? C.keywords.length + L(" words watched", " palabras vigiladas") : "";
    const PG = Object.values(C.pages || {}).filter((p) => p.changed);
    $("#pages-watch").innerHTML = L("Watching ", "Vigilando ") + Object.keys(C.pages || {}).length + L(" city pages for edits. ", " páginas de la ciudad. ") + (PG.length ? L("Recently changed: ", "Cambios recientes: ") + PG.map((p) => `<a href="${esc(safe(p.url))}">${esc(p.name)}</a> (${esc(ago(p.changed))})`).join(", ") + "." : L("No changes spotted yet.", "Sin cambios todavía.")) + " " + L("Last checked", "Última revisión") + " " + ago(C.t) + ".";
  });
})();
