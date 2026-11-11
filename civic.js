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
  const T = { brand: "Chelsea Cívico", comingUp: "Próximamente", agendas: "Agendas en palabras sencillas", minutes: "Qué pasó", votes: "Cómo votó el concejo", align: "Quién vota con quién", follow: "Asuntos que sigues", followAlerts: "alertas", budgetx: "El presupuesto de Chelsea", housing: "Vivienda", env: "Vigilancia ambiental", myStreet: "Qué pasa en mi calle", weekly: "Esta semana, en una página", councilVotes: "Votos del concejo", prep: "La próxima reunión, asunto por asunto", gloss: "Qué significan las palabras", howBudget: "cómo funciona", district: "Quién te representa", setDistrict: "elige tu distrito", legis: "Tus legisladores estatales", zoning: "Zonificación y planificación en Chelsea", report: "Reporta un problema", mine: "Tus palabras en las páginas de la ciudad", editWords: "edita tus palabras", mentions: "Menciones en las páginas de la ciudad", permits: "Permisos de construcción cerca de Brigham Circle", loading: "Cargando…" };
  if (ES) document.querySelectorAll("[data-t]").forEach((e) => { const v = T[e.dataset.t]; if (v) e.textContent = v; });
  const P = window.cpPrefs ? window.cpPrefs.get() : { streets: [], words: [], district: "" };
  const myStreets = P.streets.map((s) => s.toLowerCase().replace(/\s+(street|st|avenue|ave|road|rd)\.?$/, "")).filter(Boolean);
  const nearMe = (addr) => myStreets.some((s) => String(addr || "").toLowerCase().includes(s));

  // a city-page topic and the simulator comparison that shows what such a policy would do
  const TRY = [[/\brent\b|rent stabili[sz]ation|rent control|alquiler/i, "rentcap", "Cap rent increases", "Limitar alzas de alquiler"], [/evict|desalojo/i, "counsel", "Eviction protections", "Protección contra desalojos"], [/voucher|affordable housing|vales? de alquiler|vivienda asequible/i, "vouchers", "More rental vouchers", "Más vales de alquiler"], [/minimum wage|salario mínimo/i, "minWage", "A higher minimum wage", "Un salario mínimo más alto"], [/child ?care|cuidado infantil/i, "childcare", "Affordable childcare", "Cuidado infantil asequible"], [/\bfares?\b|fare-free|free bus|tarifa|pasaje/i, "freeFares", "Fare-free transit", "Transporte gratis"], [/job training|workforce|capacitación laboral/i, "training", "Job training", "Capacitación laboral"], [/tax rate|property tax|impuesto/i, "tax", "Higher taxes", "Impuestos más altos"]];
  const tryFor = (txt) => { const t = TRY.find(([re]) => re.test(txt)); return t ? `<a class="try" href="/simulator/#try=${t[1]}" title="${esc(L("What would “" + t[2].toLowerCase() + "” do to Chelsea? Run it in A Thousand Households", "¿Qué haría “" + t[3].toLowerCase() + "” en Chelsea? Pruébalo en Mil Hogares"))}">${L("What would it do?", "¿Qué haría?")} →</a>` : ""; };
  const fkey = (t) => (window.cpFollowKey ? window.cpFollowKey(t) : String(t).slice(0, 60));
  const fol = (t) => `<button type="button" data-follow="${esc(fkey(t))}"></button>`;
  const wr = (t, d) => `<button type="button" class="write-btn" data-write="${esc(String(t).slice(0, 300))}" data-when="${esc(d || "")}">✉ ${L("Write", "Escribir")}</button>`;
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

  /* ---------- items you follow: each one's story across agendas, minutes and city pages ---------- */
  function drawFollows() {
    const el = $("#follow"); if (!el) return; const C = window.__civic || {}, F = window.cpFollow ? window.cpFollow.get() : [];
    if (!F.length) { el.innerHTML = `<p class="muted">${L("Tap ☆ Follow next to any agenda item, vote or city-page mention to track it here: when it comes up again, is voted on, or changes. Turn on “Items you follow” in", "Toca ☆ Seguir junto a cualquier asunto, votación o mención para seguirlo aquí: cuándo vuelve a salir, se vota o cambia. Activa “Asuntos que sigues” en")} <a href="/settings.html#s-alerts">${L("phone alerts", "alertas al teléfono")}</a> ${L("to hear about it.", "para enterarte.")}</p>`; return; }
    const M = window.cpFollowMatch, ev = [];
    for (const a of C.agendas || []) for (const x of (a.sum && a.sum.en) || []) ev.push({ d: a.d, k: L("On the agenda", "En la agenda"), t: x, u: a.url });
    for (const m of C.minutes || []) { for (const x of (m.sum && m.sum.en) || []) ev.push({ d: m.d, k: L("Minutes", "Acta"), t: x, u: m.url }); for (const v of (m.sum && m.sum.votes) || []) ev.push({ d: m.d, k: L("Vote", "Votación") + ": " + v.result, t: v.item + (v.yes.length || v.no.length ? ` (${v.yes.length}–${v.no.length})` : ""), u: m.url }); }
    for (const m of C.mentions || []) ev.push({ d: String(m.first).slice(0, 10), k: m.page, t: m.text, u: m.source });
    for (const m of C.meetings || []) ev.push({ d: new Date(m.t).toISOString().slice(0, 10), k: L("Meeting", "Reunión"), t: m.title, u: m.source });
    el.innerHTML = F.map((f) => { const hits = ev.filter((e) => M(f, e.t)).sort((a, b) => String(b.d || "").localeCompare(String(a.d || ""))).slice(0, 6);
      return `<div class="fl"><div class="fl-h"><b>${esc(f)}</b><button type="button" data-follow="${esc(f)}"></button></div>${hits.length ? `<ol class="fl-t">${hits.map((h) => `<li><span class="d">${esc(h.d ? new Date(h.d + "T12:00:00").toLocaleDateString(LOC, { month: "short", day: "numeric" }) : "")}</span><span><span class="k">${esc(h.k)}</span> ${esc(h.t.slice(0, 220))} <a href="${esc(safe(h.u))}" target="_blank" rel="noopener">↗</a></span></li>`).join("")}</ol>` : `<p class="muted">${L("Nothing on the watched pages yet. You'll see it here when it comes up.", "Nada todavía en las páginas vigiladas. Aparecerá aquí cuando salga.")}</p>`}</div>`; }).join("");
  }
  document.addEventListener("follow:change", drawFollows);

  /* ---------- the city budget: what the budget book says, and the state's figures for Chelsea ---------- */
  const $M = (v) => (v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + "M" : "$" + Math.round(v / 1e3) + "k");
  function drawBudget(C) {
    const el = $("#budget-x"); if (!el) return;
    const HH = 13353, B = (C.budgets || []).find((b) => b.sum && b.sum.total);
    const state = `<div class="bx-facts">
      <div><span class="k">${L("Property tax levy, FY2026", "Impuesto predial, AF2026")}</span><span class="v">$87.7M</span><span class="s">${L("up 82% from $48.3M ten years earlier; about", "82% más que $48.3M diez años antes; unos")} $${Math.round(87.717e6 / HH).toLocaleString()} ${L("per household", "por hogar")}</span></div>
      <div><span class="k">${L("Room under Proposition 2½", "Margen bajo la Proposición 2½")}</span><span class="v">$0.03M</span><span class="s">${L("Chelsea taxes almost to its legal limit (levy limit $87.75M)", "Chelsea cobra casi hasta su límite legal ($87.75M)")}</span></div>
      <div><span class="k">${L("State school aid (Chapter 70)", "Ayuda escolar estatal (Capítulo 70)")}</span><span class="v">$130.8M</span><span class="s">${L("of a $155.8M foundation budget for 7,029 students; the city's required share is $25.1M", "de un presupuesto base de $155.8M para 7,029 estudiantes; la parte requerida de la ciudad es $25.1M")}</span></div></div>
      <p class="muted" style="font-size:12px;margin:4px 0 0">${L("State figures: Massachusetts Division of Local Services (levy, FY2026) and DESE (Chapter 70, FY2026).", "Cifras estatales: División de Servicios Locales (FY2026) y DESE (Capítulo 70, FY2026).")}</p>`;
    if (!B) { el.innerHTML = state + `<p class="muted">${(C.budgets || []).length ? L("The budget book was found; its numbers are being read.", "Se encontró el presupuesto; se están leyendo sus cifras.") : L("When the city posts its budget book on the watched pages, its departments and changes appear here.", "Cuando la ciudad publique su presupuesto en las páginas vigiladas, sus departamentos y cambios aparecerán aquí.")}</p>`; return; }
    const S = B.sum, mx = Math.max(...S.lines.map((l) => l.amount));
    el.innerHTML = `<div class="bx-top"><div><span class="k">FY${S.fy || B.fy} ${esc(S.stage || "")}</span><span class="v">${$M(S.total)}</span><span class="s">${S.prior_total ? (S.total >= S.prior_total ? "+" : "−") + Math.abs(Math.round((100 * (S.total - S.prior_total)) / S.prior_total)) + "% " + L("from last year", "respecto al año pasado") + " · " : ""}$${Math.round(S.total / HH).toLocaleString()} ${L("per household", "por hogar")}</span></div><a href="${esc(safe(B.url))}" target="_blank" rel="noopener">${L("Budget book (PDF)", "Presupuesto (PDF)")}</a></div>
      <ul class="bx-lines">${S.lines.map((l) => { const ch = l.prior ? Math.round((100 * (l.amount - l.prior)) / l.prior) : null; return `<li><span class="n">${esc(l.name)}</span><span class="bxbar"><i style="width:${Math.round((100 * l.amount) / mx)}%"></i></span><span class="a">${$M(l.amount)}</span><span class="c ${ch > 0 ? "up" : ch < 0 ? "dn" : ""}">${ch == null ? "" : (ch > 0 ? "+" : "") + ch + "%"}</span></li>`; }).join("")}</ul>
      ${(ES ? S.es : S.en) && (ES ? S.es : S.en).length ? `<ul class="ag-sum">${(ES ? S.es : S.en).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      <p class="muted" style="font-size:12px">${L("Read from the city's budget book by Claude; check the PDF before quoting a figure.", "Leído del presupuesto de la ciudad por Claude; revisa el PDF antes de citar una cifra.")}</p>` + state;
  }

  /* ---------- write to the council about an item ---------- */
  function writeDialog(item, when) {
    let d = $("#write-dlg"); if (!d) { d = document.createElement("dialog"); d.id = "write-dlg"; d.className = "wdlg"; document.body.appendChild(d); }
    const dist = P.district, meet = when ? new Date(when + "T12:00:00") : null, by = meet ? new Date(meet.getTime() - 864e5) : null;
    d.innerHTML = `<form method="dialog" class="wf"><h2>${L("Write to the City Council", "Escribe al Concejo Municipal")}</h2><p class="muted">${L("About", "Sobre")}: <b>${esc(item)}</b></p>
      <div class="seg3" role="radiogroup" aria-label="${L("Your position", "Tu postura")}">${[["support", L("I support it", "Lo apoyo")], ["oppose", L("I oppose it", "Me opongo")], ["question", L("I have questions", "Tengo preguntas")]].map(([k, t], i) => `<label><input type="radio" name="st" value="${k}"${i ? "" : " checked"}> ${t}</label>`).join("")}</div>
      <label>${L("Why it matters to you (a sentence or two)", "Por qué te importa (una o dos frases)")}<textarea id="w-why" rows="3"></textarea></label>
      <div class="wrow"><label>${L("Your name", "Tu nombre")}<input id="w-name" type="text" autocomplete="name"></label><label>${L("Street (optional)", "Calle (opcional)")}<input id="w-st" type="text" value="${esc((P.streets || [])[0] || "")}"></label></div>
      <label>${L("Language of the letter", "Idioma de la carta")} <select id="w-lang"><option value="en"${ES ? "" : " selected"}>English</option><option value="es"${ES ? " selected" : ""}>Español</option></select></label>
      <textarea id="w-out" rows="9" aria-label="${L("Your letter", "Tu carta")}"></textarea>
      <p class="muted" style="font-size:12.5px">${meet ? L(`The meeting is ${meet.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}. Send it by ${by.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} so councillors can read it first; you can also speak during public comment.`, `La reunión es el ${meet.toLocaleDateString("es-US", { weekday: "long", day: "numeric", month: "long" })}. Envíala antes del ${by.toLocaleDateString("es-US", { weekday: "long", day: "numeric", month: "long" })} para que la lean; también puedes hablar en el turno de comentarios.`) : ""} ${L("Councillors' email addresses are on the", "Los correos de los concejales están en la")} <a href="https://www.chelseama.gov/city-council" target="_blank" rel="noopener">${L("City Council page", "página del Concejo")}</a>${dist ? L(`; your district is ${dist}`, `; tu distrito es el ${dist}`) : ""}.</p>
      <div class="wrow"><button type="button" class="btn2" id="w-copy">${L("Copy", "Copiar")}</button><a class="btn2" id="w-mail" href="#">${L("Open in email", "Abrir en el correo")}</a><button class="btn2" value="cancel">${L("Close", "Cerrar")}</button></div></form>`;
    const draft = () => { const lg = $("#w-lang").value, st = (d.querySelector("input[name=st]:checked") || {}).value, why = $("#w-why").value.trim(), nm = $("#w-name").value.trim(), str = $("#w-st").value.trim();
      const E = lg === "es" ? { hi: "Estimados miembros del Concejo Municipal:", support: "Les escribo para apoyar este asunto de su agenda:", oppose: "Les escribo para oponerme a este asunto de su agenda:", question: "Les escribo con preguntas sobre este asunto de su agenda:", re: "", res: "Vivo en Chelsea" + (str ? ", en " + str : "") + (dist ? " (Distrito " + dist + ")" : "") + ".", ask: { support: "Les pido que voten a favor.", oppose: "Les pido que voten en contra.", question: "Les pido que respondan estas preguntas antes de votar." }, bye: "Atentamente," }
        : { hi: "Dear members of the Chelsea City Council,", support: "I am writing in support of this item on your agenda:", oppose: "I am writing to oppose this item on your agenda:", question: "I am writing with questions about this item on your agenda:", res: "I live in Chelsea" + (str ? " on " + str : "") + (dist ? " (District " + dist + ")" : "") + ".", ask: { support: "I ask you to vote yes.", oppose: "I ask you to vote no.", question: "I ask that these questions be answered before a vote." }, bye: "Sincerely," };
      $("#w-out").value = `${E.hi}

${E[st]}\n“${item.replace(/\.$/, "")}”\n\n${E.res}${why ? " " + why : ""}

${E.ask[st]}

${E.bye}
${nm || (lg === "es" ? "[Tu nombre]" : "[Your name]")}`;
      $("#w-mail").href = "mailto:?subject=" + encodeURIComponent((lg === "es" ? "Comentario público: " : "Public comment: ") + item.slice(0, 80)) + "&body=" + encodeURIComponent($("#w-out").value); };
    d.addEventListener("input", draft); d.addEventListener("change", draft); draft();
    $("#w-copy").onclick = async () => { try { await navigator.clipboard.writeText($("#w-out").value); $("#w-copy").textContent = L("Copied", "Copiado"); } catch (e) { $("#w-out").select(); } };
    d.showModal ? d.showModal() : d.setAttribute("open", "");
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-write]"); if (b) { e.preventDefault(); writeDialog(b.dataset.write, b.dataset.when); } });

  /* ---------- housing: rents, lotteries mentioned on city pages, and tenants' rights ---------- */
  const RIGHTS = [
    [L("Only a court can evict you", "Solo un tribunal puede desalojarte"), L("A landlord can't change the locks, remove your things or shut off utilities to make you leave. Eviction needs a court case and a judge's order.", "El dueño no puede cambiar la cerradura, sacar tus cosas ni cortar servicios para que te vayas. El desalojo requiere un caso en la corte y una orden del juez."), "https://www.masslegalhelp.org/housing"],
    [L("Written notice comes first", "Primero, un aviso por escrito"), L("Before going to court, a landlord must give a written notice to quit: 14 days for unpaid rent, usually 30 days (or one rental period) otherwise.", "Antes de ir a la corte, el dueño debe darte un aviso por escrito: 14 días por renta no pagada; normalmente 30 días (o un período de renta) en otros casos."), "https://www.masslegalhelp.org/housing"],
    [L("Behind on rent? Ask for RAFT", "¿Atrasado con la renta? Pide RAFT"), L("The state's RAFT program can pay up to $7,000 in back rent or moving costs in 12 months (FY2026). Apply online or through Metro Housing|Boston.", "El programa estatal RAFT puede pagar hasta $7,000 de renta atrasada o mudanza en 12 meses (AF2026). Solicita en línea o con Metro Housing|Boston."), "https://www.metrohousingboston.org/what-we-do/rental-relief-and-eviction-prevention/"],
    [L("Security deposits have rules", "El depósito tiene reglas"), L("A deposit can't be more than one month's rent, must be kept in a separate Massachusetts bank account, and returned within 30 days after you move out, minus documented damage.", "El depósito no puede pasar de un mes de renta, debe guardarse en una cuenta aparte en Massachusetts y devolverse dentro de 30 días tras mudarte, menos daños documentados."), "https://www.masslegalhelp.org/housing"],
    [L("Free legal help", "Ayuda legal gratis"), L("Greater Boston Legal Services and MassLegalHelp help tenants for free, in English and Spanish. Call before your court date.", "Greater Boston Legal Services y MassLegalHelp ayudan gratis a inquilinos, en inglés y español. Llama antes de tu fecha en la corte."), "https://www.gbls.org/"]];
  function drawHousing(N, C) {
    const el = $("#housing"); if (!el) return;
    const H = N && N.housing, S = H && H.summary && H.summary["02150"], series = H && H.zips && H.zips["02150"], metro = H && H.metro;
    let top = `<p class="muted">${L("Rents appear after the weekly data check.", "Los alquileres aparecen tras la revisión semanal de datos.")}</p>`;
    if (S && series) {
      const A = series.slice(-36), mm = metro ? new Map(metro) : null, B = mm ? A.map(([m]) => [m, mm.get(m)]).filter((p) => p[1]) : [];
      const all = [...A, ...B].map((p) => p[1]), lo = Math.min(...all) * 0.97, hi = Math.max(...all) * 1.02, X = (i, n) => (i / Math.max(1, n - 1)) * 300, Y = (v) => 110 - ((v - lo) / (hi - lo)) * 100;
      const path = (P) => P.map((p, i) => (i ? "L" : "M") + X(i, P.length).toFixed(1) + "," + Y(p[1]).toFixed(1)).join("");
      const rows = Object.entries(H.summary).filter(([, v]) => v).sort((a, b) => b[1].rent - a[1].rent);
      top = `<div class="hs-top"><div class="hs-big"><div class="k">${L("Typical asking rent, Chelsea (02150)", "Alquiler típico pedido, Chelsea (02150)")} · ${esc(S.month)}</div><div class="v">$${S.rent.toLocaleString()}</div><div class="s">${S.yoy >= 0 ? "+" : ""}${S.yoy}% ${L("in a year", "en un año")} · ${S.change >= 0 ? "+" : ""}${S.change}% ${L("since", "desde")} ${esc(S.since)}${H.metroSummary ? ` · ${L("metro Boston", "área de Boston")} $${H.metroSummary.rent.toLocaleString()}` : ""}</div>
        <table class="hs-zips"><thead><tr><th>${L("Area", "Zona")}</th><th class="n">${L("Rent", "Alquiler")}</th><th class="n">${L("1 yr", "1 año")}</th></tr></thead><tbody>${rows.map(([z, v]) => `<tr><td>${esc(H.names[z] || z)}</td><td class="n">$${v.rent.toLocaleString()}</td><td class="n">${v.yoy >= 0 ? "+" : ""}${v.yoy}%</td></tr>`).join("")}</tbody></table></div>
        <div><svg class="hs-chart" viewBox="0 0 300 120" preserveAspectRatio="none" role="img" aria-label="${L("Typical rent over three years", "Alquiler típico en tres años")}"><line x1="0" x2="300" y1="110" y2="110"/><path class="c0" d="${path(A)}"/>${B.length > 1 ? `<path class="c1" d="${path(B)}"/>` : ""}</svg>
        <div class="hs-key"><b class="k0">━ Chelsea</b>${B.length > 1 ? ` · <b class="k1">┅ ${L("metro Boston", "área de Boston")}</b>` : ""} · ${esc(A[0][0])} – ${esc(A[A.length - 1][0])} · Zillow ZORI</div></div></div>`;
      $("#hs-src").textContent = "Zillow · " + ago(H.t);
    }
    const lot = ((C && C.mentions) || []).filter((m) => m.kw.some((k) => /lottery|affordable/.test(k))).slice(0, 5);
    el.innerHTML = top + `<h3 class="lv-h" style="font-size:14px;margin:12px 0 4px">${L("Affordable housing on the city's pages", "Vivienda asequible en las páginas de la ciudad")}</h3>${lot.length ? `<ul class="zn">${lot.map((m) => `<li>${esc(m.text)} <a href="${esc(safe(m.source))}">${L("page", "página")}</a>${fol(m.text)}</li>`).join("")}</ul>` : `<p class="muted" style="font-size:13.5px">${L("No lotteries or affordable units mentioned on the watched pages right now. Follow “affordable housing” to hear when one is.", "No hay loterías ni unidades asequibles mencionadas ahora. Sigue “vivienda asequible” para enterarte.")}</p>`}
      <h3 class="lv-h" style="font-size:14px;margin:12px 0 4px">${L("Your rights as a tenant in Massachusetts", "Tus derechos como inquilino en Massachusetts")}</h3><ul class="rights">${RIGHTS.map(([h, t, u]) => `<li><b>${h}</b>${t} <a href="${u}" target="_blank" rel="noopener">${L("More", "Más")}</a></li>`).join("")}</ul>
      <p class="muted" style="font-size:12px">${L("General information, not legal advice. Zillow's index is typical asking rent for new leases, not what current tenants pay.", "Información general, no asesoría legal. El índice de Zillow es el alquiler típico pedido en contratos nuevos, no lo que pagan los inquilinos actuales.")}</p>`;
  }
  /* ---------- environment: EPA-regulated facilities in Chelsea ---------- */
  function drawEnv(N) {
    const el = $("#env"); if (!el) return; const E = N && N.env;
    if (!E || !E.facilities) { el.innerHTML = `<p class="muted">${L("Facility records appear after the weekly data check.", "Los registros aparecen tras la revisión semanal.")}</p>`; return; }
    const F = E.facilities, tag = (f) => [f.air && L("air", "aire"), f.water && L("water", "agua"), f.waste && L("waste", "residuos")].filter(Boolean).map((t) => `<span class="tg">${t}</span>`).join("");
    el.innerHTML = `<p style="margin:0 0 6px">${L(`<b>${E.count}</b> facilities in Chelsea hold federal environmental permits; <b>${E.violating}</b> were out of compliance at some point in the last three years.`, `<b>${E.count}</b> instalaciones en Chelsea tienen permisos ambientales federales; <b>${E.violating}</b> estuvieron fuera de cumplimiento en algún momento de los últimos tres años.`)}</p>
      <ul class="fac">${F.slice(0, 10).map((f) => `<li><span><b>${esc(f.name)}</b>${tag(f)}${f.snc ? ` <span class="tg bad">${L("serious violation", "violación grave")}</span>` : ""}</span><a href="https://echo.epa.gov/detailed-facility-report?fid=${encodeURIComponent(f.id)}" target="_blank" rel="noopener">EPA ↗</a>
        <span class="m">${esc(f.street)}${f.qtrsNC ? " · " + f.qtrsNC + L(" of 12 quarters out of compliance", " de 12 trimestres fuera de cumplimiento") : " · " + L("in compliance", "en cumplimiento")} · ${f.inspections} ${L("inspections", "inspecciones")}${f.lastInspection ? " (" + L("last ", "última ") + esc(f.lastInspection) + ")" : ""}${f.actions ? " · " + f.actions + L(" formal actions", " acciones formales") : ""}${f.penalties ? " · $" + f.penalties.toLocaleString() + L(" in penalties", " en multas") : ""}</span></li>`).join("")}</ul>
      <p class="muted" style="font-size:12.5px">${L("From EPA's ECHO database, checked weekly. Flood zones and air sensors near you are on", "De la base ECHO de la EPA, revisada cada semana. Las zonas de inundación y sensores de aire cerca de ti están en")} <a href="/street.html">${L("My street", "Mi calle")}</a>.</p>`;
    $("#env-src").textContent = "EPA ECHO · " + ago(E.t);
  }
  fetch("/api/neighborhood").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((N) => { window.__nb = N; drawEnv(N); drawHousing(N, window.__civic); });

  fetch("/api/civic").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => {
    const C = j && j.civic;
    if (!C) { for (const id of ["meetings", "zoning", "mentions", "agendas", "permits"]) $("#" + id).innerHTML = `<li class="muted">${L("Not available yet.", "Todavía no está disponible.")}</li>`; $("#legis").innerHTML = $("#district").innerHTML = `<p class="muted">${L("Not available yet.", "Todavía no está disponible.")}</p>`; return; }
    // meetings
    const M = (C.meetings || []).filter((m) => m.t > Date.now() - 6 * 36e5).slice(0, 6);
    $("#meetings").innerHTML = M.length ? M.map((m) => { const d = new Date(m.t);
      return `<li><span class="dt">${d.toLocaleDateString(LOC, { ...tz, month: "short" })}<b>${d.toLocaleDateString(LOC, { ...tz, day: "numeric" })}</b></span><span class="ti">${esc(m.title)}<span>${d.toLocaleDateString(LOC, { ...tz, weekday: "long" })}${m.timed ? " · " + d.toLocaleTimeString(LOC, { ...tz, hour: "numeric", minute: "2-digit" }) : ""} · <a href="${esc(safe(m.source))}">${L("city page", "página de la ciudad")}</a></span></span></li>`; }).join("")
      : `<li class="muted">${L("No upcoming dates found on the city’s pages. The council usually meets two Mondays a month, except in July and August.", "No hay fechas próximas en las páginas de la ciudad. El concejo suele reunirse dos lunes al mes, excepto en julio y agosto.")}</li>`;
    $("#mt-src").innerHTML = `<a href="webcal://${location.host}/api/calendar.ics" title="${L("Subscribe in your calendar app", "Suscríbete en tu calendario")}">📅 ${L("Add to calendar", "Añadir al calendario")}</a> · <a href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent("webcal://" + location.host + "/api/calendar.ics")}" target="_blank" rel="noopener">Google</a>`;
    window.__civic = C; drawFollows(); drawBudget(C); if (window.__nb !== undefined) drawHousing(window.__nb, C);
    // agendas, summarized by Claude in both languages
    const AG = (C.agendas || []).slice(0, 5);
    $("#agendas").innerHTML = AG.length ? AG.map((a, i) => { const S = a.sum && (ES ? a.sum.es && a.sum.es.length ? a.sum.es : a.sum.en : a.sum.en);
      return `<li><a class="ad" href="${esc(safe(a.url))}" target="_blank" rel="noopener">${esc(a.title)}</a>${a.d ? ` <span class="meta" style="display:inline">${esc(new Date(a.d + "T12:00:00").toLocaleDateString(LOC, { month: "short", day: "numeric" }))}</span>` : ""}
        ${S && S.length ? `<ul class="ag-sum" id="ags-${i}">${S.slice(0, i ? 3 : 6).map((x, j) => `<li>${esc(x)} ${tryFor(x)}${fol((a.sum.en || [])[j] || x)}${a.d && Date.parse(a.d) > Date.now() - 864e5 ? wr(x, a.d) : ""}</li>`).join("")}</ul><div class="ag-acts"><a href="/meeting.html?u=${encodeURIComponent(a.url)}">${a.d && Date.parse(a.d) > Date.now() - 864e5 ? L("Prepare for this meeting", "Prepárate para la reunión") : L("Item by item", "Asunto por asunto")} →</a>${window.cpSpeakBtn ? window.cpSpeakBtn("#ags-" + i) : ""}</div>` : `<span class="meta">${L("PDF · summary coming", "PDF · resumen en camino")}</span>`}</li>`; }).join("")
      : `<li class="muted">${L("No agendas found on the watched pages yet. Agendas are posted on the", "Aún no hay agendas en las páginas vigiladas. Se publican en el")} <a href="https://www.chelseama.gov/calendar.php">${L("city calendar", "calendario de la ciudad")}</a>.</li>`;
    $("#ag-src").textContent = AG.some((a) => a.sum) ? L("summaries by Claude · check the PDF", "resúmenes de Claude · revisa el PDF") : "";
    // what happened: minutes in plain words, with the votes taken
    const MI = (C.minutes || []).filter((m) => m.sum).slice(0, 4), MIall = C.minutes || [];
    const RES = { passed: L("passed", "aprobado"), failed: L("failed", "rechazado"), referred: L("referred", "remitido"), tabled: L("tabled", "aplazado"), other: L("vote", "votación") };
    $("#minutes").innerHTML = MI.length ? MI.map((m, i) => { const S = ES && m.sum.es && m.sum.es.length ? m.sum.es : m.sum.en, V = m.sum.votes || [];
      return `<li><a class="ad" href="${esc(safe(m.url))}" target="_blank" rel="noopener">${esc(m.sum.body || m.title)}</a>${m.d ? ` <span class="meta" style="display:inline">${esc(new Date(m.d + "T12:00:00").toLocaleDateString(LOC, { month: "short", day: "numeric", year: "numeric" }))}</span>` : ""}
        <ul class="ag-sum">${S.slice(0, i ? 3 : 6).map((x, j) => `<li>${esc(x)} ${tryFor(x)}${fol((m.sum.en || [])[j] || x)}</li>`).join("")}</ul>
        ${V.length ? `<details${i ? "" : " open"}><summary>${V.length} ${L(V.length === 1 ? "vote" : "votes", V.length === 1 ? "votación" : "votaciones")}</summary><ul class="vlist">${V.slice(0, 12).map((v) => `<li><span class="res ${esc(v.result)}">${esc(RES[v.result] || v.result)}</span>${esc(v.item)}${fol(v.item)}${v.yes.length || v.no.length ? ` <span class="muted">(${v.yes.length}–${v.no.length}${v.no.length ? "; " + L("no", "no") + ": " + esc(v.no.join(", ")) : ""})</span>` : v.note ? ` <span class="muted">(${esc(v.note)})</span>` : ""}</li>`).join("")}</ul></details>` : ""}</li>`; }).join("")
      : `<li class="muted">${MIall.length ? L("Minutes found; plain-language summaries are being written.", "Hay actas; los resúmenes se están escribiendo.") : L("No minutes found on the watched pages yet. Minutes are usually posted a few weeks after a meeting, once approved.", "Aún no hay actas en las páginas vigiladas. Suelen publicarse unas semanas después de la reunión, una vez aprobadas.")}</li>`;
    $("#mi-src").textContent = MI.length ? L("summaries by Claude · check the minutes", "resúmenes de Claude · revisa el acta") : "";
    // how the council voted: each member's record across the roll calls summarized so far
    const VR = C.votes || { members: [], rollcalls: 0 };
    const seatOrder = (a, b) => (a.seat === "at-large") - (b.seat === "at-large") || String(a.seat).localeCompare(String(b.seat), undefined, { numeric: true }) || a.name.localeCompare(b.name);
    const mem = (VR.members || []).filter((m) => m.cast + m.absent > 0).sort(seatOrder);
    const seatL = (s) => (s === "at-large" ? L("at-large", "general") : "D" + esc(s));
    const rep = (m) => `/council.html?m=${encodeURIComponent(m.name)}`;
    const pctBar = (v) => (v == null ? "—" : `${v}%<span class="vbar"><i style="width:${v}%"></i></span>`);
    $("#votes").innerHTML = VR.rollcalls && mem.length ? `<div class="tblx"><table class="vt"><thead><tr><th>${L("Councillor", "Concejal")}</th><th class="n">${L("Attendance", "Asistencia")}</th><th class="n">${L("Votes", "Votos")}</th><th class="n">${L("With majority", "Con la mayoría")}</th><th class="n hide-s">${L("Motions", "Mociones")}</th></tr></thead><tbody>${mem.map((m) =>
        `<tr${m.seat === P.district ? ' class="me"' : ""}><td><a href="${rep(m)}"><b>${esc(m.name)}</b></a> <span class="muted">${seatL(m.seat)}</span>${m.allies && m.allies[0] ? `<div class="al2">${L("Votes most like", "Vota más como")} ${esc(m.allies[0].name)} (${m.allies[0].pct}%)</div>` : ""}</td><td class="n">${pctBar(m.attendance)}</td><td class="n">${m.cast}</td><td class="n">${pctBar(m.majority)}</td><td class="n hide-s">${m.moved || 0}</td></tr>`).join("")}</tbody></table></div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0">${L(`From ${VR.rollcalls} roll-call votes in ${VR.meetings} sets of council minutes, read by Claude. Votes recorded only as unanimous aren't counted by name. Tap a name for the full report; check the minutes before quoting a vote.`, `De ${VR.rollcalls} votaciones nominales en ${VR.meetings} actas del concejo, leídas por Claude. Las votaciones unánimes no se cuentan por nombre. Toca un nombre para ver el informe completo; revisa el acta antes de citar un voto.`)} <a href="/api/export?d=votes&fmt=csv">${L("All votes (CSV)", "Todos los votos (CSV)")}</a></p>`
      : `<p class="muted">${L("The voting record builds up as council minutes are summarized: each roll call, who voted which way, and who was absent.", "El historial de votos se arma a medida que se resumen las actas del concejo: cada votación nominal, quién votó qué y quién estuvo ausente.")}</p>`;
    $("#vo-src").textContent = VR.rollcalls ? VR.rollcalls + L(" roll calls", " votaciones") : "";
    // who votes with whom: the share of roll calls where each pair voted the same way
    const MX = VR.matrix;
    if (MX && MX.members && MX.members.length && VR.rollcalls) {
      const idx = MX.members.map((m, i) => [m, i]).filter(([m]) => mem.some((x) => x.name === m.name && x.seat === m.seat)).sort((a, b) => seatOrder(a[0], b[0]));
      const lastOf = (n) => n.split(" ").slice(-1)[0], dup = (n) => idx.filter(([m]) => lastOf(m.name) === lastOf(n)).length > 1;
      const short = (n) => (dup(n) ? n[0] + ". " : "") + lastOf(n);
      const col = (p) => `hsl(${Math.round((p / 100) * 140)},55%,${p >= 50 ? 46 : p < 30 ? 62 : 54}%)`;
      $("#align").innerHTML = `<div class="mxwrap"><table class="mx"><thead><tr><th></th>${idx.map(([m]) => `<th scope="col"><span>${esc(short(m.name))}</span></th>`).join("")}</tr></thead><tbody>${idx.map(([a, i]) => `<tr><th scope="row"><a href="${rep(a)}">${esc(a.name)}</a></th>${idx.map(([b, j]) => { const c = MX.cells[i][j];
          return i === j ? '<td class="self"></td>' : c ? `<td style="background:${col(c[0])}" title="${esc(a.name)} ${L("and", "y")} ${esc(b.name)}: ${L("same vote in", "mismo voto en")} ${c[0]}% ${L("of", "de")} ${c[1]} ${L("roll calls", "votaciones")}">${c[0]}</td>` : '<td class="na">·</td>'; }).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0">${L("Each square: how often two councillors voted the same way, among roll calls where both voted. Green is often together, red often apart. Hover or long-press for the count; few shared votes make a percentage unreliable.", "Cada cuadro: qué tan seguido dos concejales votaron igual, entre las votaciones en que ambos votaron. Verde es a menudo juntos, rojo a menudo separados. Pasa el cursor para ver el conteo; con pocos votos en común el porcentaje no es fiable.")}</p>`;
    } else $("#align").innerHTML = `<p class="muted">${L("Appears once a few roll-call votes have been read from the minutes.", "Aparece cuando se hayan leído algunas votaciones nominales de las actas.")}</p>`;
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
      $("#mentions").innerHTML = LS.length ? LS.slice(0, 12).map((m) => `<li><span class="kw">${esc(m.kw.join(" · "))}</span>${m.near ? ` <span class="pill warn">${L("near you", "cerca de ti")}</span>` : ""} <span class="meta" style="display:inline">${esc(m.page)} · ${L("first seen", "visto")} ${esc(ago(m.first))}</span><br>${mark(m.text, m.kw)} ${tryFor(m.text)} <a href="${esc(safe(m.source))}">${L("page", "página")}</a>${fol(m.text)}</li>`).join("")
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
