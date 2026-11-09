/* Ask Corridor Pulse: a question box that answers from the site's own data, with sources. Any element with
   id="ask" becomes one. English or Spanish. */
(() => {
  "use strict";
  const el = document.getElementById("ask"); if (!el) return;
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en);
  const civic = /civic|chelsea|council|street|meeting/.test(location.pathname);
  const EX = civic ? [L("How did the council vote on rent stabilization?", "¿Cómo votó el concejo sobre la estabilización de alquileres?"), L("What's on the next council agenda?", "¿Qué hay en la próxima agenda del concejo?"), L("Which councillor votes most often with the majority?", "¿Qué concejal vota más con la mayoría?"), L("How much have rents gone up in Chelsea?", "¿Cuánto han subido los alquileres en Chelsea?")]
    : [L("Is my commute slower than usual?", "¿Mi viaje está más lento de lo normal?"), L("Which countries are most at risk right now?", "¿Qué países tienen más riesgo ahora?"), L("What's on the next council agenda?", "¿Qué hay en la próxima agenda del concejo?"), L("Is there frost tonight?", "¿Hay helada esta noche?")];
  el.innerHTML = `<div class="ph"><h2>${L("Ask Corridor Pulse", "Pregúntale a Corridor Pulse")}</h2><span class="upd">${L("answers from this site's data", "respuestas con los datos del sitio")}</span></div>
    <form class="askf"><input type="text" id="ask-q" maxlength="300" autocomplete="off" placeholder="${esc(EX[0])}" aria-label="${L("Your question", "Tu pregunta")}"><button type="submit">${L("Ask", "Preguntar")}</button></form>
    <div class="ask-ex">${EX.map((x) => `<button type="button" data-ask="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <div class="ask-a" id="ask-a" aria-live="polite"></div>`;
  const out = el.querySelector("#ask-a");
  async function ask(q) {
    out.innerHTML = `<p class="muted">${L("Looking it up…", "Buscando…")}</p>`;
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, lang: ES ? "es" : "en" }) }), j = await r.json();
      if (j.error) { out.innerHTML = `<p class="muted">${esc(j.error)}</p>`; return; }
      const txt = esc(j.answer).replace(/\[(\d{1,2})\]/g, (m, n) => { const s = (j.sources || []).find((x) => x.n === +n); return s ? `<a href="${esc(s.url)}" class="cite">[${n}]</a>` : ""; });
      out.innerHTML = `<p class="ans">${txt}</p>${(j.sources || []).length ? `<p class="srcs">${L("Sources", "Fuentes")}: ${j.sources.map((s) => `<a href="${esc(s.url)}">[${s.n}] ${esc(s.title)}</a>`).join(" · ")}</p>` : ""}${window.cpSpeakBtn ? `<p>${window.cpSpeakBtn("#ask-a .ans")}</p>` : ""}<p class="muted note">${L("Written by Claude from the site's collected data; it can be wrong. Check the sources.", "Escrito por Claude con los datos del sitio; puede equivocarse. Revisa las fuentes.")}</p>`;
    } catch (e) { out.innerHTML = `<p class="muted">${L("Couldn't reach the site. Try again.", "No se pudo conectar. Inténtalo de nuevo.")}</p>`; }
  }
  el.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const q = el.querySelector("#ask-q").value.trim() || EX[0]; el.querySelector("#ask-q").value = q; ask(q); });
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-ask]"); if (b) { el.querySelector("#ask-q").value = b.dataset.ask; ask(b.dataset.ask); } });
  // "Ask about this" buttons anywhere on the page, and ?ask=… links, fill the box (asking costs a call, so a link only fills it)
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-askq]"); if (!b) return; e.preventDefault(); const q = b.dataset.askq.slice(0, 300); el.querySelector("#ask-q").value = q; el.scrollIntoView({ behavior: "smooth", block: "start" }); ask(q); });
  const pre = new URLSearchParams(location.search).get("ask"); if (pre) { el.querySelector("#ask-q").value = pre.slice(0, 300); }
})();
