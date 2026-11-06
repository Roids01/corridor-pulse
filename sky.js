/* Sky over Chelsea, worked out in the browser: sunrise, sunset, twilight and day length (the standard
   sunrise equation, good to a minute or two) and the moon's phase (from its average 29.53-day cycle). */
(function (root) {
  "use strict";
  const RAD = Math.PI / 180, J2000 = 2451545, DAY = 864e5;
  const jd = (ms) => ms / DAY + 2440587.5, fromJd = (j) => (j - 2440587.5) * DAY;
  // sun times for a calendar day ("YYYY-MM-DD") at lat/lon (east positive); altitude in degrees
  function sunTimes(day, lat, lon, alt = -0.833) {
    const n = Math.round(jd(Date.parse(day + "T12:00:00Z")) - J2000 + 0.0008), Js = n - lon / 360;
    const M = (357.5291 + 0.98560028 * Js) % 360, C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
    const L = (M + C + 180 + 102.9372) % 360, Jt = J2000 + Js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
    const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.4397 * RAD));
    const cw = (Math.sin(alt * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
    if (cw > 1 || cw < -1) return { noon: fromJd(Jt), rise: null, set: null, len: cw > 1 ? 0 : DAY };
    const w = Math.acos(cw) / RAD / 360;
    return { noon: fromJd(Jt), rise: fromJd(Jt - w), set: fromJd(Jt + w), len: 2 * w * DAY };
  }
  const SYN = 29.530588853, NEW0 = 2451550.1; // a new moon, 6 January 2000
  const PHASES = [[1.85, "New moon", "🌑"], [5.54, "Waxing crescent", "🌒"], [9.23, "First quarter", "🌓"], [12.92, "Waxing gibbous", "🌔"], [16.61, "Full moon", "🌕"], [20.3, "Waning gibbous", "🌖"], [23.99, "Last quarter", "🌗"], [27.68, "Waning crescent", "🌘"], [99, "New moon", "🌑"]];
  function moon(ms) {
    const age = (((jd(ms) - NEW0) % SYN) + SYN) % SYN, lit = (1 - Math.cos((2 * Math.PI * age) / SYN)) / 2;
    const p = PHASES.find((x) => age < x[0]);
    const nextFull = ms + (((SYN / 2 - age) + SYN) % SYN) * DAY, nextNew = ms + (SYN - age) * DAY;
    return { age, lit, name: p[1], icon: p[2], nextFull, nextNew, waxing: age < SYN / 2 };
  }
  // the date in Boston as YYYY-MM-DD
  const nyDay = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  function sky(ms, lat = 42.3918, lon = -71.0328) {
    const d = nyDay(ms), yd = nyDay(ms - DAY), s = sunTimes(d, lat, lon), y = sunTimes(yd, lat, lon), tw = sunTimes(d, lat, lon, -6);
    const yr = +d.slice(0, 4), sol = Date.parse(yr + "-12-21T12:00:00Z") >= Date.parse(d + "T00:00:00Z") ? yr + "-12-21" : yr + 1 + "-12-21";
    const daysToSolstice = Math.round((Date.parse(sol) - Date.parse(d)) / DAY);
    const winter = sunTimes(sol, lat, lon).len;
    return { day: d, ...s, change: s.len - y.len, dawn: tw.rise, dusk: tw.set, golden: s.set ? s.set - 45 * 6e4 : null, up: s.rise != null && ms > s.rise && ms < s.set, daysToSolstice, winterLen: winter, moon: moon(ms) };
  }
  const api = { sunTimes, moon, sky, nyDay };
  if (typeof module === "object" && module.exports) module.exports = api; else root.cpSky = api;
})(typeof window !== "undefined" ? window : globalThis);
