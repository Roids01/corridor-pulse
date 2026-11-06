// A small "right now" summary of Chelsea for games and other tools (Porch Light, Triple-Decker Harvest,
// A Thousand Households): the weather, the season, daylight, the tide, the T, snow and prices.
import { nyParts } from "./home.mjs";

const SEASON = (m) => (m === 12 || m <= 2 ? "winter" : m <= 5 ? "spring" : m <= 8 ? "summer" : "fall");
// A plain weather word a game can switch on.
export function weatherWord(code, f) {
  const c = +code;
  if ([95, 96, 99].includes(c)) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(c)) return "snow";
  if ([66, 67].includes(c) || ([61, 63, 65, 80, 81, 82, 51, 53, 55].includes(c) && f != null && f <= 33)) return "ice";
  if ([61, 63, 65, 80, 81, 82, 51, 53, 55].includes(c)) return "rain";
  if ([45, 48].includes(c)) return "fog";
  if (c === 3) return "cloudy";
  if (c === 2) return "partly cloudy";
  return "clear";
}
export function buildNow({ home, local, latest, shipping, harbor }, now = Date.now()) {
  const p = nyParts(now), month = +p.day.slice(5, 7);
  const G = (home && home.garden) || {}, N = G.now || null;
  const tide = local && local.tide;
  const ships = harbor || null;
  const pr = (shipping && shipping.prices) || {};
  const snowActive = !!(home && home.winter && Object.values(home.winter.places || {}).some((x) => x && x.active));
  return {
    t: new Date(now).toISOString(), place: "Chelsea, MA",
    clock: { date: p.day, weekday: p.wd, minutes: p.min, hour: Math.floor(p.min / 60), weekend: p.weekend, season: SEASON(month), month },
    daylight: G.sunrise ? { sunrise: G.sunrise, sunset: G.sunset, isDay: N ? N.day : null } : null,
    weather: N ? { f: N.f, feels: N.feels, sky: N.sky, word: weatherWord(N.code, N.f), wind: N.wind, raining: N.rain > 0, humidity: N.rh } : null,
    forecast: (G.days || []).slice(0, 3).map((d) => ({ date: d.d, hi: d.hi, lo: d.lo, rain: d.rain, snow: d.snow })),
    frostTonight: G.tonightLevel || null, soilF: G.soil ?? null, growingDegreeDays: G.season ? G.season.gdd : null,
    alerts: (latest && latest.nws) || [],
    snowEmergency: snowActive,
    tide: tide ? { ft: tide.ft, trend: tide.trend, flood: tide.flood || null, nextHigh: tide.nextHigh || null } : null,
    transit: latest && latest.transit ? { alertsToday: latest.transit.today, disrupted: !!latest.transit.severe } : null,
    commute: home && home.commute && home.commute.work ? { minutes: home.commute.work.min, usual: home.commute.usualWork } : null,
    air: latest && latest.aqi != null ? { aqi: latest.aqi } : null,
    harbor: ships ? { ships: ships.n, tankers: ships.tankers, lngInMystic: (ships.ships || []).some((s) => s.zone === "mystic" && s.k === "tanker") } : null,
    prices: { brent: pr.brent ? Math.round(pr.brent.value * 100) / 100 : null, heatingOil: pr.heat ? Math.round(pr.heat.value * 100) / 100 : null, naturalGas: pr.gas ? Math.round(pr.gas.value * 100) / 100 : null },
    grid: home && home.grid ? { mw: home.grid.total, cleanPct: home.grid.cleanPct, oilPct: home.grid.oilPct } : null
  };
}
