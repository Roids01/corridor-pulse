/* /glossary.html: every term from glossary.js, grouped, searchable, and how an item moves through the council. */
(() => {
  "use strict";
  const G = window.cpGlossary; if (!G) return;
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let off = false; try { off = localStorage.getItem("cp-gloss") === "off"; } catch (e) {}
  document.title = L("Civic glossary · Chelsea Civic", "Glosario cívico · Chelsea Cívico"); document.getElementById("gp-sub").textContent = L("Civic glossary", "Glosario cívico");
  const flow = [[L("Filed", "Presentado"), L("A councillor files an order, resolution or ordinance, or the City Manager sends one.", "Un concejal presenta una orden, resolución u ordenanza, o la envía el Administrador.")],
    [L("On the agenda", "En la agenda"), L("It's posted at least 48 hours before the meeting.", "Se publica al menos 48 horas antes de la reunión.")],
    [L("Committee or hearing", "Comisión o audiencia"), L("Bigger items go to a committee or a public hearing, where residents can speak.", "Los asuntos grandes pasan a comisión o a audiencia pública, donde los vecinos pueden hablar.")],
    [L("Votes", "Votaciones"), L("Ordinances get more than one vote; borrowing needs two-thirds.", "Las ordenanzas reciben más de un voto; los préstamos necesitan dos tercios.")],
    [L("After", "Después"), L("Departments act or report back; home-rule petitions go to the State House.", "Los departamentos actúan o informan; las peticiones de ley especial van a la Legislatura.")]];
  const el = document.getElementById("gp");
  el.innerHTML = `<h1>${L("What the words mean", "Qué significan las palabras")}</h1>
    <p class="lede">${L("City government has its own vocabulary. Here it is in plain words. On Chelsea Civic, the council pages and meeting prep, these terms are underlined with dots: tap one to read what it means.", "El gobierno de la ciudad tiene su propio vocabulario. Aquí está en palabras sencillas. En Chelsea Cívico, las páginas del concejo y la preparación de reuniones, estos términos tienen un subrayado de puntos: tócalos para leer qué significan.")}</p>
    <h2 style="margin-top:6px">${L("How an item moves", "Cómo avanza un asunto")}</h2><ol class="flow">${flow.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join("")}</ol>
    <div class="gp-f"><input type="search" id="gq" placeholder="${L("Find a term", "Buscar un término")}" aria-label="${L("Find a term", "Buscar un término")}"><label><input type="checkbox" id="goff"${off ? "" : " checked"}> ${L("Underline terms on other pages", "Subrayar términos en otras páginas")}</label></div>
    <div id="gl"></div>
    <p class="muted" style="font-size:13px;margin-top:18px">${L("General explanations, not legal advice. Chelsea's charter, the council's rules and state law have the details, and they can change. Spot something wrong? Use the feedback link below.", "Explicaciones generales, no asesoría legal. La carta de Chelsea, las reglas del concejo y la ley estatal tienen los detalles, y pueden cambiar. ¿Ves un error? Usa el enlace de comentarios abajo.")}</p>`;
  function draw(q) {
    q = (q || "").toLowerCase();
    const T = G.terms.filter((t) => !q || (t.en + " " + t.es + " " + t.def).toLowerCase().includes(q));
    document.getElementById("gl").innerHTML = Object.entries(G.groups).map(([g, name]) => { const X = T.filter((t) => t.g === g); return X.length ? `<h2>${esc(name)}</h2><dl>${X.map((t) => `<dt id="${t.k}">${esc(t.name)}<span class="alt">${esc(ES ? t.en : t.es)}</span>${window.cpSpeakBtn ? window.cpSpeakBtn("#" + t.k + "-d") : ""}</dt><dd id="${t.k}-d">${esc(t.def)}</dd>`).join("")}</dl>` : ""; }).join("") || `<p class="muted">${L("No term matches.", "Ningún término coincide.")}</p>`;
  }
  draw("");
  document.getElementById("gq").addEventListener("input", (e) => draw(e.target.value));
  document.getElementById("goff").addEventListener("change", (e) => { try { e.target.checked ? localStorage.removeItem("cp-gloss") : localStorage.setItem("cp-gloss", "off"); } catch (x) {} });
  if (location.hash) { const d = document.getElementById(location.hash.slice(1)); if (d) setTimeout(() => d.scrollIntoView({ block: "start" }), 50); }
})();
