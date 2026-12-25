// Reads the MBTA's live vehicle list. No page code, so the tests can run it.
const BUNCHED = 250; // meters between two buses going the same way
const ROOM = { MANY_SEATS_AVAILABLE: 'Seats free', FEW_SEATS_AVAILABLE: 'Few seats left', STANDING_ROOM_ONLY: 'Standing room only', CRUSHED_STANDING_ROOM_ONLY: 'Packed', FULL: 'Full', NOT_ACCEPTING_PASSENGERS: 'Not taking riders' };

// The MBTA's answer -> plain rows. Vehicles without a position or a route we
// know are left out.
export function readVehicles(json, routes) {
  const heads = new Map((json.included || []).filter((x) => x.type === 'trip').map((t) => [t.id, t.attributes?.headsign || '']));
  const known = new Map(routes.map((r, i) => [r.id, i]));
  const out = [];
  for (const v of json.data || []) {
    const a = v.attributes || {};
    const route = known.get(v.relationships?.route?.data?.id);
    if (route === undefined || !Number.isFinite(a.latitude) || !Number.isFinite(a.longitude)) continue;
    out.push({ id: String(v.id), route, dir: a.direction_id === 1 ? 1 : 0, lon: a.longitude, lat: a.latitude, bearing: Number.isFinite(a.bearing) ? a.bearing : null, room: ROOM[a.occupancy_status] || '', head: heads.get(v.relationships?.trip?.data?.id) || '', updated: a.updated_at || '' });
  }
  return out;
}

// Pairs of buses on one route, going one way, almost on top of each other.
// Buses waiting at the end of the line don't count.
export function bunched(rows) {
  let pairs = 0;
  const groups = new Map();
  for (const r of rows) {
    if (r.along == null || r.along < 300 || r.along > r.length - 300) continue;
    const key = `${r.route}/${r.dir}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r.along);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a - b);
    for (let i = 1; i < list.length; i++) if (list[i] - list[i - 1] < BUNCHED) pairs++;
  }
  return pairs;
}

// Seconds since the service day began (it runs past midnight) in Boston.
export function serviceTime(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23', weekday: 'short' }).formatToParts(date).map((x) => [x.type, x.value]));
  const t = Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
  return { t: t < 3 * 3600 ? t + 86400 : t, weekend: p.weekday === 'Sat' || p.weekday === 'Sun' };
}
