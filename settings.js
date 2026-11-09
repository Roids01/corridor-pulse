/* Settings: your stops, streets, district, words to watch, countries, language and look. All in localStorage. */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ES = window.cpLang === "es";
  const T = {
    sub: "Ajustes", h1: "A tu medida", lede: "Elige tus paradas, tus calles y lo que quieres vigilar. Todo se guarda en este navegador; nada se envía a ningún lado. Usa “Pasar a otro dispositivo” al final para copiarlo a tu teléfono.",
    stops: "Mis paradas", stopsHint: "Hasta cuatro. Sus próximas salidas aparecen arriba en Hoy.", route: "Línea o autobús", dir: "Dirección", stop: "Parada", add: "Añadir parada",
    place: "Mis calles y distrito", placeHint: "Los asuntos de zonificación, permisos y menciones en las páginas de la ciudad sobre estas calles se marcan “cerca de ti”. Una por línea o separadas por comas.",
    streets: "Calles", district: "Distrito del concejo", notSure: "No sé", findDistrict: "Busca tu distrito (mapas de la ciudad)",
    words: "Palabras a vigilar", wordsHint: "Todo lo que en las páginas de la ciudad de Chelsea mencione estas palabras aparece en Chelsea Cívico y en Hoy: una calle, un negocio, un proyecto, un tema.", wordsL: "Palabras o frases",
    countries: "Países que sigo", countriesHint: "Marca países con la estrella en la", countriesLink: "página de Países",
    look: "Idioma y apariencia", dark: "Oscuro", light: "Claro", count: "Contar mis visitas de forma anónima (sin cookies ni identificadores; muestra qué secciones se usan)",
    mSimple: "Sencilla: lo esencial", mStandard: "Estándar: todo", mPro: "Pro: más compacta, con fuentes y descargas", follows: "Asuntos que sigo en la Alcaldía", followsHint: "Temas que quieres seguir en agendas, actas y votaciones. Aparecen en Chelsea Cívico y en Hoy, y en las alertas si “Asuntos que sigo” está activado.", followAdd: "Seguir", alerts: "Alertas al teléfono", alertsHint: "Elige de qué quieres enterarte. Las alertas llegan desde este sitio a través de tu navegador: sin aplicación, sin cuenta, sin número de teléfono. En un iPhone, primero añade este sitio a tu pantalla de inicio (Compartir → Agregar a inicio) y ábrelo desde allí.", alOn: "Activar alertas", alTest: "Enviarme una prueba", alOff: "Desactivar", move: "Pasar a otro dispositivo", moveHint: "Copia este código y pégalo aquí en tu teléfono u otra computadora.", copy: "Copiar mi código", paste: "Pegar un código"
  };
  if (ES) document.querySelectorAll("[data-t]").forEach((e) => { const v = T[e.dataset.t]; if (v) e.textContent = v; });
  const L = (en, es) => (ES ? es : en);
  const P = window.cpPrefs;
  let saveT = null;
  const saved = () => { $("#saved").textContent = L("Saved", "Guardado") + " ✓"; clearTimeout(saveT); saveT = setTimeout(() => ($("#saved").textContent = ""), 2000); };
  const list = (t) => [...new Set(String(t || "").split(/[\n,;]+/).map((x) => x.trim()).filter((x) => x.length >= 2))].slice(0, 20);

  /* ---------- stops (MBTA v3, straight from the browser) ---------- */
  const MBTA = "https://api-v3.mbta.com";
  const api = (path) => fetch(MBTA + path, { signal: AbortSignal.timeout(12000), headers: { Accept: "application/vnd.api+json" } }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  let ROUTES = [];
  function drawStops() {
    const S = P.get().stops;
    $("#st-list").innerHTML = S.length ? S.map((s, i) => `<span class="chip2"><span class="st-rt" style="background:#${esc(s.color || "666")};color:#${esc(s.tcolor || "fff")}">${esc(s.rshort || s.route)}</span>${esc(s.sname)} <span class="muted">→ ${esc(s.dest)}</span><button data-rm-stop="${i}" aria-label="${L("Remove", "Quitar")} ${esc(s.sname)}">✕</button></span>`).join("") : `<span class="muted">${L("No stops yet.", "Todavía no hay paradas.")}</span>`;
    $("#st-add").disabled = S.length >= 4 || !$("#st-stop").value;
  }
  api("/routes?filter[type]=0,1,2,3,4&fields[route]=short_name,long_name,type,color,text_color,direction_names,direction_destinations&sort=sort_order").then((j) => {
    ROUTES = j.data || [];
    const grp = { 0: L("Light rail", "Tren ligero"), 1: L("Subway", "Metro"), 2: L("Commuter rail", "Tren de cercanías"), 3: L("Bus", "Autobús"), 4: L("Ferry", "Ferry") };
    const by = {}; for (const r of ROUTES) (by[r.attributes.type] = by[r.attributes.type] || []).push(r);
    $("#st-route").innerHTML = `<option value="">${L("Choose…", "Elige…")}</option>` + [1, 0, 3, 2, 4].filter((t) => by[t]).map((t) => `<optgroup label="${grp[t]}">${by[t].map((r) => `<option value="${esc(r.id)}">${esc(r.attributes.short_name ? r.attributes.short_name + (r.attributes.long_name && r.attributes.type === 3 ? " · " + r.attributes.long_name : "") : r.attributes.long_name)}</option>`).join("")}</optgroup>`).join("");
  }).catch(() => { $("#st-msg").textContent = L("Couldn't reach the MBTA right now. Try again in a minute.", "No se pudo conectar con la MBTA. Inténtalo en un minuto."); });
  $("#st-route").addEventListener("change", () => {
    const r = ROUTES.find((x) => x.id === $("#st-route").value), d = $("#st-dir"); $("#st-stop").innerHTML = ""; $("#st-stop").disabled = true;
    if (!r) { d.disabled = true; d.innerHTML = ""; drawStops(); return; }
    const dn = r.attributes.direction_destinations || r.attributes.direction_names || ["0", "1"];
    d.innerHTML = dn.map((x, i) => `<option value="${i}">${L("To", "Hacia")} ${esc(x)}</option>`).join(""); d.disabled = false; loadStops();
  });
  $("#st-dir").addEventListener("change", loadStops);
  $("#st-stop").addEventListener("change", drawStops);
  function loadStops() {
    const r = $("#st-route").value, dir = $("#st-dir").value, s = $("#st-stop"); s.disabled = true; s.innerHTML = `<option>${L("Loading…", "Cargando…")}</option>`;
    api(`/stops?filter[route]=${encodeURIComponent(r)}&filter[direction_id]=${dir}&fields[stop]=name`).then((j) => { s.innerHTML = (j.data || []).map((x) => `<option value="${esc(x.id)}">${esc(x.attributes.name)}</option>`).join(""); s.disabled = false; drawStops(); })
      .catch(() => { s.innerHTML = ""; $("#st-msg").textContent = L("Couldn't load the stops.", "No se pudieron cargar las paradas."); });
  }
  $("#st-add").addEventListener("click", () => {
    const r = ROUTES.find((x) => x.id === $("#st-route").value), dir = +$("#st-dir").value, s = $("#st-stop"); if (!r || !s.value) return;
    const p = P.get(); if (p.stops.some((x) => x.stop === s.value && x.route === r.id)) return;
    const dn = r.attributes.direction_destinations || r.attributes.direction_names || [];
    p.stops.push({ route: r.id, rshort: r.attributes.short_name || r.attributes.long_name.replace(/ Line$/, ""), type: r.attributes.type, color: r.attributes.color, tcolor: r.attributes.text_color, dir, dest: dn[dir] || "", stop: s.value, sname: s.options[s.selectedIndex].text });
    P.set(p); drawStops(); saved();
  });
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-rm-stop]"); if (!b) return; const p = P.get(); p.stops.splice(+b.dataset.rmStop, 1); P.set(p); drawStops(); saved(); });

  /* ---------- streets, district, words ---------- */
  const p0 = P.get();
  $("#streets").value = p0.streets.join(", "); $("#words").value = p0.words.join(", "); $("#district").value = p0.district || "";
  for (const [id, k] of [["#streets", "streets"], ["#words", "words"]]) $(id).addEventListener("change", () => { const p = P.get(); p[k] = list($(id).value); P.set(p); $(id).value = p[k].join(", "); saved(); });
  $("#district").addEventListener("change", () => { const p = P.get(); p.district = $("#district").value; P.set(p); saved(); });

  /* ---------- items you follow at City Hall ---------- */
  function drawFollows() {
    const el = $("#follow-list"); if (!el) return; const F = P.get().follows || [];
    el.innerHTML = F.length ? F.map((f) => `<span class="chip2">${esc(f)}<button data-rm-follow="${esc(f)}" aria-label="${L("Stop following", "Dejar de seguir")} ${esc(f)}">✕</button></span>`).join("") : `<span class="muted">${L("Nothing yet. Tap ☆ Follow on Chelsea Civic, or add a phrase below.", "Nada todavía. Toca ☆ Seguir en Chelsea Cívico o añade una frase abajo.")}</span>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-rm-follow]"); if (b && window.cpFollow) { window.cpFollow.toggle(b.dataset.rmFollow); drawFollows(); saved(); } });
  $("#follow-add") && $("#follow-add").addEventListener("click", () => { const v = $("#follow-new").value.trim(); if (v.length >= 3 && window.cpFollow && !window.cpFollow.has(v)) { window.cpFollow.toggle(v); $("#follow-new").value = ""; drawFollows(); saved(); } });
  drawFollows();

  /* ---------- countries ---------- */
  function drawWatch() {
    const W = window.cpWatch ? window.cpWatch.get() : [];
    $("#watch-list").innerHTML = W.length ? W.map((n) => `<span class="chip2"><a href="/countries.html#name=${encodeURIComponent(n)}">${esc(n)}</a><button data-rm-watch="${esc(n)}" aria-label="${L("Remove", "Quitar")} ${esc(n)}">✕</button></span>`).join("") : `<span class="muted">${L("None yet.", "Ninguno todavía.")}</span>`;
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-rm-watch]"); if (b && window.cpWatch) { window.cpWatch.toggle(b.dataset.rmWatch); drawWatch(); saved(); } });

  /* ---------- language, look, counting ---------- */
  { const m = document.querySelector(`input[name=mode][value=${window.cpMode || "standard"}]`); if (m) m.checked = true; }
  document.querySelectorAll("input[name=mode]").forEach((i) => i.addEventListener("change", () => { window.cpSetMode(i.value); saved(); }));
  document.querySelector(`input[name=lang][value=${ES ? "es" : "en"}]`).checked = true;
  document.querySelector(`input[name=theme][value=${document.documentElement.dataset.theme === "light" ? "light" : "dark"}]`).checked = true;
  document.querySelectorAll("input[name=lang]").forEach((i) => i.addEventListener("change", () => { try { localStorage.setItem("cp-lang", i.value); } catch (e) {} location.reload(); }));
  document.querySelectorAll("input[name=theme]").forEach((i) => i.addEventListener("change", () => { document.documentElement.dataset.theme = i.value; try { localStorage.setItem("cp-theme", i.value); } catch (e) {} saved(); }));
  try { $("#count").checked = localStorage.getItem("cp-nocount") !== "1"; } catch (e) {}
  $("#count").addEventListener("change", () => { try { localStorage.setItem("cp-nocount", $("#count").checked ? "0" : "1"); } catch (e) {} saved(); });

  /* ---------- move to another device: everything in one code ---------- */
  const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))), dec = (s) => JSON.parse(decodeURIComponent(escape(atob(s.trim()))));
  $("#mv-copy").addEventListener("click", async () => {
    let lang = "en", theme = "dark"; try { lang = localStorage.getItem("cp-lang") || "en"; theme = localStorage.getItem("cp-theme") || "dark"; } catch (e) {}
    const code = "CP1." + enc({ p: P.get(), w: window.cpWatch ? window.cpWatch.get() : [], lang, theme });
    try { await navigator.clipboard.writeText(code); $("#mv-msg").textContent = L("Copied. Paste it on your other device.", "Copiado. Pégalo en tu otro dispositivo."); }
    catch (e) { $("#mv-msg").innerHTML = `<code>${esc(code)}</code>`; }
  });
  $("#mv-paste").addEventListener("click", () => {
    const c = prompt(L("Paste your settings code", "Pega tu código de ajustes")); if (!c) return;
    try { const o = dec(c.replace(/^CP1\./, "")); if (!o || !o.p) throw 0;
      P.set(Object.assign(P.get(), o.p)); try { localStorage.setItem("cp-watch", JSON.stringify(o.w || [])); if (o.lang) localStorage.setItem("cp-lang", o.lang); if (o.theme) localStorage.setItem("cp-theme", o.theme); } catch (e) {}
      location.reload();
    } catch (e) { $("#mv-msg").textContent = L("That code didn't work.", "Ese código no funcionó."); }
  });

  /* ---------- phone alerts (Web Push) ---------- */
  const TOP = { safety: L("Snow emergencies, weather warnings, flood tides", "Emergencias de nieve, avisos del tiempo, mareas altas"), transit: L("MBTA suspensions and big delays", "Suspensiones y grandes retrasos del MBTA"), city: L("New Chelsea meetings and agendas", "Nuevas reuniones y agendas de Chelsea"), mine: L("My streets and words on city pages", "Mis calles y palabras en las páginas de la ciudad"), countries: L("Countries I watch", "Países que sigo"), follow: L("Items I follow at City Hall", "Asuntos que sigo en la Alcaldía"), garden: L("Frost and freeze nights", "Noches de helada") };
  const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const pp = P.get(), on = new Set(pp.alerts || ["safety", "city", "mine", "follow"]);
  $("#al-topics").innerHTML = Object.entries(TOP).map(([k, t]) => `<label><input type="checkbox" value="${k}"${on.has(k) ? " checked" : ""}> <span>${t}</span></label>`).join("");
  const msg = (t) => ($("#al-msg").textContent = t);
  const b64 = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  const topics = () => [...document.querySelectorAll("#al-topics input:checked")].map((i) => i.value);
  const body = (sub) => { const p = P.get(); return { sub: sub.toJSON(), topics: topics(), follows: p.follows || [], words: p.words, streets: p.streets, countries: window.cpWatch ? window.cpWatch.get() : [], lang: ES ? "es" : "en" }; };
  const post = (o) => fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) }).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "HTTP " + r.status); return j; });
  const current = async () => { if (!ok) return null; const reg = await navigator.serviceWorker.ready; return reg.pushManager.getSubscription(); };
  const show = (sub) => { $("#al-on").textContent = sub ? L("Save my choices", "Guardar mis opciones") : L("Turn on alerts", "Activar alertas"); $("#al-test").hidden = $("#al-off").hidden = !sub; };
  if (!ok) { $("#al-on").disabled = true; msg(L("This browser can't receive alerts. On an iPhone, add the site to your Home Screen first.", "Este navegador no puede recibir alertas. En un iPhone, primero añade el sitio a tu pantalla de inicio.")); }
  else current().then(show).catch(() => {});
  $("#al-on").addEventListener("click", async () => {
    try {
      const p = P.get(); p.alerts = topics(); P.set(p);
      if (Notification.permission !== "granted" && (await Notification.requestPermission()) !== "granted") { msg(L("Alerts are blocked for this site in your browser settings.", "Las alertas están bloqueadas para este sitio en tu navegador.")); return; }
      const k = await fetch("/api/push").then((r) => r.json()); if (!k.key) { msg(L("Phone alerts aren't set up on this site yet.", "Las alertas aún no están configuradas en este sitio.")); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.key) }));
      await post(body(sub)); show(sub); msg(L("Alerts are on.", "Alertas activadas.") + " ✓");
    } catch (e) { msg(L("Couldn't turn on alerts: ", "No se pudieron activar: ") + e.message); }
  });
  $("#al-test").addEventListener("click", async () => { try { const s = await current(); await post({ test: s.endpoint }); msg(L("Sent. It should arrive in a few seconds.", "Enviada. Debería llegar en unos segundos.")); } catch (e) { msg(e.message); } });
  $("#al-off").addEventListener("click", async () => { try { const s = await current(); if (s) { await post({ unsubscribe: s.endpoint }); await s.unsubscribe(); } show(null); msg(L("Alerts are off.", "Alertas desactivadas.")); } catch (e) { msg(e.message); } });
  // keep the server's copy of your words, streets and countries current
  document.addEventListener("prefs:change", () => current().then((s) => { if (s) post(body(s)).catch(() => {}); }).catch(() => {}));

  drawStops(); drawWatch();
})();
