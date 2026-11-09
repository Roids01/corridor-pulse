/* Chelsea this week: a one-page sheet (English and Spanish side by side, or one language) built from the site's data. */
(() => {
  "use strict";
  const $ = (q) => document.querySelector(q);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const mode = (/[?&]lang=(en|es|both)/.exec(location.search) || [])[1] || "both";
  const get = (u) => fetch(u, { signal: AbortSignal.timeout(12000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const site = location.origin;
  Promise.all([get("/api/civic"), get("/api/home"), get("/api/neighborhood")]).then(([c, H, N]) => {
    const C = (c && c.civic) || {}, now = Date.now(), wk = now + 9 * 864e5;
    const col = (lg) => {
      const es = lg === "es", T = (a, b) => (es ? b : a), loc = es ? "es-US" : "en-US", tz = { timeZone: "America/New_York" };
      const day = (t) => new Date(t).toLocaleDateString(loc, { ...tz, weekday: "short", month: "short", day: "numeric" });
      const M = (C.meetings || []).filter((m) => m.t > now - 6 * 36e5 && m.t < wk).slice(0, 7);
      const agendaFor = (m) => (C.agendas || []).find((a) => a.d && a.sum && a.d === new Date(m.t).toISOString().slice(0, 10));
      const mins = (C.minutes || []).filter((m) => m.council && m.sum).sort((a, b) => String(b.d).localeCompare(String(a.d)))[0];
      const days = ((H && H.garden && H.garden.days) || []).slice(0, 5), snow = H && H.winter && H.winter.places && H.winter.places.chelsea;
      const R = N && N.housing && N.housing.summary && N.housing.summary["02150"];
      return `<div>
        <h2>${T("Meetings", "Reuniones")}</h2>${M.length ? `<ul>${M.map((m) => { const a = agendaFor(m), items = a ? (es ? a.sum.es : a.sum.en) || [] : []; return `<li><b>${esc(day(m.t))}${m.timed ? " " + new Date(m.t).toLocaleTimeString(loc, { ...tz, hour: "numeric", minute: "2-digit" }) : ""}</b> · ${esc(m.title)}${items.length ? `<br>${items.slice(0, 2).map(esc).join("; ")}` : ""}</li>`; }).join("")}</ul>` : `<p>${T("No public meetings posted for the coming week.", "No hay reuniones públicas anunciadas para la próxima semana.")}</p>`}
        <p>${T("City Council: City Hall, 500 Broadway, Room 306. Anyone may attend.", "Concejo Municipal: Alcaldía, 500 Broadway, sala 306. Cualquiera puede asistir.")}</p>
        ${mins ? `<h2>${T("What the council did", "Lo que hizo el concejo")}${mins.d ? " · " + esc(day(mins.d + "T12:00:00")) : ""}</h2><ul>${((es ? mins.sum.es : mins.sum.en) || []).slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        <h2>${T("Weather", "El tiempo")}</h2>${days.length ? `<p>${days.map((d) => `<b>${esc(new Date(d.d + "T12:00:00").toLocaleDateString(loc, { weekday: "short" }))}</b> ${d.hi}°/${d.lo}°`).join(" · ")}</p>` : ""}
        <p>${snow && snow.active ? `<b>${T("SNOW EMERGENCY IN EFFECT: move cars off posted streets.", "EMERGENCIA DE NIEVE: retira los carros de las calles señalizadas.")}</b>` : T("No snow emergency right now. When one is declared, cars must leave posted snow routes.", "No hay emergencia de nieve ahora. Cuando se declare, los carros deben salir de las rutas señalizadas.")}</p>
        <h2>${T("Rent and housing help", "Alquiler y ayuda de vivienda")}</h2>${R ? `<p>${T("Typical asking rent in Chelsea:", "Alquiler típico pedido en Chelsea:")} <b>$${R.rent.toLocaleString()}</b> (${R.yoy >= 0 ? "+" : ""}${R.yoy}% ${T("in a year", "en un año")}).</p>` : ""}
        <p>${T("Only a court can evict you. Behind on rent? RAFT can pay up to $7,000 in 12 months: Metro Housing|Boston. Free legal help: Greater Boston Legal Services.", "Solo un tribunal puede desalojarte. ¿Atrasado con la renta? RAFT puede pagar hasta $7,000 en 12 meses: Metro Housing|Boston. Ayuda legal gratis: Greater Boston Legal Services.")}</p>
        <h2>${T("Report a problem", "Reporta un problema")}</h2><p><span class="big">617-466-4209</span> · ${T("Chelsea 311 (potholes, trash, streetlights, snow, rodents). Emergencies: 911.", "Chelsea 311 (baches, basura, alumbrado, nieve, roedores). Emergencias: 911.")}</p>
      </div>`;
    };
    const both = mode === "both", today = new Date();
    const title = both ? "Chelsea this week · Chelsea esta semana" : mode === "es" ? "Chelsea esta semana" : "Chelsea this week";
    $("#sheet").innerHTML = `<h1>${title}</h1><p class="sub">${today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · ${both ? "Public information from the city's own pages and public data · Información pública de las páginas de la ciudad y datos públicos" : mode === "es" ? "Información pública de las páginas de la ciudad y datos públicos" : "Public information from the city's own pages and public data"}</p>
      <div class="cols${both ? "" : " one"}">${both ? col("en") + col("es") : col(mode)}</div>
      <div class="foot2"><div class="qr" id="qr"></div><p>${mode !== "es" ? "Scan for live updates, council votes, your street and alerts on your phone. " : ""}${mode !== "en" ? "Escanea para ver novedades, votos del concejo, tu calle y alertas en tu teléfono. " : ""}<b>${esc(location.host)}/civic.html</b><br><span style="color:#555">Corridor Pulse · ${mode === "es" ? "datos públicos, no es un documento oficial" : "public data, not an official city document"}</span></p></div>`;
    try { const q = window.qrcode(0, "M"); q.addData(site + "/civic.html" + (mode === "es" ? "?lang=es" : "")); q.make(); $("#qr").innerHTML = q.createSvgTag({ cellSize: 3, margin: 0 }); } catch (e) { $("#qr").remove(); }
    // read it aloud, in each language on the sheet
    if (window.cpCanSpeak) { const bar = document.querySelector(".wk-bar"), langs = both ? ["en", "es"] : [mode]; bar.querySelectorAll(".spk").forEach((x) => x.remove());
      langs.forEach((lg, i) => bar.insertAdjacentHTML("beforeend", `<button type="button" class="spk" data-speak="#sheet .cols > div:nth-child(${i + 1})" data-lang="${lg}" aria-pressed="false">🔊 ${lg === "es" ? "Escuchar" : "Listen"}</button>`)); }
    for (const k of ["both", "en", "es"]) { const a = $("#w-" + k); if (a && k === mode) a.style.background = "var(--cyan)", a.style.color = "var(--bg)"; }
  });
})();
