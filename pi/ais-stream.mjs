// Runs on the Raspberry Pi around the clock: stays connected to Open Waters AIS, keeps every ship seen near the
// chokepoints and in Boston Harbor in the last 30 minutes, and posts the picture to Corridor Pulse every minute.
// Setup: see pi/README.md. Settings come from pi/.env (OPENWATERS_TOKEN, INGEST_TOKEN, SITE_URL).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { AIS_URL, AIS_WS_OPTIONS, aisSubscribe, foldAis, summarizeAis, trimTypes, trimInfo } from "../netlify/lib/shipping.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const envFile = join(here, ".env");
if (existsSync(envFile)) for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) { const m = /^\s*([A-Z_]+)\s*=\s*(.*)\s*$/.exec(line); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const KEY = process.env.OPENWATERS_TOKEN, TOKEN = process.env.INGEST_TOKEN, SITE = (process.env.SITE_URL || "https://roidswarroom.netlify.app").replace(/\/+$/, "");
if (!KEY || !TOKEN) { console.error("Set OPENWATERS_TOKEN and INGEST_TOKEN in pi/.env"); process.exit(1); }

const typesFile = join(here, ".ais-types.json");
let types = {}; try { types = JSON.parse(readFileSync(typesFile, "utf8")); } catch (e) {}
let info = {};
const ships = new Map();
let ws = null, backoff = 2000, msgs = 0;

function connect() {
  ws = new WebSocket(AIS_URL, AIS_WS_OPTIONS);
  ws.on("open", () => { ws.send(aisSubscribe(KEY)); console.log(new Date().toISOString(), "connected"); });
  ws.on("message", (data) => { try { const m = JSON.parse(data.toString()); if (m.error) { console.error("ais:", m.error); return; } backoff = 2000; /* only once data flows: a refused token must not reconnect every 2 seconds */ foldAis(m, ships, types, Date.now(), info); msgs++; } catch (e) {} });
  ws.on("close", (code, reason) => { console.log(new Date().toISOString(), `disconnected (${code}${reason && reason.length ? ": " + reason : ""}); retrying in`, backoff / 1000, "s"); setTimeout(connect, backoff); backoff = Math.min(backoff * 2, 120000); });
  ws.on("error", (e) => console.error("socket error:", e.message));
}

async function post() {
  const cut = Date.now() - 30 * 6e4;
  for (const [k, s] of ships) if (s.at < cut) ships.delete(k);
  info = trimInfo(info);
  const { ships: list, boxes } = summarizeAis(ships, types, info);
  // nothing heard: stay quiet, so the site keeps its last picture and Netlify's own sampler takes over
  if (!list.length) { console.log(new Date().toISOString(), "no ships heard, nothing posted"); return; }
  try {
    const r = await fetch(SITE + "/api/ingest", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + TOKEN }, body: JSON.stringify({ kind: "ais", ships: list, boxes }), signal: AbortSignal.timeout(20000) });
    console.log(new Date().toISOString(), "posted", list.length, "ships,", msgs, "messages this minute ->", r.status);
  } catch (e) { console.error("post failed:", e.message); }
  msgs = 0;
  try { writeFileSync(typesFile, JSON.stringify(trimTypes(types))); } catch (e) {}
}

connect();
setInterval(post, 60000);
setTimeout(post, 15000);
