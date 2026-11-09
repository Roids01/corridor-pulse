/* Meeting prep: one agenda, item by item, with what came before. ?u=<agenda url> or ?d=YYYY-MM-DD; with neither,
   the next City Council agenda. Past votes and orders come from /api/council; agendas, meetings and city-page lines
   from /api/civic. */
(() => {
  "use strict";
  const $ = (q) => document.querySelector(q);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safe = (u) => (/^https?:\/\//i.test(u || "") ? u : "#");
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en), LOC = ES ? "es-US" : "en-US";
  const P = window.cpPrefs ? window.cpPrefs.get() : { district: "" };
  const match = (a, b) => !!(window.cpFollowMatch && (window.cpFollowMatch(a, b) || window.cpFollowMatch(b, a)));
  const fol = (t) => `<button type="button" data-follow="${esc(window.cpFollowKey ? window.cpFollowKey(t) : t)}"></button>`;
  const day = (d, o) => (d ? new Date(d + "T12:00:00").toLocaleDateString(LOC, o || { month: "short", day: "numeric", year: "numeric" }) : "");
  const local = (t) => { const x = new Date(t); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const today = local(Date.now());
  const TOPIC = { housing: L("Housing", "Vivienda"), "budget and taxes": L("Budget and taxes", "Presupuesto e impuestos"), "transportation and parking": L("Transportation and parking", "Transporte y estacionamiento"), "public safety": L("Public safety", "Seguridad pública"), "schools and youth": L("Schools and youth", "Escuelas y juventud"), "environment and parks": L("Environment and parks", "Medio ambiente y parques"), "development and zoning": L("Development and zoning", "Desarrollo y zonificación"), "city services": L("City services", "Servicios de la ciudad"), "appointments and licenses": L("Appointments and licenses", "Nombramientos y licencias"), other: L("Other", "Otro") };
  // a best guess at an agenda line's topic, using the same list Claude uses for votes
  const GUESS = [[/zoning|rezon|variance|special permit|site plan|development|parcel|units? above/i, "development and zoning"], [/\brent|tenant|evict|housing|affordab|landlord|lotter|apartment|homeless|shelter/i, "housing"],
    [/budget|\btax|\$\d|loan|bond|appropriat|free cash|grant|levy|\bfees?\b|trust fund|million/i, "budget and taxes"], [/parking|\bbus\b|bike|traffic|crosswalk|sidewalk|\broad|transit|mbta|speed|street/i, "transportation and parking"],
    [/police|fire\b|safety|crime|emergenc/i, "public safety"], [/school|youth|student|teacher|library/i, "schools and youth"], [/\bpark|tree|sewer|flood|climate|water|environment|creek|\bair\b/i, "environment and parks"],
    [/appoint|licen[cs]e|confirm|reappoint/i, "appointments and licenses"], [/trash|snow|rodent|311|repair|pothole|streetlight/i, "city services"]];
  const guess = (t) => (GUESS.find(([re]) => re.test(t)) || [, "other"])[1];
  const RES = { passed: L("passed", "aprobado"), failed: L("failed", "rechazado"), referred: L("referred", "remitido"), tabled: L("tabled", "aplazado") };
  const seatL = (s) => (s === "at-large" ? L("at-large", "general") : L("District ", "Distrito ") + s);

  Promise.all([fetch("/api/civic").then((r) => r.json()).catch(() => null), fetch("/api/council").then((r) => r.json()).catch(() => null)]).then(([cv, CO]) => {
    const C = cv && (cv.civic || cv); CO = CO && CO.members ? CO : null;
    if (!C || !(C.agendas || []).length) { $("#mp-top").innerHTML = `<p class="muted">${L("No agendas found yet. They're posted on the", "Aún no hay agendas. Se publican en el")} <a href="https://www.chelseama.gov/calendar.php">${L("city calendar", "calendario de la ciudad")}</a>.</p>`; return; }
    const q = new URLSearchParams(location.search), AG = (C.agendas || []).slice().sort((a, b) => String(a.d).localeCompare(String(b.d)));
    const A = (q.get("u") && AG.find((a) => a.url === q.get("u"))) || (q.get("d") && (AG.find((a) => a.d === q.get("d") && a.council) || AG.find((a) => a.d === q.get("d"))))
      || AG.find((a) => a.d >= today && a.council) || AG.find((a) => a.d >= today) || AG[AG.length - 1];
    // every roll call, once, with how each member voted
    const V = new Map();
    for (const m of (CO && CO.members) || []) for (const v of m.votes || []) { const k = v.d + "|" + v.item; if (!V.has(k)) V.set(k, { d: v.d, item: v.item, result: v.result, url: v.url, topic: v.topic, yes: [], no: [] }); if (v.vote === "yes" || v.vote === "no") V.get(k)[v.vote].push(m.name.split(" ").pop()); }
    const votes = [...V.values()].sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const members = ((CO && CO.members) || []).filter((m) => m.cast + (m.absent || 0) > 0);
    const orders = (CO && CO.orders) || [];
    const mt = (C.meetings || []).find((m) => local(m.t) === A.d && (!A.council || /council/i.test(m.title)));
    const S = A.sum ? (ES && A.sum.es && A.sum.es.length ? A.sum.es : A.sum.en) || [] : [], EN = (A.sum && A.sum.en) || S;
    const upcoming = A.d >= today;
    document.title = (A.title || L("Meeting", "Reunión")) + " · " + L("Meeting prep", "Preparar la reunión");
    $("#mp-h").textContent = upcoming ? L("Get ready for the meeting", "Prepárate para la reunión") : L("What was on the agenda", "Qué hubo en la agenda");
    $("#mp-lede").textContent = L("Each item on the agenda in plain words, with how the council voted on similar things before, related requests to city departments, and how to take part.", "Cada asunto de la agenda en palabras sencillas, con cómo votó el concejo en asuntos parecidos, pedidos relacionados a departamentos y cómo participar.");
    const when = mt && mt.timed ? new Date(mt.t).toLocaleString(LOC, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }) : day(A.d, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
    $("#mp-top").innerHTML = `<p class="mp-when">${esc(A.title)}<span class="m">${esc(when)}${A.council ? " · " + L("City Hall, 500 Broadway, Room 306 · open to everyone", "Alcaldía, 500 Broadway, sala 306 · abierta a todos") : ""}</span></p>
      <div class="mp-acts"><a href="${esc(safe(A.url))}" target="_blank" rel="noopener">${L("Agenda (PDF)", "Agenda (PDF)")} ↗</a>${upcoming ? `<a href="webcal://${location.host}/api/calendar.ics">📅 ${L("Add to calendar", "Añadir al calendario")}</a>` : ""}${window.cpSpeakBtn ? window.cpSpeakBtn("#mp-items", L("Listen to the agenda", "Escuchar la agenda")) : ""}<button type="button" id="mp-share">${L("Share", "Compartir")}</button><button type="button" onclick="print()">${L("Print", "Imprimir")}</button></div>`;
    $("#mp-share").addEventListener("click", async () => { const url = location.origin + location.pathname + "?u=" + encodeURIComponent(A.url); try { if (navigator.share) await navigator.share({ title: A.title, url }); else { await navigator.clipboard.writeText(url); $("#mp-share").textContent = L("Link copied", "Enlace copiado"); } } catch (e) {} });

    const vline = (v) => `<li>${esc(v.item)} <span class="m">${esc(day(v.d))} · ${esc(RES[v.result] || v.result || "")}${v.yes.length || v.no.length ? ` <span class="vn"><span class="y">${v.yes.length}</span>–<span class="n">${v.no.length}</span>${v.no.length ? " · " + L("no: ", "no: ") + esc(v.no.join(", ")) : ""}</span>` : ""} · <a href="${esc(safe(v.url))}" target="_blank" rel="noopener">${L("minutes", "acta")}</a></span></li>`;
    function lean(topic) {
      const R = members.map((m) => { const T = (m.votes || []).filter((v) => v.topic === topic && (v.vote === "yes" || v.vote === "no")); return { m, y: T.filter((v) => v.vote === "yes").length, n: T.length }; }).filter((x) => x.n);
      if (!R.length) return "";
      return `<h3>${L("Yes votes on", "Votos a favor en")} ${esc((TOPIC[topic] || topic).toLowerCase())} ${L("so far", "hasta ahora")}</h3><div class="lean">${R.map((x) => `<span${x.m.seat === P.district ? ' style="color:var(--amber)"' : ""}><a href="/council.html?m=${encodeURIComponent(x.m.name)}">${esc(x.m.name.split(" ").pop())}</a> <b>${x.y}/${x.n}</b></span>`).join("")}</div><p class="vn">${L("Roll-call votes on this topic in the minutes read so far. A few votes say little about the next one.", "Votaciones nominales sobre este tema en las actas leídas. Pocos votos dicen poco sobre el próximo.")}</p>`;
    }
    $("#mp-items").innerHTML = S.length ? S.map((x, i) => {
      const en = EN[i] || x, t = guess(en), past = votes.filter((v) => match(en, v.item)).slice(0, 3), ord = orders.filter((o) => match(en, o.item)).slice(0, 3);
      const ment = (C.mentions || []).concat(C.zoning || []).filter((m) => match(en, m.text)).slice(0, 2);
      return `<li class="mp-it" id="item-${i + 1}"><h2>${esc(x)}</h2><div><span class="tg">${esc(TOPIC[t])}</span></div>
        ${past.length ? `<h3>${L("The council voted on this before", "El concejo ya votó sobre esto")}</h3><ul>${past.map(vline).join("")}</ul>` : lean(t)}
        ${ord.length ? `<h3>${L("Related requests to departments", "Pedidos relacionados a departamentos")}</h3><ul>${ord.map((o) => `<li>${esc(o.item)}<span class="m">${esc(o.by.join(", "))}${o.to ? " → " + esc(o.to) : ""} · ${esc(day(o.d))} · ${o.status === "back" ? L("came back ", "respondida ") + esc(day(o.back.d)) : L("waiting", "pendiente")}</span></li>`).join("")}</ul>` : ""}
        ${ment.length ? `<h3>${L("On the city's pages", "En las páginas de la ciudad")}</h3><ul>${ment.map((m) => `<li>${esc(m.text)} <a href="${esc(safe(m.source))}" target="_blank" rel="noopener">↗</a></li>`).join("")}</ul>` : ""}
        <div class="row">${fol(en)}<button type="button" data-askq="${esc(L("What should I know about this agenda item: ", "Qué debo saber sobre este asunto de la agenda: ") + x)}">💬 ${L("Ask about this", "Preguntar sobre esto")}</button>${window.cpSpeakBtn ? window.cpSpeakBtn("^.mp-it") : ""}${upcoming ? `<a href="/civic.html#agendas-card">✉ ${L("Write to the council", "Escribir al concejo")}</a>` : ""}</div></li>`;
    }).join("") : `<li class="mp-it"><p class="muted">${L("The plain-language summary of this agenda isn't ready yet; the PDF is linked above.", "El resumen de esta agenda aún no está listo; el PDF está enlazado arriba.")}</p></li>`;
    window.cpPaintFollows && window.cpPaintFollows();

    // the side: your councillor, who votes, how to take part, what else is coming
    const mine = members.find((m) => m.seat === P.district);
    const nextAg = AG.filter((a) => a.d >= today && a !== A).slice(0, 4);
    const other = (C.meetings || []).filter((m) => m.t > Date.now() && local(m.t) !== A.d).slice(0, 5);
    $("#mp-side").innerHTML = (A.council && members.length ? `<section class="panel"><h2>${L("Who votes", "Quién vota")}</h2><ul>${members.slice().sort((a, b) => (a.seat === "at-large") - (b.seat === "at-large") || String(a.seat).localeCompare(String(b.seat), undefined, { numeric: true })).map((m) => `<li${m === mine ? ' style="color:var(--amber)"' : ""}><a href="/council.html?m=${encodeURIComponent(m.name)}">${esc(m.name)}</a> <span class="vn">${esc(seatL(m.seat))} · ${L("attends", "asiste")} ${m.attendance ?? "—"}%</span></li>`).join("")}</ul>${mine ? "" : `<p class="vn noprint"><a href="/civic.html#district-card">${L("Set your district", "Elige tu distrito")}</a> ${L("to see yours highlighted.", "para ver el tuyo resaltado.")}</p>`}</section>` : "")
      + `<section class="panel"><h2>${L("How to take part", "Cómo participar")}</h2><ol class="mp-steps">
        <li>${L("Read the agenda, and the PDF for the details.", "Lee la agenda y el PDF para los detalles.")}</li>
        <li>${L("Speak during public comment or a public hearing: the agenda says when, and the city's website how to sign up or join remotely.", "Habla durante el comentario público o una audiencia pública: la agenda dice cuándo y la página de la ciudad cómo inscribirte o participar a distancia.")}</li>
        <li>${L("Or write ahead: ✉ on Chelsea Civic drafts a short comment to send to the City Clerk.", "O escribe antes: ✉ en Chelsea Cívico prepara un comentario corto para la Secretaría.")}</li>
        <li>${L("Contact your councillor before the vote; their page lists how they've voted.", "Contacta a tu concejal antes de la votación; su página muestra cómo ha votado.")}</li>
        <li>${L("Follow ☆ an item to hear when it comes back.", "Sigue ☆ un asunto para saber cuándo vuelve.")}</li></ol><p class="vn"><a href="/glossary.html">${L("What the words mean", "Qué significan las palabras")} →</a></p></section>`
      + (nextAg.length || other.length ? `<section class="panel noprint"><h2>${L("Also coming up", "También próximamente")}</h2><ul>${nextAg.map((a) => `<li><a href="?u=${encodeURIComponent(a.url)}">${esc(a.title)}</a> <span class="vn">${esc(day(a.d, { month: "short", day: "numeric" }))}</span></li>`).join("")}${other.filter((m) => !nextAg.some((a) => a.d === local(m.t))).map((m) => `<li>${esc(m.title)} <span class="vn">${esc(new Date(m.t).toLocaleDateString(LOC, { month: "short", day: "numeric" }))} · ${L("agenda not posted yet", "agenda aún no publicada")}</span></li>`).join("")}</ul></section>` : "");
  });
})();
