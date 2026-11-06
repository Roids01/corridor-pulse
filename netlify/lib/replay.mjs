// Map replay: one small frame an hour of what Global Watch's map showed (conflict hotspots, disasters, storms,
// military aircraft, live ships), kept per Boston day for two weeks, so any recent day can be played back.
import { nyParts } from "./home.mjs";

const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
export function makeFrame({ world, ais, shipping }, now = Date.now()) {
  const W = world || {};
  const ships = ((ais && ais.ships) || []);
  const step = Math.max(1, Math.ceil(ships.length / 700));
  return {
    t: new Date(now).toISOString(),
    hot: (W.hotspots || []).slice(0, 60).map((h) => ({ name: h.name, lat: r2(h.lat), lon: r2(h.lon), n: h.n, links: [] })),
    dis: (W.disasters || []).filter((d) => d.lat != null).slice(0, 60).map((d) => ({ id: d.id, lat: r2(d.lat), lon: r2(d.lon), level: d.level, kind: d.kind, type: d.type || "", country: d.country || "" })),
    storms: ((shipping && shipping.storms) || []).map((s) => ({ name: s.name, lat: s.lat, lon: s.lon, wind: s.wind || null, src: s.src || "", track: (s.track || []).slice(-8) })),
    mil: ((W.mil && W.mil.ac) || []).slice(0, 400).map((a) => ({ lat: r2(a.lat), lon: r2(a.lon), hdg: a.hdg })),
    ships: ships.filter((_, i) => i % step === 0).map((s) => ({ lat: r2(s.lat), lon: r2(s.lon), k: s.k, sog: s.sog, cog: s.cog, box: s.box })),
    risk: (W.risk || []).slice(0, 8).map((c) => ({ country: c.country, score: c.score }))
  };
}
export const dayKey = (now) => "replay-" + nyParts(now).day;
// One frame per hour: a newer frame from the same hour replaces the older one.
export function addFrame(list, frame) {
  const h = frame.t.slice(0, 13);
  return [...(list || []).filter((f) => f.t.slice(0, 13) !== h), frame].sort((a, b) => (a.t < b.t ? -1 : 1)).slice(-26);
}
export async function saveFrame(store, parts, now = Date.now(), keepDays = 14) {
  const key = dayKey(now);
  const list = (await store.get(key, { type: "json" })) || [];
  if (list.length && list[list.length - 1].t.slice(0, 13) === new Date(now).toISOString().slice(0, 13)) return false;
  await store.setJSON(key, addFrame(list, makeFrame(parts, now)));
  const cut = "replay-" + nyParts(now - keepDays * 864e5).day;
  try { const { blobs } = await store.list({ prefix: "replay-" }); for (const b of blobs || []) if (b.key < cut) await store.delete(b.key); } catch (e) {}
  return true;
}
