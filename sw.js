// Corridor Pulse offline support. Everything is fetched fresh when there's a connection; the last good copy
// of each page, script and data answer is kept for when there isn't.
// Bump VERSION when the list of pages changes.
const VERSION = "cp-v13";
const SHELL = ["/", "/index.html", "/now.html", "/shipping.html", "/civic.html", "/status.html", "/countries.html", "/countries.js", "/countries.css", "/styles.css", "/shipping.css", "/nav.js", "/arrange.js", "/games/", "/config.js", "/app.js", "/corridor.js", "/home.js", "/sky.js", "/today.js", "/civic.js", "/settings.html", "/settings.js", "/meta.js", "/data.html", "/council.html", "/council.js", "/shipping.js", "/street.html", "/street.js", "/weekly.html", "/weekly.js", "/ask.js", "/meeting.html", "/meeting.js", "/glossary.html", "/glossary.js", "/glossary-page.js", "/manifest.webmanifest", "/icon-192.png", "/data/countries-110m.json"];
const NO_CACHE = ["/api/ingest", "/api/telegram", "/api/acled", "/api/hit", "/api/export", "/api/ask", "/api/place"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== VERSION + "-api").map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || NO_CACHE.some((p) => url.pathname.startsWith(p))) return;
  if (url.pathname.startsWith("/api/")) {
    // network first; on failure, the last good answer
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION + "-api").then((x) => x.put(req, c)); } return r; }).catch(() => caches.match(req).then((m) => m || new Response(JSON.stringify({ offline: true }), { status: 503, headers: { "Content-Type": "application/json" } }))));
    return;
  }
  // pages and assets: fresh when online, the saved copy when offline
  e.respondWith(fetch(req).then((r) => { if (r.ok && r.type === "basic") { const c = r.clone(); caches.open(VERSION).then((x) => x.put(req, c)); } return r; })
    .catch(() => caches.match(req, { ignoreSearch: req.mode === "navigate" }).then((m) => m || (req.mode === "navigate" ? caches.match("/now.html") : Response.error()))));
});

// Phone alerts (Web Push): show what the server sends; a tap opens the page it points to.
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: e.data ? e.data.text() : "Corridor Pulse" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Corridor Pulse", { body: d.body || "", tag: d.tag || undefined, icon: "/icon-192.png", badge: "/icon-192.png", data: { url: d.url || "/" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "/", self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => { for (const w of ws) if (w.url === url && "focus" in w) return w.focus(); return clients.openWindow(url); }));
});
