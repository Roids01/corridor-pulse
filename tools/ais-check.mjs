// How well does Open Waters AIS cover our boxes? Run it on any computer: node tools/ais-check.mjs
//   1. Asks for the ships now known in each box and counts them by source (no token needed). aisstream.io shut down
//      on December 31, 2026, so ships that only it supplied are counted apart: "without aisstream" is what stays.
//   2. With OPENWATERS_TOKEN set, also listens to the live stream for 30 seconds, the way the Netlify collector does.
import WebSocket from "ws";
import { BOXES, AIS_USER_AGENT, sampleAis } from "../netlify/lib/shipping.mjs";

const rows = {}, sources = {};
for (const { id, box: [[s, w], [n, e]] } of BOXES) {
  try {
    const r = await fetch(`https://ais.openwaters.io/v1/vessels?bbox=${s},${w},${n},${e}`, { headers: { "User-Agent": AIS_USER_AGENT }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) { rows[id] = { ships: "HTTP " + r.status }; continue; }
    const list = (await r.json()).features || [], from = list.map((f) => String((f.properties || {}).source || "unknown"));
    for (const x of from) sources[x] = (sources[x] || 0) + 1;
    rows[id] = { ships: list.length, "without aisstream": from.filter((x) => !/aisstream/i.test(x)).length };
  } catch (err) { rows[id] = { ships: "failed: " + ((err.cause && err.cause.message) || err.message) }; }
}
console.log("Ships known now, by box:"); console.table(rows);
console.log("By source:", sources);

const token = process.env.OPENWATERS_TOKEN;
if (!token) console.log("Set OPENWATERS_TOKEN to try the live stream too.");
else {
  console.log("Listening to the live stream for 30 seconds...");
  const r = await sampleAis(WebSocket, token, 30000);
  console.log(r.error ? "Problem: " + r.error : `OK: ${r.ships.length} ships`); console.table(r.boxes);
  if (r.error) process.exitCode = 1;
}
