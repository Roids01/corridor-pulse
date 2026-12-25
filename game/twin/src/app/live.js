// Real buses, right now, beside the simulated ones. Positions come straight
// from the MBTA in the visitor's browser, only while they're on screen.
import { $, h, num, clock, routeChip } from './dom.js';
import { map, state, requestDraw } from '../map.js';
import { worldToScreen } from '../geo.js';
import { FONT } from '../map-style.js';
import { readVehicles, bunched, serviceTime } from './vehicles.js';

const EVERY = 15000; // milliseconds; well under the MBTA's limit without a key
const API = 'https://api-v3.mbta.com/vehicles';
export function setupLive(app, lines) {
  let on = false;
  let timer = 0;
  let rows = [];
  let ask = async (url) => {
    const res = await fetch(url, { headers: { Accept: 'application/vnd.api+json' }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(res.status === 429 ? 'The MBTA is asking for a short break. Trying again soon.' : `The MBTA answered with an error (${res.status}).`);
    return res.json();
  };
  const patterns = app.schedule.patterns;

  // Which way along its route each bus is, from the closest pattern.
  function place(r) {
    r.xy = state.project(r.lon, r.lat);
    let best = Infinity;
    patterns.forEach((p, i) => {
      if (p.route !== r.route || p.dir !== r.dir) return;
      const [along, off] = lines[i].nearest(r.xy);
      if (off < best) { best = off; r.along = along; r.length = lines[i].length; }
    });
    if (best > 150) r.along = null; // off its usual route
    return r;
  }

  const onTimetable = (t) => {
    const n = new Array(app.routes.length).fill(0);
    for (const p of app.data.movie.buses) for (let k = 0; k < p.trips; k++) if (p.dep[k * p.n] <= t && p.dep[k * p.n + p.n - 1] > t) n[p.route]++;
    return n;
  };

  async function refresh() {
    if (!on) return;
    clearTimeout(timer);
    const { t, weekend } = serviceTime();
    app.day.setTime(t);
    try {
      const q = new URLSearchParams({ 'filter[route]': app.routes.map((r) => r.id).join(','), include: 'trip', 'fields[trip]': 'headsign' });
      const found = readVehicles(await ask(`${API}?${q}`), app.routes).map(place);
      if (!on) return;
      rows = found;
      show(t, weekend);
    } catch (err) {
      if (!on) return;
      rows = [];
      // A blocked request and a lost connection look the same from here.
      const reason = err instanceof TypeError || err.name === 'TimeoutError'
        ? 'This copy of the page can\'t reach the MBTA. Live buses work on Corridor Pulse, or wherever you run the twin yourself.' : err.message;
      $('live-panel').replaceChildren(h('p', { id: 'live-error' }, reason));
    }
    requestDraw();
    timer = setTimeout(refresh, EVERY);
  }

  function show(t, weekend) {
    const now = new Array(app.routes.length).fill(0);
    for (const r of rows) now[r.route]++;
    const plan = onTimetable(t);
    const list = app.routes.map((r, i) => ({ r, now: now[i], plan: plan[i] })).filter((x) => x.now || x.plan).sort((a, b) => b.plan - a.plan);
    const total = (k) => list.reduce((n, x) => n + x[k], 0);
    const pairs = bunched(rows);
    const thin = total('now') < total('plan') * 0.7;
    if (!list.length) {
      $('live-panel').replaceChildren(h('p', { id: 'live-lead' }, `Nothing is running on these routes right now, and the weekday timetable has nothing at ${clock(t)} either.`));
      return;
    }
    $('live-panel').replaceChildren(...[
      h('p', {}, h('span', { class: 'key now' }, h('i'), 'Live now'), h('span', { class: 'key' }, h('i'), 'Timetable')),
      h('p', { id: 'live-lead' }, `${num(total('now'))} buses and trains are running on these routes. The weekday timetable has ${num(total('plan'))} at ${clock(t)}.`),
      pairs > 0 && h('p', {}, pairs === 1 ? 'Two buses on one route are running almost together.' : `${pairs} pairs of buses are running almost together.`),
      (weekend || thin) && h('p', { class: 'note' }, weekend ? 'It\'s the weekend, and the simulated side is always a weekday.' : 'That\'s well short of a weekday. The T may be on a holiday or weekend schedule, or running fewer buses.'),
      h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Route'), h('th', { class: 'n' }, 'Live now'), h('th', { class: 'n' }, 'Timetable'))),
        h('tbody', {}, list.map((x) => h('tr', {}, h('th', { scope: 'row' }, routeChip(x.r)), h('td', { class: 'n' }, num(x.now)), h('td', { class: 'n' }, num(x.plan)))))),
      h('p', { class: 'note' }, 'Positions from the MBTA, updated every 15 seconds. The clock follows the real time while this is on.'),
    ].filter(Boolean));
  }

  function set(yes) {
    if (yes === on) return;
    on = yes;
    clearTimeout(timer);
    rows = [];
    $('live-toggle').setAttribute('aria-pressed', on);
    $('live-toggle').textContent = on ? 'Hide live buses' : 'Show live MBTA buses';
    $('live-panel').hidden = !on;
    if (on) {
      app.day.play(false);
      if (app.active !== 'base') app.showRun('base');
      $('live-panel').replaceChildren(h('p', {}, 'Asking the MBTA…'));
      refresh();
    }
    requestDraw();
  }
  $('live-toggle').addEventListener('click', () => set(!on));
  document.addEventListener('visibilitychange', () => { if (on && !document.hidden) refresh(); else clearTimeout(timer); });

  map.over.push((ctx) => {
    if (!on || app.view !== 'day') return;
    const { view, width: w, height: ht } = state;
    const big = view.scale > 0.2;
    ctx.save();
    ctx.font = `800 ${big ? 11 : 9}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const r of rows) {
      const [x, y] = worldToScreen(view, w, ht, ...r.xy);
      if (x < 0 || y < 0 || x > w || y > ht) continue;
      const bw = big ? 32 : 12;
      const bh = big ? 19 : 12;
      if (r.bearing != null) { // which way it's facing
        const a = ((r.bearing - 90) * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * (bw / 2 + 9), y + Math.sin(a) * (bh / 2 + 9));
        ctx.lineTo(x + Math.cos(a + 0.5) * (bw / 2 + 1), y + Math.sin(a + 0.5) * (bh / 2 + 1));
        ctx.lineTo(x + Math.cos(a - 0.5) * (bw / 2 + 1), y + Math.sin(a - 0.5) * (bh / 2 + 1));
        ctx.fillStyle = '#b23a22';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#b23a22';
      ctx.stroke();
      if (big) { ctx.fillStyle = '#10262a'; ctx.fillText(app.routes[r.route].short, x, y + 0.5); }
    }
    ctx.restore();
  });
  map.pickers.unshift((p, metersPerPx, touch) => {
    if (!on || app.view !== 'day') return null;
    const hit = rows.map((r) => [Math.hypot(r.xy[0] - p[0], r.xy[1] - p[1]), r]).sort((a, b) => a[0] - b[0])[0];
    return hit && hit[0] < (touch ? 22 : 14) * metersPerPx ? { kind: 'live', item: hit[1], world: hit[1].xy } : null;
  });
  map.cards.live = (card, r) => {
    card.append(h('h2', {}, routeChip(app.routes[r.route]), r.head ? `to ${r.head}` : 'Live'), h('p', {}, `A real bus, number ${r.id.replace(/^y/, '')}`));
    if (r.room) card.append(h('p', {}, r.room));
  };

  return { set, refresh, get on() { return on; }, get rows() { return rows; }, use(fn) { ask = fn; } };
}
