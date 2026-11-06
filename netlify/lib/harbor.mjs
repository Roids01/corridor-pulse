// Boston Harbor: the named ships in the harbor right now, which part of the harbor they're in, and alerts when a
// tanker comes up the Mystic River (the Everett LNG terminal) or into Chelsea Creek (the fuel terminals).
// The zones are rough boxes: [[south, west], [north, east]].
export const ZONES = [
  { id: "mystic", name: "Mystic River (Everett LNG terminal)", box: [[42.383, -71.078], [42.404, -71.046]] },
  { id: "creek", name: "Chelsea Creek (fuel terminals)", box: [[42.379, -71.046], [42.397, -71.003]] },
  { id: "conley", name: "Conley Terminal (containers)", box: [[42.337, -71.036], [42.352, -71.012]] },
  { id: "inner", name: "Inner Harbor", box: [[42.345, -71.062], [42.379, -71.012]] },
  { id: "outer", name: "Outer Harbor and approaches", box: [[42.28, -71.08], [42.42, -70.88]] }
];
const inBox = (b, lat, lon) => lat >= b[0][0] && lat <= b[1][0] && lon >= b[0][1] && lon <= b[1][1];
export const zoneOf = (lat, lon) => (ZONES.find((z) => inBox(z.box, lat, lon)) || {}).id || null;
const KIND = { tanker: "Tanker", cargo: "Cargo", passenger: "Passenger", other: "Other", unknown: "Unknown" };

export function harborList(ships, now = Date.now()) {
  const out = [];
  for (const s of ships || []) {
    if (s.box !== "boston" && zoneOf(s.lat, s.lon) == null) continue;
    const z = zoneOf(s.lat, s.lon); if (!z) continue;
    out.push({ m: s.m, n: s.n || "", k: s.k || "unknown", kind: KIND[s.k] || "Other", zone: z, lat: s.lat, lon: s.lon, sog: s.sog, moving: s.sog != null && s.sog > 0.7, d: s.d || null, len: s.len || null, eta: s.eta || null });
  }
  const rank = { mystic: 0, creek: 1, conley: 2, inner: 3, outer: 4 }, kr = { tanker: 0, cargo: 1, passenger: 2 };
  out.sort((a, b) => rank[a.zone] - rank[b.zone] || (kr[a.k] ?? 3) - (kr[b.k] ?? 3) || (b.len || 0) - (a.len || 0));
  const byZone = Object.fromEntries(ZONES.map((z) => [z.id, out.filter((s) => s.zone === z.id).length]));
  return { t: new Date(now).toISOString(), ships: out.slice(0, 80), n: out.length, tankers: out.filter((s) => s.k === "tanker").length, cargo: out.filter((s) => s.k === "cargo").length, byZone, zones: ZONES.map(({ id, name }) => ({ id, name })) };
}

// New tankers in the Mystic or Chelsea Creek, and big cargo ships arriving at Conley. A ship is announced once
// per visit: `seen` remembers what was announced for 12 hours.
export function harborEvents(next, seen = {}, now = Date.now()) {
  const t = new Date(now).toISOString(), out = [], keep = {};
  for (const [k, v] of Object.entries(seen || {})) if (now - v < 12 * 36e5) keep[k] = v;
  for (const s of (next && next.ships) || []) {
    let title = null, sev = "warn", detail = "";
    const nm = s.n || "MMSI " + s.m;
    if (s.zone === "mystic" && s.k === "tanker") { title = "Tanker in the Mystic River: " + nm; detail = "Most likely an LNG carrier for the Everett terminal" + (s.d ? "; destination " + s.d : ""); }
    else if (s.zone === "creek" && s.k === "tanker") { title = "Fuel tanker in Chelsea Creek: " + nm; detail = "Delivering to the terminals along the creek" + (s.d ? "; destination " + s.d : ""); sev = "info"; }
    else if (s.zone === "conley" && s.k === "cargo" && (s.len || 0) >= 250) { title = "Large container ship at Conley Terminal: " + nm; detail = (s.len ? s.len + " m long" : "") + (s.d ? "; destination " + s.d : ""); sev = "info"; }
    if (!title) continue;
    const key = s.zone + ":" + s.m;
    if (!keep[key]) out.push({ id: "harbor:" + key + ":" + t.slice(0, 13), t, kind: "harbor", sev, title, detail, link: "/shipping.html#p-harbor" });
    keep[key] = now;
  }
  return { events: out, seen: keep };
}

// Save the harbor list and announce new arrivals. Used by both the Netlify sampler and the Pi's /api/ingest.
export async function updateHarbor(store, ships, now = Date.now()) {
  const { recordChanges } = await import("./notify.mjs");
  const h = harborList(ships, now);
  const prev = await store.get("harbor", { type: "json" });
  const { events, seen } = harborEvents(h, prev && prev.seen, now);
  await store.setJSON("harbor", { ...h, seen });
  await recordChanges(store, "changes-harbor", events);
  return h;
}
