// Checks what a Raspberry Pi (pi/ais-stream.mjs) sends to /api/ingest before it's saved.
export function checkToken(req, token) {
  if (!token || token.length < 16) return false;
  const h = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (h.length !== token.length) return false;
  let d = 0; for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ token.charCodeAt(i);
  return d === 0;
}
const num = (v) => (typeof v === "number" && isFinite(v) ? v : null);
export function cleanAis(body) {
  if (!body || body.kind !== "ais" || !Array.isArray(body.ships)) return null;
  const ships = body.ships.slice(0, 5000).map((s) => ({ m: String(s.m || "").slice(0, 12), lat: num(s.lat), lon: num(s.lon), sog: num(s.sog), cog: num(s.cog), n: String(s.n || "").slice(0, 24), box: s.box ? String(s.box).slice(0, 16) : null, k: String(s.k || "unknown").slice(0, 10), at: num(s.at), ...(s.d ? { d: String(s.d).slice(0, 20) } : {}), ...(num(s.len) ? { len: num(s.len) } : {}), ...(s.eta ? { eta: String(s.eta).slice(0, 11) } : {}) }))
    .filter((s) => s.m && s.lat != null && s.lon != null && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180);
  const boxes = {};
  for (const [k, v] of Object.entries(body.boxes || {}).slice(0, 30)) boxes[String(k).slice(0, 16)] = { seen: num(v.seen) || 0, tanker: num(v.tanker) || 0, cargo: num(v.cargo) || 0, moving: num(v.moving) || 0 };
  return { ships, boxes };
}
