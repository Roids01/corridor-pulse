// The What if tab: change something, run the same day again with the same
// people, and see what moved.
import { $, h, num, pct, money, signed, bars, routeChip } from './dom.js';
import { map, requestDraw, flyTo, state } from '../map.js';
import { withPlan } from './cityplan.js';

const SLOWER = ['#f0c4b5', '#e08a70', '#c8452b'];
const FASTER = ['#b9dcd2', '#63b39d', '#0f8f6f'];
const SAME = '#dedfd9';

export function setupWhatIf(app) {
  const { assumptions: A } = app.data;
  const today = { bus: A.fares.bus, rapid: A.fares.rapid };
  let on = false;
  let shade = 'minutes';
  let busy = false;
  const { sites } = app.data.places;
  $('site').append(...sites.map((s) => h('option', { value: s.id }, s.name)));
  const place = (id) => {
    const s = sites.find((x) => x.id === id) || sites[0];
    const [x, y] = state.project(...s.position);
    return { x, y, tract: app.tracts.indexOf(s.tract), site: s.id };
  };

  function read() {
    const streets = ['street-washington', 'street-everett'].map($).filter((x) => x.checked).map((x) => x.value);
    const mine = {
      streetLanes: streets.length ? { streets, hours: $('lane-rush').checked ? 'rush' : 'all' } : null,
      moreBuses: Number($('more').value) > 0 ? { routes: ['104', '111', '112', '114', '116', '743'], extra: Number($('more').value) / 100 } : null,
      newHomes: Number($('homes').value) > 0 ? [{ ...place($('site').value), homes: Number($('homes').value), affordable: 0 }] : null,
      busLane: { cut: Number($('lane').value) / 100, routes: [...document.querySelectorAll('#lane-routes input:checked')].map((x) => x.value) },
      tobinClosed: $('tobin').checked,
      busFare: Number($('fare-bus').value),
      rapidFare: Number($('fare-rapid').value),
      rent: Number($('rent').value) / 100,
    };
    return withPlan(mine, app.cityPlan?.plan, place);
  }
  const isChange = (c) => (c.busLane.cut > 0 && c.busLane.routes.length > 0) || c.tobinClosed || c.busFare !== today.bus || c.rapidFare !== today.rapid || c.rent > 0
    || !!(c.streetLanes || c.moreBuses || c.newHomes?.length || c.lostLanes?.length || c.stateLane || c.freeRoutes?.length);

  function labels() {
    const c = read();
    $('lane-out').textContent = c.busLane.cut ? `${pct(c.busLane.cut)} faster` : 'None';
    const fare = (v, now) => (v === now ? `$${v.toFixed(2)}, as now` : v === 0 ? 'Free' : `$${v.toFixed(2)}`);
    $('fare-bus-out').textContent = fare(c.busFare, today.bus);
    $('fare-rapid-out').textContent = fare(c.rapidFare, today.rapid);
    $('more-out').textContent = Number($('more').value) ? `${$('more').value}% more` : 'None';
    $('homes-out').textContent = Number($('homes').value) ? num(Number($('homes').value)) : 'None';
    $('rent-out').textContent = c.rent ? `Up ${pct(c.rent)}` : 'None';
    $('run').disabled = busy || !isChange(c);
  }
  $('change').addEventListener('input', labels);
  $('change').addEventListener('submit', (e) => {
    e.preventDefault();
    runNow();
  });
  function runNow() {
    labels();
    if ($('run').disabled) return 0;
    busy = true;
    labels();
    $('run').textContent = 'Running…';
    $('run-progress').hidden = false;
    app.runChange(read());
    return app.runs.id;
  }
  $('clear').addEventListener('click', () => {
    $('change').reset();
    // With a plan from City Hall, starting over means going back to the plan.
    if (!app.cityPlan?.plan || !runNow()) clear();
  });
  function clear() {
    labels();
    $('result').replaceChildren();
    map.shade = null;
    app.clearChange();
    requestDraw();
  }

  function done(ok = true) {
    busy = false;
    $('run').textContent = 'Run the day';
    $('run-progress').hidden = true;
    labels();
    if (!ok) return;
    shade = read().rent > 0 ? 'moved' : 'minutes';
    showResult();
    if (!on) return;
    $('finding').scrollIntoView({ block: 'start' });
    flyTo({ ...state.home });
  }

  // One plain sentence on the biggest thing that happened.
  function headline(d, c) {
    const minutes = d.after.transitMinutes - d.before.transitMinutes;
    const riders = d.after.transitTrips / d.before.transitTrips - 1;
    const parts = [];
    if (Math.abs(minutes) >= 0.3) parts.push(`the average bus or train trip takes ${Math.abs(minutes).toFixed(1)} minutes ${minutes > 0 ? 'longer' : 'less'}`);
    if (Math.abs(riders) >= 0.005) parts.push(`${num(Math.abs(d.after.transitTrips - d.before.transitTrips))} ${riders > 0 ? 'more' : 'fewer'} trips go by bus or train`);
    if (d.rent) parts.unshift(`about ${num(d.rent.moved)} renting households move out`);
    const homes = d.added ? `${num(d.added.homes)} new homes bring ${num(d.added.people)} people. ` : '';
    if (!parts.length) return homes ? `${homes}Everyone else's day barely changes.` : 'This change barely shows up in a day.';
    const s = parts.slice(0, 2).join(', and ');
    return `${homes}${s[0].toUpperCase()}${s.slice(1)}.`;
  }

  const tractChange = (g) => (g.trips ? (g.after - g.before) / g.trips : 0);

  function color(v, max) {
    if (Math.abs(v) < max * 0.08 || (shade === 'minutes' && Math.abs(v) < 0.25)) return SAME; // too small to mean much
    const list = v > 0 ? SLOWER : FASTER;
    return list[Math.min(2, Math.floor((Math.abs(v) / max) * 3))];
  }

  function paint(d) {
    if (shade === 'moved' && !d.rent) shade = 'minutes';
    const v = d.byTract.map((g) => (shade === 'moved' ? g.moved / g.households : tractChange(g)));
    const max = Math.max(...v.map(Math.abs), shade === 'moved' ? 0.01 : 1.5);
    map.shade = { key: `change-${app.runs.id}-${shade}`, colors: new Map(d.byTract.map((g, i) => [g.label, color(v[i], max)])) };
    requestDraw();
    return { v, max };
  }

  const row = (label, a, b, fmt, note) => h('tr', {}, h('th', { scope: 'row' }, label), h('td', { class: 'n' }, fmt(a)), h('td', { class: 'n' }, h('strong', {}, fmt(b))), h('td', { class: 'n' }, note));
  const change = (a, b) => (a ? `${signed(((b - a) / a) * 100, 0)}%` : b ? 'new' : '0%');

  function showResult() {
    const run = app.runs.change;
    if (!run) return;
    const { result: d, change: c } = run;
    const box = $('result');
    const { v, max } = paint(d);
    const order = d.byTract.map((g, i) => ({ g, value: v[i] })).sort((a, b) => b.value - a.value);
    const tractText = (x) => (shade === 'moved' ? pct(x, 1) : `${signed(x)} min`);
    const routes = app.routes.map((r, i) => ({ r, a: d.before.boardings[i], b: d.after.boardings[i] })).filter((x) => x.a > 100 || x.b > 100)
      .sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a)).slice(0, 6);
    const worse = d.after.transitMinutes - d.before.transitMinutes >= 0.3 || d.rent;
    box.replaceChildren(...[
      h('h2', { class: worse ? 'finding worse' : 'finding', id: 'finding' }, headline(d, c)),
      h('div', { class: 'go' }, h('button', { type: 'button', id: 'watch', onclick: () => { app.showRun('change'); app.go('day'); app.day.play(true); } }, 'Watch this day')),
      h('table', { class: 'compare' },
        h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', { class: 'n' }, 'Now'), h('th', { class: 'n' }, 'What if'), h('th', { class: 'n' }, 'Change'))),
        h('tbody', {},
          row('Average bus or train trip', d.before.transitMinutes, d.after.transitMinutes, (x) => `${x.toFixed(1)} min`, signed(d.after.transitMinutes - d.before.transitMinutes)),
          row('Average trip, any way', d.before.allMinutes, d.after.allMinutes, (x) => `${x.toFixed(1)} min`, signed(d.after.allMinutes - d.before.allMinutes)),
          row('Trips by bus or train', d.before.transitTrips, d.after.transitTrips, num, change(d.before.transitTrips, d.after.transitTrips)),
          row('Ride time spent in a crowd', d.before.crowdedShare, d.after.crowdedShare, (x) => pct(x, 1), ''),
          row('Times a full bus passed a rider', d.before.turnedAway, d.after.turnedAway, num, ''),
          d.rent && row('Renters paying over 30% of income', d.rent.over30[0], d.rent.over30[1], num, ''),
          d.rent && row('Renters paying over half of income', d.rent.over50[0], d.rent.over50[1], num, ''),
        )),
      h('p', {}, `${num(d.slower)} residents have trips at least 5 minutes longer, and ${num(d.faster)} have trips at least 5 minutes shorter.`),
      h('h3', {}, shade === 'moved' ? 'Households moving out, by tract' : 'Minutes added per trip, by tract'),
      d.rent && h('div', { class: 'segmented' },
        h('button', { type: 'button', 'aria-pressed': shade === 'minutes', onclick: () => { shade = 'minutes'; showResult(); } }, 'Trip time'),
        h('button', { type: 'button', 'aria-pressed': shade === 'moved', onclick: () => { shade = 'moved'; showResult(); } }, 'Moving out')),
      bars(order.map(({ g, value }) => ({ label: `Tract ${app.tractLabel(g.label)}`, value, text: tractText(value), color: color(value, max) })), { max }),
      h('h3', {}, 'By household income'),
      h('table', {},
        h('thead', {}, h('tr', {}, h('th', {}, 'Income'), h('th', { class: 'n' }, 'Minutes a trip'), h('th', { class: 'n' }, 'Transit riders'), d.rent && h('th', { class: 'n' }, 'Moved out'))),
        h('tbody', {}, d.byIncome.map((g) => h('tr', {}, h('th', { scope: 'row' }, g.label), h('td', { class: 'n' }, signed(tractChange(g))), h('td', { class: 'n' }, change(g.busBefore, g.busAfter)),
          d.rent && h('td', { class: 'n' }, `${num(g.moved)}`))))),
      h('h3', {}, 'Riders by route'),
      h('table', {}, h('tbody', {}, routes.map(({ r, a, b }) => h('tr', {}, h('th', { scope: 'row' }, routeChip(r)), h('td', { class: 'n' }, num(a)), h('td', { class: 'n' }, h('strong', {}, num(b))), h('td', { class: 'n' }, change(a, b)))))),
      h('h3', {}, 'What this assumes'),
      h('ul', { class: 'plain' }, assumptionsFor(c, d).map((t) => h('li', {}, t))),
    ].filter(Boolean));
  }

  function assumptionsFor(c, d) {
    const S = A.scenario;
    const out = ['The same people make the same trips. They can switch how they travel, but not where they go or when.'];
    if (c.streetLanes) out.push(`Buses run ${pct(S.laneSaves)} faster on streets with a new lane${c.streetLanes.hours === 'rush' ? ', from 6 to 10 AM and 3 to 7 PM' : ''}. That's a guess you can change in config/model.json.`);
    if (c.lostLanes?.length) out.push(`Without its lane, Broadway slows buses by ${pct(S.lostLaneCosts)}.`);
    if (c.stateLane) out.push(`The state highway lane speeds up the 111 over the Tobin by ${pct(S.stateLaneSaves)}.`);
    if (c.moreBuses?.extra > 0) out.push('Extra trips run halfway between the ones on today\'s timetable.');
    if (c.moreBuses?.extra < 0) out.push(`Cut trips are taken evenly through the day, ${pct(-c.moreBuses.extra)} of them.`);
    if (c.freeRoutes) out.push(`The ${c.freeRoutes.join(', ')} is free for anyone whose trip it covers.`);
    if (d.added) out.push('New households are modeled on Chelsea renters who could afford the rent, with the same kinds of trips. Their trips are left out of the averages above.');
    if (c.busLane.cut) out.push('The time saved applies between stops inside Chelsea. The number of buses stays the same, and lost car lanes don\'t slow drivers.');
    if (c.tobinClosed) out.push(`The 111 goes around, adding ${S.tobinDetourMinutes} minutes each way with the same buses, so it runs fewer trips. Drivers who used the bridge lose ${S.tobinCarMinutes} minutes on top of the longer route. Those two numbers are guesses you can edit in config/model.json.`);
    if (c.busFare !== today.bus || c.rapidFare !== today.rapid) out.push('Fares count at 80% of the posted price, since many riders have passes or reduced fares. Lower incomes react more. Nobody makes extra trips because the bus is cheaper.');
    if (c.rent) out.push(`${num(d.rent.renters - d.rent.raised)} renting households look income-restricted and keep their rent. A household may move once rent passes ${pct(S.moveAtBurden)} of income, with up to a ${pct(S.moveChance)} chance. That chance is a guess, not a forecast. People who can afford the new rent move in. Rent shares in the table count the same renters before anyone moves.`);
    return out;
  }

  labels();
  return {
    enter() { on = true; if (app.runs.change) showResult(); },
    leave() { on = false; map.shade = null; requestDraw(); },
    refresh() {}, done, runNow, clear, get busy() { return busy; }, progress(part) { $('run-bar').style.width = `${Math.round(part * 100)}%`; },
    get visible() { return on; },
  };
}
