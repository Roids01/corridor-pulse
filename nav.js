// One nav bar for every Corridor Pulse page. Edit the links here and every page follows.
(() => {
  const LINKS = [
    ["/", "Live dashboard", /^\/(index\.html)?$/],
    ["/shipping.html", "Global Watch", /^\/shipping(\.html)?$/],
    ["/countries.html", "Countries", /^\/countries(\.html)?$/],
    ["/civic.html", "Civic guide", /^\/civic(\.html)?$/],
    ["/simulator/", "Economy simulator", /^\/simulator\//],
    ["/status.html", "Status", /^\/status(\.html)?$/],
    ["/now.html", "At a glance", /^\/now(\.html)?$/],
    ["https://athousandhouseholds.com", "Play the game", null]
  ];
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
  nav.innerHTML = LINKS.map(([href, label, re]) => {
    const cur = re && re.test(here);
    return `<a href="${href}"${cur ? ' aria-current="page"' : ""}${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`;
  }).join(" ") + ` <button type="button" class="theme-btn"></button>`;
  nav.querySelector(".theme-btn").addEventListener("click", () => setTheme(curTheme() === "light" ? "dark" : "light"));
  setTheme(curTheme());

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
    const names = { "/": "Live dashboard", "/shipping.html": "Global Watch", "/civic.html": "Civic guide" };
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
  let pal = null, palItems = [], palSel = 0, countriesList = null;
  const pageName = (h) => (LINKS.find(([u]) => u === h) || [h, h])[1];
  function palAll() {
    const items = [];
    for (const [href, label] of LINKS) items.push({ t: label, k: "Page", go: href });
    items.push({ t: "Sources and status", k: "Page", go: "/status.html" });
    items.push({ t: "Country rankings", k: "Countries", go: "/countries.html" });
    for (const [page, id, label] of PANELS) items.push({ t: label, k: pageName(page), go: (location.pathname === page || (page === "/" && /^\/(index\.html)?$/.test(location.pathname)) ? "#" : page + "#") + id });
    for (const c of countriesList || []) items.push({ t: c.country, k: "Country · risk " + c.score, go: "/countries.html#name=" + encodeURIComponent(c.country), country: c.country });
    for (const [k, l] of SCEN) items.push({ t: l, k: "Play in the simulator", go: "/simulator/#shock=" + k });
    items.push({ t: curTheme() === "light" ? "Switch to dark" : "Switch to light", k: "Setting", act: () => setTheme(curTheme() === "light" ? "dark" : "light") });
    items.push({ t: "Wall mode for a TV", k: "Setting", go: location.pathname + "?wall" });
    items.push({ t: "Full screen", k: "Setting", act: () => { try { document.documentElement.requestFullscreen(); } catch (e) {} } });
    return items;
  }
  const score = (q, t) => { t = t.toLowerCase(); if (!q) return 1; if (t.startsWith(q)) return 3; if (t.includes(" " + q)) return 2.5; if (t.includes(q)) return 2; let i = 0; for (const ch of t) if (ch === q[i]) i++; return i === q.length ? 1 : 0; };
  function palRender() {
    const q = pal.querySelector("input").value.trim().toLowerCase();
    palItems = palAll().map((x) => ({ ...x, s: score(q, x.t) + (q && score(q, x.k) ? 0.2 : 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, q ? 12 : 10);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    pal.querySelector("ul").innerHTML = palItems.map((x, i) => `<li role="option" aria-selected="${i === palSel}" data-i="${i}"><b>${x.t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))}</b><span>${x.k}</span></li>`).join("") || '<li class="none">Nothing found</li>';
  }
  function palGo(x) {
    if (!x) return; palClose();
    if (x.act) return x.act();
    if (x.country && typeof window.__openCountry === "function") return window.__openCountry(x.country);
    if (x.country && typeof window.__openProfile === "function") return window.__openProfile(x.country);
    if (x.go.startsWith("#")) { const el = document.getElementById(x.go.slice(1)); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    location.href = x.go;
  }
  function palOpen() {
    if (!pal) {
      pal = document.createElement("div"); pal.className = "palette"; pal.setAttribute("role", "dialog"); pal.setAttribute("aria-label", "Search");
      pal.innerHTML = '<div class="pal-box"><input type="search" placeholder="Search pages, panels, countries, scenarios…" aria-label="Search" autocomplete="off"><ul role="listbox"></ul><div class="pal-foot"><span>↑↓ to move · Enter to open · Esc to close</span></div></div>';
      document.body.appendChild(pal);
      const inp = pal.querySelector("input");
      inp.addEventListener("input", () => { palSel = 0; palRender(); });
      inp.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { palSel = Math.min(palItems.length - 1, palSel + 1); palRender(); e.preventDefault(); } else if (e.key === "ArrowUp") { palSel = Math.max(0, palSel - 1); palRender(); e.preventDefault(); } else if (e.key === "Enter") { palGo(palItems[palSel]); e.preventDefault(); } else if (e.key === "Escape") palClose(); });
      pal.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) palGo(palItems[+li.dataset.i]); else if (e.target === pal) palClose(); });
    }
    pal.hidden = false; const inp = pal.querySelector("input"); inp.value = ""; palSel = 0; palRender(); inp.focus();
    if (!countriesList) fetch("/api/world").then((r) => (r.ok ? r.json() : null)).then((j) => { countriesList = (j && j.world && j.world.risk) || []; if (pal && !pal.hidden) palRender(); }).catch(() => { countriesList = []; });
  }
  function palClose() { if (pal) pal.hidden = true; }
  window.__search = palOpen;
  { const b = document.createElement("button"); b.type = "button"; b.className = "search-btn"; b.setAttribute("aria-label", "Search (Ctrl+K)"); b.title = "Search (Ctrl+K)"; b.textContent = "⌕"; b.addEventListener("click", palOpen); nav.insertBefore(b, nav.querySelector(".theme-btn")); }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); pal && !pal.hidden ? palClose() : palOpen(); return; }
    if (e.key === "/" && !e.target.closest("input,select,textarea,[contenteditable]")) { e.preventDefault(); palOpen(); }
  });

  // ---- Keyboard shortcuts ----
  const KEYS = [["1", "/"], ["2", "/shipping.html"], ["3", "/countries.html"], ["4", "/civic.html"], ["5", "/simulator/"], ["6", "/status.html"]];
  let help = null;
  function toggleHelp() {
    if (help) { help.remove(); help = null; return; }
    help = document.createElement("div"); help.className = "kbd-help"; help.setAttribute("role", "dialog"); help.setAttribute("aria-label", "Keyboard shortcuts");
    help.innerHTML = '<b>Keyboard shortcuts</b><dl>' + [["1–6", "Dashboard, Global Watch, Countries, Civic guide, Simulator, Status"], ["W", "Wall mode on or off"], ["F", "Full screen"], ["G", "Globe on Global Watch"], ["T", "Tour on Global Watch"], ["L", "Light or dark"], ["Ctrl+K or /", "Search pages, panels, countries and scenarios"], ["?", "Show or hide this"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") + '</dl><button type="button">Close</button>';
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
})();
