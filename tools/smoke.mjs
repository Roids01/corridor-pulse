// Page checks: open every page at desktop and phone size with recorded data standing in for the APIs, and fail on
// any script error, a page wider than the screen, or a key element that never fills in. Screenshots go to
// smoke-shots/. Run: node tools/smoke.mjs   (needs Playwright with Chromium; CI installs it)
import { createRequire } from "node:module";
import { readFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = new URL("..", import.meta.url).pathname, FIX = join(ROOT, "tests/fixtures"), OUT = join(ROOT, "smoke-shots");
mkdirSync(OUT, { recursive: true });
// API path → recorded answer (longest match first)
const API = [["/api/civicsearch", "csearch"], ["/api/council?body=school", "council-school"], ["/api/council", "council"], ["/api/countries", "countries"], ["/api/country", "country"], ["/api/riskhist", "riskhist"], ["/api/hit", "hit"], ["/api/calendar.ics", "none"], ["/api/export", "export"], ["/api/brief", "brief"], ["/api/civic", "civic"], ["/api/status", "status"], ["/api/world", "world"], ["/api/local", "local"], ["/api/changes", "changes"], ["/api/shipping", "shipping"], ["/api/home", "home"], ["/api/harbor", "harbor"], ["/api/replay", "replay"], ["/api/now", "now"], ["/api/neighborhood", "neighborhood"], ["/api/place", "place"], ["/api/ask", "ask"]];
// pages, and something on each that must have real content once the data arrives
const PAGES = [["/", "#today .td-list li"], ["/shipping.html", "#risklist .rk"], ["/countries.html", "#ct tbody tr[data-iso]"], ["/civic.html", "#minutes li .ag-sum li"], ["/civic.html#votes", ".mx td[title]"], ["/council.html", ".vtab tbody tr"], ["/council.html?m=Todd%20Taylor", ".ally"], ["/council.html?a=Todd%20Taylor&b=Leo%20Robinson", ".tiles .tile"], ["/council.html?month=2026-09", ".vtab tbody tr"], ["/council.html?body=school", ".vtab tbody tr"], ["/civic.html#budget", "#budget-x .bx-lines li"], ["/civic.html#follow", "#follow p, #follow .fl"], ["/civic.html?lang=es", "#agendas li"], ["/status.html", "#groups *"], ["/now.html", "body"], ["/settings.html", "#s-stops"], ["/data.html", "#ds tr"], ["/simulator/teach.html", ".les"], ["/simulator/", "#lobby button"], ["/", "#ask form"], ["/street.html", "#msmap .leaflet-pane"], ["/street.html?at=42.3918,-71.0328", "#msr .panel"], ["/weekly.html", "#sheet h1"], ["/weekly.html?lang=es", "#sheet h1"], ["/civic.html#housing", "#housing .hs-zips tr"], ["/civic.html#env", "#env .fac li"], ["/council.html#orders", "#orders tbody tr"], ["/council.html#elections", "#elections tbody tr"], ["/meeting.html", "#mp-items .mp-it h2"], ["/meeting.html?lang=es", "#mp-items .mp-it h2"], ["/glossary.html", "#gl dt"], ["/civic.html", "abbr.gl"], ["/council.html?m=Leo%20Robinson", ".trend circle"], ["/embed.html?w=meetings", "#w li b"], ["/embed.html?w=votes&lang=es", "#w .tag"], ["/embed.html?w=rent&theme=light", "#w .big"], ["/embed.html?w=orders", "#w .tag"], ["/data.html#embed", "#e-code"], ["/", ".arr-bar button"], ["/shipping.html", ".arr-bar button"], ["/games/", "#grid .box canvas"]];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com)\//;
const TYPES = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json" };
const LOCAL_LIBS = process.env.SMOKE_LIBS; // optional folder with d3/topojson/leaflet when offline
// the recorded data is from early November 2026: pages start the clock there (and it runs normally from then on),
// so date-filtered views such as upcoming meetings don't empty out as the real date moves past the recording
const RECORDED_AT = new Date(process.env.SMOKE_TIME || "2026-11-06T15:00:00Z");

const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ["--no-sandbox"] } : {});
let failed = 0;
for (const [path, must] of PAGES) for (const [name, vp] of [["desk", { width: 1360, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: vp, serviceWorkers: "block" }), pg = await ctx.newPage(), errs = [];
  await pg.clock.install({ time: RECORDED_AT });
  await ctx.addInitScript(() => { try { localStorage.setItem("cp-welcomed", "1"); localStorage.setItem("cp-nocount", "1"); } catch (e) {} });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.host === "local") {
      const api = API.find(([p]) => (u.pathname + u.search).startsWith(p)); if (api) return r.fulfill({ path: join(FIX, api[1] + ".json"), contentType: "application/json" });
      if (u.pathname.startsWith("/api/")) return r.fulfill({ status: 404, body: "" });
      let f = join(ROOT, decodeURIComponent(u.pathname)); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, "index.html");
      return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: TYPES[extname(f)] || "application/octet-stream" }) : r.fulfill({ status: 404, body: "" });
    }
    if (LOCAL_LIBS && /d3@|\/d3\//.test(u.href)) return r.fulfill({ path: join(LOCAL_LIBS, "d3/dist/d3.min.js"), contentType: "application/javascript" });
    if (LOCAL_LIBS && /topojson/.test(u.href)) return r.fulfill({ path: join(LOCAL_LIBS, "topojson/dist/topojson.min.js"), contentType: "application/javascript" });
    if (LOCAL_LIBS && /leaflet/.test(u.href)) return r.fulfill({ path: join(LOCAL_LIBS, "leaflet/dist/leaflet" + (u.pathname.endsWith(".css") ? ".css" : ".js")), contentType: u.pathname.endsWith(".css") ? "text/css" : "application/javascript" });
    if (!LOCAL_LIBS && CDN.test(u.href)) return r.continue();
    return r.abort(); // live feeds (MBTA, NWS, USGS...) are cut off: pages must cope
  });
  await pg.goto("http://local" + path, { waitUntil: "load" }); await pg.waitForTimeout(3500);
  const wide = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const filled = await pg.locator(must).count();
  const file = (path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home") + "-" + name + ".png";
  await pg.screenshot({ path: join(OUT, file), fullPage: true });
  const bad = [...errs.map((e) => "script error: " + e), wide > 2 ? `page is ${wide}px wider than the screen` : null, filled ? null : `nothing in ${must}`].filter(Boolean);
  console.log((bad.length ? "FAIL " : "ok   ") + path + " " + name + (bad.length ? "\n       " + bad.join("\n       ") : ""));
  if (bad.length) failed++;
  await ctx.close();
}
await b.close();
if (failed) { console.log(failed + " page check(s) failed; screenshots in smoke-shots/"); process.exit(1); }
console.log("all pages ok; screenshots in smoke-shots/");
