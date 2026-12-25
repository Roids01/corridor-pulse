// One nav bar for every Corridor Pulse page. Edit the links here and every page follows.
(() => {
  // Three parts, three front doors: your own dashboard, Chelsea's civic tool for everyone, and the simulator.
  const GROUPS = [
    ["My Pulse", "Mi Pulse", [
      ["/", "Today", "Hoy", /^\/(index\.html)?$/],
      ["/shipping.html", "Global Watch", "Mundo", /^\/shipping(\.html)?$/],
      ["/countries.html", "Countries", "Países", /^\/countries(\.html)?$/],
      ["/now.html", "At a glance", "De un vistazo", /^\/now(\.html)?$/]]],
    ["Chelsea", "Chelsea", [
      ["/civic.html", "Chelsea Civic", "Chelsea Cívico", /^\/(civic(\.html)?|chelsea\/?)$/],
      ["/street.html", "My street", "Mi calle", /^\/street(\.html)?$/],
      ["/council.html", "Council votes", "Votos del concejo", /^\/council(\.html)?$/],
      ["/game/twin/#live", "Live bus map", "Autobuses en vivo", /^\/game\/twin\/?/]]],
    ["A Thousand Households", "Mil Hogares", [
      ["/simulator/", "Simulator", "Simulador", /^\/simulator\/(index\.html)?$/],
      ["/simulator/teach.html", "Lessons", "Lecciones", /^\/simulator\/teach(\.html)?$/],
      ["https://athousandhouseholds.com", "Play", "Jugar", null]]],
    // every game on one shelf, and the two that live on this site
    ["Games", "Juegos", [
      ["/games/", "Arcade", "Arcade", /^\/games\/?(index\.html)?$/],
      ["/games/porch-light/", "Porch Light", "Porch Light", /^\/games\/porch-light\/?/],
      ["/games/harvest/", "Harvest", "Harvest", /^\/games\/harvest\/?/]]]
  ];
  // Language: English or Spanish, remembered per browser (?lang=es or the EN/ES button switches it)
  { const m = /[?&]lang=(en|es)\b/.exec(location.search); if (m) { try { localStorage.setItem("cp-lang", m[1]); } catch (e) {} } }
  const LANG = (() => { try { return localStorage.getItem("cp-lang") || ((navigator.language || "").startsWith("es") && /civic|chelsea/.test(location.pathname) ? "es" : "en"); } catch (e) { return "en"; } })();
  window.cpLang = LANG; document.documentElement.lang = LANG; document.documentElement.dataset.lang = LANG;
  const LINKS = GROUPS.flatMap(([, , ls]) => ls.map(([h, en, es, re]) => [h, LANG === "es" ? es : en, re])).concat([["/settings.html", LANG === "es" ? "Ajustes" : "Settings", /^\/settings(\.html)?$/], ["/status.html", LANG === "es" ? "Estado" : "Status", /^\/status(\.html)?$/], ["/data.html", LANG === "es" ? "Métodos y datos" : "Methods and data", /^\/data(\.html)?$/]]);

  // Three ways to read the site: simple (the essentials, larger), standard (everything), pro (everything, denser,
  // with sources and downloads up front). Remembered per browser; the welcome card asks once.
  const MODES = { simple: ["Simple", "Sencilla"], standard: ["Standard", "Estándar"], pro: ["Pro", "Pro"] };
  let MODE = "standard"; try { MODE = localStorage.getItem("cp-mode") || "standard"; } catch (e) {}
  if (!MODES[MODE]) MODE = "standard";
  document.documentElement.dataset.mode = MODE; window.cpMode = MODE;
  window.cpSetMode = (m) => { try { localStorage.setItem("cp-mode", m); } catch (e) {} document.documentElement.dataset.mode = m; window.cpMode = m; document.dispatchEvent(new Event("mode:change")); };

  // Your settings, shared by every page and kept in this browser: stops, streets, watch words, district
  window.cpPrefs = {
    get() { try { return Object.assign({ stops: [], streets: [], words: [], district: "", follows: [] }, JSON.parse(localStorage.getItem("cp-prefs") || "{}")); } catch (e) { return { stops: [], streets: [], words: [], district: "" }; } },
    set(p) { try { localStorage.setItem("cp-prefs", JSON.stringify(p)); } catch (e) {} document.dispatchEvent(new Event("prefs:change")); }
  };

  // Items you follow at City Hall (a phrase like "rent stabilization petition"), and the matching rule the server uses
  { const STOP = new Set("a an and the of for to on in at by with from about this that order resolution item city chelsea council councillor vote voted motion petition approve approved accept".split(" "));
    const words = (t) => [...new Set(String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(\w)-(\w)/g, "$1$2").replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w.length >= 3 && !STOP.has(w)))];
    window.cpFollowMatch = (phrase, text) => { const P = words(phrase); if (!P.length) return false; const T = new Set(words(text)); const hit = P.filter((w) => T.has(w) || [...T].some((x) => x.length > 4 && w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))).length; return hit >= Math.max(1, Math.ceil(P.length * 0.6)); };
    // a short phrase to follow, from a long agenda line: its first five meaningful words
    window.cpFollowKey = (t) => { const keep = String(t || "").replace(/\([^)]*\)/g, " ").split(/\s+/).filter((w) => { const k = w.toLowerCase().replace(/[^a-z0-9áéíóúñ-]/g, ""); return k.length >= 3 && !STOP.has(k); }); return keep.slice(0, 5).join(" ").replace(/[,.;:]+$/, ""); };
    window.cpFollow = {
      get() { return (window.cpPrefs.get().follows || []); },
      has(f) { return this.get().some((x) => x.toLowerCase() === String(f).toLowerCase()); },
      toggle(f) { f = String(f).trim().slice(0, 100); const p = window.cpPrefs.get(), L = p.follows || [], i = L.findIndex((x) => x.toLowerCase() === f.toLowerCase()); if (i >= 0) L.splice(i, 1); else L.unshift(f); p.follows = L.slice(0, 20); window.cpPrefs.set(p); return i < 0; }
    };
    // any element with data-follow="phrase" is a follow button
    const label = (on) => (LANG === "es" ? (on ? "★ Siguiendo" : "☆ Seguir") : (on ? "★ Following" : "☆ Follow"));
    // (only touch a button when it changes: writing the same text again is a mutation, which would wake the observer below forever)
    const paint = () => document.querySelectorAll("[data-follow]").forEach((b) => { const on = window.cpFollow.has(b.dataset.follow), t = label(on); if (b.textContent !== t) b.textContent = t; if (b.getAttribute("aria-pressed") !== String(on)) b.setAttribute("aria-pressed", on); if (!b.classList.contains("follow-btn")) b.classList.add("follow-btn"); });
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-follow]"); if (!b) return; e.preventDefault(); e.stopPropagation(); window.cpFollow.toggle(b.dataset.follow); paint(); document.dispatchEvent(new Event("follow:change")); });
    window.cpPaintFollows = paint; new MutationObserver(() => { clearTimeout(window.__fpt); window.__fpt = setTimeout(paint, 50); }).observe(document.documentElement, { childList: true, subtree: true }); }

  // Private usage counts: which page, which panels get looked at. No cookies, no IDs, no addresses; one
  // anonymous count per page view and per panel seen, so the site can drop what nobody uses.
  { let off = false; try { off = localStorage.getItem("cp-nocount") === "1" || navigator.doNotTrack === "1"; } catch (e) {}
    if (!off && location.hostname !== "localhost" && !/[?&]wall\b/.test(location.search)) {
      const page = location.pathname.replace(/index\.html$/, "") || "/", seen = new Set();
      // one beacon per page view, sent when the page is hidden or closed: the view plus every panel that was on screen
      let sent = false; const send = () => { if (sent) return; sent = true; try { const b = JSON.stringify({ p: page, e: ["view", ...[...seen].slice(0, 40).map((id) => "panel:" + id)] }); navigator.sendBeacon ? navigator.sendBeacon("/api/hit", b) : fetch("/api/hit", { method: "POST", body: b, keepalive: true }); } catch (e) {} };
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") send(); }); window.addEventListener("pagehide", send);

      if ("IntersectionObserver" in window) window.addEventListener("load", () => { const io = new IntersectionObserver((es) => { for (const x of es) if (x.isIntersecting && x.target.id) seen.add(x.target.id); }, { threshold: 0.5 });
        document.querySelectorAll("section.panel[id], .lv-card[id], .card[id]").forEach((el) => io.observe(el)); }); } }
  // the same closing line on every page: what this is, and where to check on it
  const foot = document.querySelector("footer.foot");
  if (foot && !foot.querySelector(".foot-site")) {
    const d = document.createElement("div"); d.className = "foot-site";
    d.innerHTML = '<b>Corridor Pulse</b> · a live command center for Chelsea, Boston and the world, built from public data. Figures can lag their sources and headlines are unverified. <a href="/status.html">Sources and status</a> · <a href="https://athousandhouseholds.com" target="_blank" rel="noopener">A Thousand Households</a>';
    foot.appendChild(d);
  }
  // Your own screens: open any page once with ?view=<VIEW_TOKEN> to see private layers (ACLED) in this browser;
  // ?view=off forgets it. The token comes out of the address bar right away.
  { const m = /[?&]view=([^&#]+)/.exec(location.search);
    if (m) { try { if (m[1] === "off") localStorage.removeItem("cp-view"); else localStorage.setItem("cp-view", decodeURIComponent(m[1])); } catch (e) {}
      history.replaceState(null, "", location.pathname + location.search.replace(/[?&]view=[^&#]+/, "").replace(/^&/, "?") + location.hash); } }

  // Light or dark: remembered per browser (the inline line in each page's <head> applies it before paint)
  const setTheme = (t) => { document.documentElement.dataset.theme = t; try { localStorage.setItem("cp-theme", t); } catch (e) {} const b = document.querySelector(".theme-btn"); if (b) { b.textContent = t === "light" ? "☾" : "☀"; b.setAttribute("aria-label", t === "light" ? "Switch to dark" : "Switch to light"); } document.dispatchEvent(new Event("theme:change")); };
  const curTheme = () => document.documentElement.dataset.theme === "light" ? "light" : "dark";

  // Installable and usable offline: the service worker keeps the pages and the last good data
  if ("serviceWorker" in navigator && location.protocol === "https:") window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  const offline = () => { let b = document.querySelector(".offline-bar"); if (navigator.onLine) { if (b) b.remove(); return; } if (!b) { b = document.createElement("div"); b.className = "offline-bar"; b.textContent = "Offline · showing the last data this device saw"; document.body.prepend(b); } };
  window.addEventListener("online", offline); window.addEventListener("offline", offline); offline();

  // Your watchlist of countries, shared by every page (kept in this browser)
  window.cpWatch = {
    get() { try { return JSON.parse(localStorage.getItem("cp-watch") || "[]"); } catch (e) { return []; } },
    has(n) { return this.get().includes(n); },
    toggle(n) { const w = this.get(), i = w.indexOf(n); if (i >= 0) w.splice(i, 1); else w.push(n); try { localStorage.setItem("cp-watch", JSON.stringify(w.slice(0, 30))); } catch (e) {} document.dispatchEvent(new Event("watch:change")); return i < 0; }
  };

  const nav = document.querySelector("nav.nav");
  if (!nav) return;
  const here = location.pathname;
  const link = ([href, en, es, re]) => { const cur = re && re.test(here);
    return `<a href="${href}"${cur ? ' aria-current="page"' : ""}${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${LANG === "es" ? es : en}</a>`; };
  nav.innerHTML = GROUPS.map(([gen, ges, ls]) => `<span class="ng${ls.some((l) => l[3] && l[3].test(here)) ? " on" : ""}"><span class="ngl">${LANG === "es" ? ges : gen}</span>${ls.map(link).join("")}</span>`).join("")
    + `<span class="ng tools"><a href="/settings.html" class="icon" title="${LANG === "es" ? "Ajustes" : "Settings"}" aria-label="${LANG === "es" ? "Ajustes" : "Settings"}"${/^\/settings/.test(here) ? ' aria-current="page"' : ""}>⚙</a><button type="button" class="lang-btn" lang="${LANG === "es" ? "en" : "es"}" title="${LANG === "es" ? "English" : "Español"}">${LANG === "es" ? "EN" : "ES"}</button><button type="button" class="theme-btn"></button></span>`;
  // on a phone the bar scrolls sideways: start it at the page you're on
  requestAnimationFrame(() => { const c = nav.querySelector(".ng.on") || nav.querySelector("[aria-current]"); if (c && nav.scrollWidth > nav.clientWidth + 4) nav.scrollLeft = Math.max(0, c.offsetLeft - nav.offsetLeft - 12); });
  nav.querySelector(".lang-btn").addEventListener("click", () => { try { localStorage.setItem("cp-lang", LANG === "es" ? "en" : "es"); } catch (e) {} location.reload(); });
  nav.querySelector(".theme-btn").addEventListener("click", () => setTheme(curTheme() === "light" ? "dark" : "light"));
  setTheme(curTheme());

  { const ES = LANG === "es", T = (en, es) => (ES ? es : en), main = document.querySelector("main"), isWallPage = /[?&]wall\b/.test(location.search);
    const asked = (() => { try { return !!localStorage.getItem("cp-mode") || localStorage.getItem("cp-welcomed") === "1"; } catch (e) { return true; } })();
    // first visit: who's this for? one tap sets the view and points to the right front door
    if (!asked && main && !isWallPage && /^\/(index\.html|shipping\.html|civic\.html|countries\.html|chelsea)?$/.test(here)) {
      const w = document.createElement("section"); w.className = "welcome"; w.setAttribute("aria-label", T("Welcome", "Bienvenida"));
      const opts = [["simple", T("I live around here", "Vivo por aquí"), T("The essentials, in plain words: weather, the T, snow, city meetings.", "Lo esencial en palabras sencillas: clima, el T, nieve, reuniones de la ciudad."), "/civic.html"],
        ["pro", T("For work or research", "Para trabajo o investigación"), T("Every panel, denser, with sources, methods and downloads.", "Todos los paneles, más compactos, con fuentes, métodos y descargas."), null],
        ["standard", T("Teaching or learning", "Para enseñar o aprender"), T("Everything, plus lessons and how each number is made.", "Todo, más lecciones y cómo se calcula cada número."), "/simulator/teach.html"]];
      w.innerHTML = `<div class="wl-h"><b>${T("Welcome to Corridor Pulse.", "Bienvenido a Corridor Pulse.")}</b> ${T("What brings you here? This sets how much each page shows; change it any time at the bottom of the page.", "¿Qué te trae por aquí? Esto define cuánto muestra cada página; cámbialo cuando quieras al final de la página.")}</div>
        <div class="wl-o">${opts.map(([m, t, d, go]) => `<button type="button" data-welcome="${m}"${go ? ` data-go="${go}"` : ""}><b>${t}</b><span>${d}</span></button>`).join("")}</div>
        <button type="button" class="wl-x" data-welcome="standard" aria-label="${T("Show everything and close", "Mostrar todo y cerrar")}">${T("Just show me everything", "Muéstrame todo")} ✕</button>`;
      main.insertAdjacentElement("afterbegin", w);
      w.addEventListener("click", (e) => { const b = e.target.closest("[data-welcome]"); if (!b) return; try { localStorage.setItem("cp-welcomed", "1"); } catch (x) {}
        window.cpSetMode(b.dataset.welcome);
        const go = b.dataset.go, onIt = go && here.startsWith(go.replace(/\.html$/, ""));
        w.innerHTML = `<div class="wl-h">${T("Done:", "Listo:")} <b>${MODES[b.dataset.welcome][ES ? 1 : 0]}</b> ${T("view. Your stops, streets and words to watch are in", "Tus paradas, calles y palabras están en")} <a href="/settings.html">${T("Settings", "Ajustes")}</a>.${go && !onIt ? ` <a href="${go}">${go.includes("teach") ? T("See the lessons", "Ver las lecciones") : T("Open Chelsea Civic", "Abrir Chelsea Cívico")} →</a>` : ""}</div>`;
        setTimeout(() => w.remove(), 9000); });
    }
    // simple view: say what's hidden and how to see it
    const more = () => {
      let bar = document.querySelector(".more-bar"); const n = document.querySelectorAll('[data-tier="more"].panel, [data-tier="more"].lv-card').length;
      if (window.cpMode !== "simple" || !n || !main) { if (bar) bar.remove(); return; }
      if (!bar) { bar = document.createElement("div"); bar.className = "more-bar"; main.appendChild(bar); }
      bar.innerHTML = `<span>${T("Simple view", "Vista sencilla")}: ${n} ${T(n === 1 ? "more panel hidden" : "more panels hidden", n === 1 ? "panel más oculto" : "paneles más ocultos")}.</span> <button type="button" data-mode-set="standard">${T("Show everything", "Mostrar todo")}</button>`;
    };
    // the view switch, at the foot of every page
    const sw = () => {
      const f = document.querySelector("footer.foot"); if (!f) return; let d = f.querySelector(".foot-mode");
      if (!d) { d = document.createElement("div"); d.className = "foot-mode"; f.insertAdjacentElement("afterbegin", d); }
      d.innerHTML = `<span>${T("View", "Vista")}:</span>` + Object.entries(MODES).map(([k, n]) => `<button type="button" data-mode-set="${k}" aria-pressed="${window.cpMode === k}">${n[ES ? 1 : 0]}</button>`).join("") + ` <a href="/data.html">${T("Methods & data", "Métodos y datos")}</a>`;
    };
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-mode-set]"); if (!b) return; window.cpSetMode(b.dataset.modeSet); try { localStorage.setItem("cp-welcomed", "1"); } catch (x) {} });
    document.addEventListener("mode:change", () => { more(); sw(); window.dispatchEvent(new Event("resize")); });
    more(); sw();
  }

  // The morning brief and weekly digest panel (home page and Global Watch)
  const panel = document.getElementById("p-brief");
  if (panel) {
    let B = null, which = "day";
    try { which = localStorage.getItem("cp-brief") || "day"; } catch (e) {}
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const render = () => {
      const day = B && B.brief && B.brief.text ? B.brief : null, week = B && B.digest && B.digest.text ? B.digest : null;
      if (!day && !week) { panel.hidden = true; return; }
      if (which === "week" && !week) which = "day"; if (which === "day" && !day) which = "week";
      const x = which === "week" ? week : day;
      panel.hidden = false;
      panel.querySelectorAll("[data-brief]").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.brief === which); b.disabled = b.dataset.brief === "week" ? !week : !day; });
      document.getElementById("brief-h").textContent = which === "week" ? "Your week" : "Morning brief";
      document.getElementById("brief-text").innerHTML = x.text.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join("");
      document.getElementById("u-brief").textContent = new Date(x.t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: which === "week" ? "short" : undefined, day: which === "week" ? "numeric" : undefined, hour: "numeric", minute: "2-digit" }) + (x.model ? " · written by Claude from this site's data" : " · from this site's data");
    };
    panel.addEventListener("click", (e) => { const b = e.target.closest("[data-brief]"); if (!b || b.disabled) return; which = b.dataset.brief; try { localStorage.setItem("cp-brief", which); } catch (err) {} render(); });
    const load = () => fetch("/api/brief").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((j) => { if (j) { B = j; render(); } });
    load(); setInterval(load, 30 * 6e4);
  }

  // ---- Wall mode (?wall): full-screen rotation for a TV or the Pi ----
  const PAGES = [["/", 75], ["/shipping.html", 150], ["/countries.html", 45], ["/civic.html", 45]];
  const isWall = /[?&]wall\b/.test(location.search);
  const pageIx = PAGES.findIndex(([p]) => (p === "/" ? /^\/(index\.html)?$/.test(location.pathname) : location.pathname === p));
  function leaveWall() { location.href = location.pathname + location.hash; }
  if (isWall) {
    document.documentElement.classList.add("wall");
    const dwell = (PAGES[pageIx] || PAGES[0])[1] * 1000, next = PAGES[((pageIx < 0 ? 0 : pageIx) + 1) % PAGES.length][0];
    const t0 = Date.now();
    const tag = document.createElement("div"); tag.className = "wall-tag"; document.body.appendChild(tag);
    const names = { "/": "Live dashboard", "/shipping.html": "Global Watch", "/countries.html": "Countries", "/civic.html": "Chelsea Civic" };
    setInterval(() => { const left = Math.max(0, Math.round((dwell - (Date.now() - t0)) / 1000)); tag.textContent = `Wall mode · ${names[next]} in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} · Esc to leave`; }, 1000);
    // walk down the page section by section, then move on
    const secs = [...document.querySelectorAll("main > section:not([hidden]), main > .live, main > .glance")].filter((x) => x.offsetHeight > 0);
    if (secs.length > 1 && pageIx !== 1) { let i = 0; const step = Math.max(8000, (dwell - 4000) / secs.length); setInterval(() => { i = (i + 1) % secs.length; secs[i].scrollIntoView({ behavior: "smooth", block: "start" }); }, step); }
    setTimeout(() => { location.href = next + "?wall"; }, dwell);
    // reload stale data at least every few minutes on a screen that never sleeps
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" || e.key === "w" || e.key === "W") leaveWall(); });
  }

  // ---- Search everything (Ctrl+K, / or the ⌕ button): pages, panels, countries, scenarios and settings ----
  const PANELS = [
    ["/", "p-brief", "Morning brief"], ["/", "p-changes", "What changed"], ["/", "p-transit", "Commute boards and MBTA alerts"], ["/", "p-weather", "Weather and air"], ["/", "p-commute", "Door to door: trip time vs usual"],
    ["/", "p-winter", "Snow emergencies and street work"], ["/", "p-garden", "Garden and frost"], ["/", "p-grid", "Power grid"], ["/", "p-local", "Corridor map: tide, bikes, planes, 311"], ["/", "p-conflict", "Conflict reporting"], ["/", "p-hazards", "Earthquakes, natural events, space weather"], ["/", "p-trends", "Trends"],
    ["/shipping.html", "p-map", "World map and sea lanes"], ["/shipping.html", "p-risk", "Country risk scores"], ["/shipping.html", "p-hotspots", "Conflict hotspots"], ["/shipping.html", "p-disasters", "Disaster alerts"], ["/shipping.html", "p-outages", "Internet outages"],
    ["/shipping.html", "p-mil", "Military aircraft"], ["/shipping.html", "p-advisories", "Travel advisories"], ["/shipping.html", "p-markets", "Markets"], ["/shipping.html", "p-cyber", "Exploited vulnerabilities (CISA)"], ["/shipping.html", "p-ledger", "Chokepoint ledger"],
    ["/shipping.html", "p-prices", "Oil, heating oil and gas prices"], ["/shipping.html", "p-harbor", "Boston Harbor ships"], ["/shipping.html", "p-incidents", "Incidents at sea"], ["/shipping.html", "p-weather", "Storms and Panama water"], ["/shipping.html", "p-acled", "ACLED verified events"],
    ["/civic.html", "coming-up", "Upcoming Chelsea meetings and legislators"], ["/civic.html", "who", "Who decides what in Chelsea"], ["/civic.html", "budget", "How the city budget works"], ["/civic.html", "cpa", "Community Preservation"], ["/civic.html", "meetings", "Your rights at public meetings"], ["/civic.html", "records", "Getting public records"], ["/civic.html", "access", "Access and the ADA"]];
  const SCEN = [["redsea", "Red Sea closed"], ["warrisk", "A wider war abroad"], ["coldsnap", "Cold snap and a gas squeeze"], ["lng", "Everett LNG offline"], ["portstrike", "Port strike"], ["flood", "100-year coastal flood"], ["storm", "Nor’easter"]];
  let pal = null, palItems = [], palSel = 0, countriesList = null, councilList = null;
  const pageName = (h) => (LINKS.find(([u]) => u === h) || [h, h])[1];
  function palAll() {
    const items = [];
    for (const [href, label] of LINKS) items.push({ t: label, k: "Page", go: href });
    items.push({ t: "Sources and status", k: "Page", go: "/status.html" });
    items.push({ t: "Country rankings", k: "Countries", go: "/countries.html" });
    for (const [page, id, label] of PANELS) items.push({ t: label, k: pageName(page), go: (location.pathname === page || (page === "/" && /^\/(index\.html)?$/.test(location.pathname)) ? "#" : page + "#") + id });
    for (const [h, l] of [["/meeting.html", "Meeting prep: the next council agenda"], ["/weekly.html", "The weekly sheet (printable)"], ["/glossary.html", "Civic glossary"]]) items.push({ t: l, k: "Page", go: h });
    for (const m of councilList || []) items.push({ t: m.name, k: "Councillor" + (m.seat ? " · " + m.seat : "") + " · votes and report", go: "/council.html?m=" + encodeURIComponent(m.name) });
    for (const c of countriesList || []) items.push({ t: c.country, k: "Country · risk " + c.score, go: "/countries.html#name=" + encodeURIComponent(c.country), country: c.country });
    for (const [k, l] of SCEN) items.push({ t: l, k: "Play in the simulator", go: "/simulator/#shock=" + k });
    items.push({ t: curTheme() === "light" ? "Switch to dark" : "Switch to light", k: "Setting", act: () => setTheme(curTheme() === "light" ? "dark" : "light") });
    items.push({ t: "Wall mode for a TV", k: "Setting", go: location.pathname + "?wall" });
    items.push({ t: "Full screen", k: "Setting", act: () => { try { document.documentElement.requestFullscreen(); } catch (e) {} } });
    return items;
  }
  const score = (q, t) => { t = t.toLowerCase(); if (!q) return 1; if (t.startsWith(q)) return 3; if (t.includes(" " + q)) return 2.5; if (t.includes(q)) return 2; let i = 0; for (const ch of t) if (ch === q[i]) i++; return i === q.length ? 1 : 0; };
  const palEsc = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  function palRender() {
    const q = pal.querySelector("input").value.trim().toLowerCase();
    palItems = palAll().map((x) => ({ ...x, s: score(q, x.t) + (q && score(q, x.k) ? 0.2 : 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, q ? 12 : 10);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    pal.querySelector("ul").innerHTML = palItems.map((x, i) => `<li role="option" aria-selected="${i === palSel}" data-i="${i}"><b>${palEsc(x.t)}</b><span>${palEsc(x.k)}</span></li>`).join("") || '<li class="none">Nothing found</li>';
  }
  function palGo(x) {
    if (!x) return; palClose();
    if (x.act) return x.act();
    if (x.country && typeof window.__openCountry === "function") return window.__openCountry(x.country);
    if (x.country && typeof window.__openProfile === "function") return window.__openProfile(x.country);
    if (x.go.startsWith("#")) { const el = document.getElementById(x.go.slice(1)); if (el && el.classList.contains("arr-off")) { location.hash = x.go; return; } if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    location.href = x.go;
  }
  function palOpen() {
    if (!pal) {
      pal = document.createElement("div"); pal.className = "palette"; pal.setAttribute("role", "dialog"); pal.setAttribute("aria-label", "Search");
      pal.innerHTML = '<div class="pal-box"><input type="search" placeholder="Search pages, panels, councillors, countries…" aria-label="Search" autocomplete="off"><ul role="listbox"></ul><div class="pal-foot"><span>↑↓ to move · Enter to open · Esc to close</span></div></div>';
      document.body.appendChild(pal);
      const inp = pal.querySelector("input");
      inp.addEventListener("input", () => { palSel = 0; palRender(); });
      inp.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { palSel = Math.min(palItems.length - 1, palSel + 1); palRender(); e.preventDefault(); } else if (e.key === "ArrowUp") { palSel = Math.max(0, palSel - 1); palRender(); e.preventDefault(); } else if (e.key === "Enter") { palGo(palItems[palSel]); e.preventDefault(); } else if (e.key === "Escape") palClose(); });
      pal.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) palGo(palItems[+li.dataset.i]); else if (e.target === pal) palClose(); });
    }
    pal.hidden = false; const inp = pal.querySelector("input"); inp.value = ""; palSel = 0; palRender(); inp.focus();
    if (!councilList) { councilList = []; fetch("/api/council").then((r) => (r.ok ? r.json() : null)).then((j) => { councilList = ((j && j.members) || []).filter((m) => m && m.name).map((m) => ({ name: String(m.name), seat: m.seat ? String(m.seat) : "" })); if (pal && !pal.hidden) palRender(); }).catch(() => {}); }
    if (!countriesList) fetch("/api/world").then((r) => (r.ok ? r.json() : null)).then((j) => { countriesList = (j && j.world && j.world.risk) || []; if (pal && !pal.hidden) palRender(); }).catch(() => { countriesList = []; });
  }
  function palClose() { if (pal) pal.hidden = true; }
  window.__search = palOpen;
  { const b = document.createElement("button"); b.type = "button"; b.className = "search-btn"; b.setAttribute("aria-label", "Search (Ctrl+K)"); b.title = "Search (Ctrl+K)"; b.textContent = "⌕"; b.addEventListener("click", palOpen); const tb = nav.querySelector(".theme-btn"); tb.parentNode.insertBefore(b, tb); }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); pal && !pal.hidden ? palClose() : palOpen(); return; }
    if (e.key === "/" && !e.target.closest("input,select,textarea,[contenteditable]")) { e.preventDefault(); palOpen(); }
  });

  // ---- Keyboard shortcuts ----
  const KEYS = [["1", "/"], ["2", "/shipping.html"], ["3", "/countries.html"], ["4", "/civic.html"], ["5", "/simulator/"], ["6", "/status.html"], ["7", "/settings.html"]];
  let help = null;
  function toggleHelp() {
    if (help) { help.remove(); help = null; return; }
    help = document.createElement("div"); help.className = "kbd-help"; help.setAttribute("role", "dialog"); help.setAttribute("aria-label", "Keyboard shortcuts");
    help.innerHTML = '<b>Keyboard shortcuts</b><dl>' + [["1–7", "Today, Global Watch, Countries, Chelsea Civic, Simulator, Status, Settings"], ["W", "Wall mode on or off"], ["F", "Full screen"], ["G", "Globe on Global Watch"], ["T", "Tour on Global Watch"], ["L", "Light or dark"], ["Ctrl+K or /", "Search pages, panels, countries and scenarios"], ["?", "Show or hide this"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") + '</dl><button type="button">Close</button>';
    help.querySelector("button").addEventListener("click", toggleHelp);
    document.body.appendChild(help);
  }
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,select,textarea,[contenteditable]")) return;
    const k = KEYS.find(([key]) => key === e.key); if (k && !isWall) { location.href = k[1]; return; }
    if (e.key === "?") toggleHelp();
    if (e.key === "Escape" && help) toggleHelp();
    if ((e.key === "w" || e.key === "W") && !isWall) location.href = location.pathname + "?wall";
    if (e.key === "f" || e.key === "F") { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (err) {} }
    if (e.key === "g" || e.key === "G") { const b = document.getElementById("globe"); if (b) b.click(); }
    if (e.key === "t" || e.key === "T") { const b = document.getElementById("tour"); if (b) b.click(); }
    if (e.key === "l" || e.key === "L") setTheme(curTheme() === "light" ? "dark" : "light");
  });
  // a hint in the footer
  if (foot && !foot.querySelector(".foot-keys")) { const d = document.createElement("div"); d.className = "foot-keys"; d.innerHTML = 'Press <kbd>?</kbd> for keyboard shortcuts · <a href="?wall">Wall mode</a> for a TV or Raspberry Pi'; foot.appendChild(d); }
  // read aloud: any button with data-speak="<selector>" reads that element (or data-say text) in the page's language
  (() => {
    const SS = window.speechSynthesis, PL = () => document.documentElement.dataset.lang || LANG; window.cpCanSpeak = !!SS;
    let on = null;
    const stop = () => { try { SS.cancel(); } catch (e) {} if (on) { on.setAttribute("aria-pressed", "false"); on.classList.remove("on"); } on = null; };
    window.cpSpeak = (text, lang, btn) => {
      if (!SS) return; stop(); const lg = lang === "es" ? "es" : "en", vs = SS.getVoices(), v = vs.find((x) => x.lang && x.lang.toLowerCase().startsWith(lg === "es" ? "es-us" : "en-us")) || vs.find((x) => x.lang && x.lang.toLowerCase().startsWith(lg));
      // long text in one utterance cuts off in some browsers, so queue it a sentence or two at a time
      const parts = String(text).replace(/\s+/g, " ").replace(/[↗☆★✉📅🔊]/gu, "").match(/[^.!?;:]+[.!?;:]*\s*/g) || [];
      const chunks = []; for (const p of parts) { if (chunks.length && (chunks[chunks.length - 1] + p).length < 220) chunks[chunks.length - 1] += p; else chunks.push(p); }
      if (btn) { on = btn; btn.setAttribute("aria-pressed", "true"); btn.classList.add("on"); }
      chunks.forEach((c, i) => { const u = new SpeechSynthesisUtterance(c.trim()); u.lang = lg === "es" ? "es-US" : "en-US"; if (v) u.voice = v; u.rate = 0.97; if (i === chunks.length - 1) u.onend = () => { if (on === btn) stop(); }; SS.speak(u); });
    };
    window.cpSpeakBtn = (sel, label) => (SS ? `<button type="button" class="spk" data-speak="${sel}" aria-pressed="false" title="${PL() === "es" ? "Escuchar" : "Listen"}">🔊 ${label || (PL() === "es" ? "Escuchar" : "Listen")}</button>` : "");
    document.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-speak]"); if (!b || !SS) return; e.preventDefault();
      if (on === b) { stop(); return; }
      const tgt = b.dataset.say ? null : b.dataset.speak ? (b.dataset.speak.startsWith("^") ? b.closest(b.dataset.speak.slice(1)) : document.querySelector(b.dataset.speak)) : null;
      let txt = b.dataset.say || "";
      if (!txt && tgt) { const c = tgt.cloneNode(true); c.querySelectorAll("button, .spk, .tryit, [data-follow], script, style, svg, .gl-pop, .noread").forEach((y) => y.remove());
        c.querySelectorAll("li, p, h1, h2, h3, h4, tr, dt, dd").forEach((y) => { if (!/[.!?:]\s*$/.test(y.textContent)) y.appendChild(document.createTextNode(". ")); else y.appendChild(document.createTextNode(" ")); });
        txt = c.textContent; }
      if (txt.trim()) window.cpSpeak(txt, b.dataset.lang || document.documentElement.dataset.lang || LANG, b);
    });
    if (SS) { try { SS.getVoices(); SS.onvoiceschanged = () => {}; } catch (e) {} window.addEventListener("pagehide", stop); }
  })();
})();
