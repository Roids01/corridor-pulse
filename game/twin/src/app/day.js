// The Day tab: play, pause and scrub the weekday, see who is on the move, and
// how each route is doing.
import { $, h, num, clock, routeChip } from './dom.js';
import { WAY_COLORS } from './traffic.js';
import { map, requestDraw, state } from '../map.js';

const SERIES = [['foot', 'On foot or bike'], ['transit', 'By bus or train'], ['car', 'By car']];

export function setupDay(app) {
  const { traffic } = app;
  let playing = false;
  let last = 0;
  let speed = 240;
  let frame = 0;
  const slider = $('when');
  const [MIN, MAX] = [Number(slider.min), Number(slider.max)];

  function setTime(t) {
    const to = Math.min(MAX, Math.max(MIN, t));
    traffic.setTime(to);
    slider.value = to;
    slider.setAttribute('aria-valuetext', clock(to));
    $('time').textContent = clock(to);
    const head = $('flow').querySelector('.playhead');
    if (head) head.style.left = `${((to - MIN) / (MAX - MIN)) * 100}%`;
    showNow(to);
  }

  function tick(now) {
    if (!playing) return;
    const step = Math.min(0.1, (now - last) / 1000) * speed;
    last = now;
    const t = traffic.time + step;
    if (t >= MAX) { setTime(MAX); play(false); return; }
    setTime(t);
    frame = requestAnimationFrame(tick);
  }

  function play(yes) {
    if (yes && traffic.time >= MAX) setTime(MIN);
    playing = yes;
    $('play').textContent = yes ? 'Pause' : 'Play';
    $('play').setAttribute('aria-label', yes ? 'Pause the day' : 'Play the day');
    cancelAnimationFrame(frame);
    if (yes) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }

  // Playing or scrubbing leaves the real clock behind.
  $('play').addEventListener('click', () => { app.live?.set(false); play(!playing); });
  slider.addEventListener('input', () => { app.live?.set(false); setTime(Number(slider.value)); });
  $('speed').addEventListener('change', (e) => { speed = Number(e.target.value); });
  $('show-base').addEventListener('click', () => app.showRun('base'));
  $('show-change').addEventListener('click', () => app.showRun('change'));

  // ---- Right now ----
  let shownAt = -1;
  function showNow(t) {
    const m = app.run().movie.moving;
    const i = Math.min(m.car.length - 1, Math.max(0, Math.round((t - m.start) / m.step)));
    if (i === shownAt) return;
    shownAt = i;
    $('now').replaceChildren(...SERIES.map(([k, label]) => h('li', {},
      h('span', { class: 'dot', style: { background: WAY_COLORS[k] } }), h('strong', {}, num(m[k][i])), ` ${label.toLowerCase()}`)));
  }

  // ---- People on the move through the day, stacked ----
  function drawFlow() {
    const m = app.run().movie.moving;
    const base = app.data.movie.moving;
    const total = (x, i) => x.car[i] + x.transit[i] + x.foot[i];
    let top = 0;
    for (const x of [m, base]) for (let i = 0; i < x.car.length; i++) top = Math.max(top, total(x, i));
    const W = 720;
    const H = 120;
    const n = m.car.length;
    const x = (i) => (i / (n - 1)) * W;
    const y = (v) => H - (v / top) * (H - 6);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const below = new Float64Array(n);
    for (const [k] of SERIES) {
      const upper = below.map((b, i) => b + m[k][i]);
      const d = `M${Array.from(upper, (v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('L')}L${Array.from(below, (v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse().join('L')}Z`;
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', WAY_COLORS[k]);
      path.setAttribute('stroke', 'var(--panel)');
      path.setAttribute('stroke-width', '1.5');
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      svg.append(path);
      below.set(upper);
    }
    const hours = [6, 9, 12, 15, 18, 21, 24].map((hr) => h('span', { style: { left: `${((hr * 3600 - MIN) / (MAX - MIN)) * 100}%` } }, `${hr % 12 || 12}${hr % 24 < 12 ? 'a' : 'p'}`));
    $('flow').replaceChildren(h('span', { class: 'flow-top' }, `People on the move, up to ${num(top)} at once`), svg, h('span', { class: 'playhead' }), h('div', { class: 'hours' }, hours));
  }

  // ---- Routes ----
  function drawRoutes() {
    const { summary } = app.run();
    const before = app.data.summary;
    const changed = app.active === 'change';
    const rows = app.routes.map((r, i) => ({ r, i, riders: summary.boardings[i] })).filter((x) => x.riders > 100 || before.boardings[x.i] > 100)
      .sort((a, b) => before.boardings[b.i] - before.boardings[a.i]);
    $('routes').replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, 'Route'), h('th', { class: 'n' }, 'Riders'), h('th', { class: 'n' }, changed ? 'Normal day' : 'MBTA count'), h('th', { class: 'n' }, 'Trips'))),
      h('tbody', {}, rows.map(({ r, i, riders }) => {
        const real = app.data.ridership.routes[r.id];
        const count = real ? num(real.weeks.reduce((a, b) => a + b, 0) / real.weeks.length) : 'none';
        return h('tr', {}, h('th', { scope: 'row' }, routeChip(r)), h('td', { class: 'n' }, num(riders)),
          h('td', { class: 'n' }, changed ? num(before.boardings[i]) : count), h('td', { class: 'n' }, num(summary.trips[i])));
      })),
    ), h('p', { class: 'note' }, changed
      ? 'Riders on a normal day are shown for comparison.'
      : `MBTA counts are weekday averages for ${app.data.ridership.period}. Riders with no tie to Chelsea are filled in to match them. Routes without a count show only riders who live or work here.`));
  }

  map.cards.bus = (card, b) => {
    const share = b.load / b.cap.seats;
    card.append(h('h2', {}, routeChip(b.route), `to ${b.head}`),
      h('p', {}, `${num(b.load)} riders, ${b.cap.seats} seats`),
      h('p', {}, b.load > b.cap.crowded ? 'Crowded: people are packed in the aisle' : share > 1 ? 'Some people are standing' : 'Seats free'),
      h('p', {}, `Next stop: ${app.data.stopNames[b.next]}, ${clock(b.due)}`));
  };

  return {
    enter() { traffic.show(true); setTime(traffic.time); },
    leave() { play(false); app.live?.set(false); traffic.show(false); },
    refresh() { shownAt = -1; traffic.setMovie(app.run().movie); drawFlow(); drawRoutes(); setTime(traffic.time); requestDraw(); },
    play, setTime,
    get playing() { return playing; },
    state,
  };
}
