// One nav bar for every Corridor Pulse page. Edit the links here and every page follows.
(() => {
  const LINKS = [
    ["/", "Live dashboard", /^\/(index\.html)?$/],
    ["/shipping.html", "Global Watch", /^\/shipping(\.html)?$/],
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
  const PAGES = [["/", 75], ["/shipping.html", 150], ["/civic.html", 45]];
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

  // ---- Keyboard shortcuts ----
  const KEYS = [["1", "/"], ["2", "/shipping.html"], ["3", "/civic.html"], ["4", "/simulator/"], ["5", "/status.html"]];
  let help = null;
  function toggleHelp() {
    if (help) { help.remove(); help = null; return; }
    help = document.createElement("div"); help.className = "kbd-help"; help.setAttribute("role", "dialog"); help.setAttribute("aria-label", "Keyboard shortcuts");
    help.innerHTML = '<b>Keyboard shortcuts</b><dl>' + [["1–5", "Dashboard, Global Watch, Civic guide, Simulator, Status"], ["W", "Wall mode on or off"], ["F", "Full screen"], ["G", "Globe on Global Watch"], ["T", "Tour on Global Watch"], ["L", "Light or dark"], ["?", "Show or hide this"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") + '</dl><button type="button">Close</button>';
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
