// The Residents tab: shade the tracts by one measure at a time, and tap a
// building to meet the made-up households in it.
import { $, h, num, pct, money, bars } from './dom.js';
import { map, state, setHover, requestDraw, flyTo, viewFor } from '../map.js';
import { bboxOf } from '../spatial.js';
import { inRing, ringArea } from './shapes.js';

export const RAMP = ['#d8ebe6', '#a6d0ca', '#6aaeaa', '#2f8488', '#0b5359'];
const SCHOOL = ['', 'preschool', 'kindergarten', 'grade school', 'middle school', 'high school', 'college'];

const share = (list, test) => list.filter(test).length / Math.max(1, list.length);
const median = (list) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : 0; };
const renters = (hh) => hh.filter((x) => x.tenure === 1);

export const MEASURES = [
  { id: 'income', label: 'Median household income', of: (hh) => median(hh.map((x) => x.income)), text: (v) => money(Math.round(v / 1000) * 1000) },
  { id: 'nocar', label: 'Homes without a car', of: (hh) => share(hh, (x) => x.cars === 0), text: pct },
  { id: 'renters', label: 'Homes that are rented', of: (hh) => share(hh, (x) => x.tenure === 1), text: pct },
  { id: 'burden', label: 'Renters paying over 30% of income', of: (hh) => share(renters(hh), (x) => x.burden > 0.3), text: pct },
  { id: 'kids', label: 'People under 18', of: (hh) => share(hh.flatMap((x) => x.people), (p) => p[0] < 18), text: pct },
  { id: 'older', label: 'People 65 and over', of: (hh) => share(hh.flatMap((x) => x.people), (p) => p[0] >= 65), text: pct },
  { id: 'density', label: 'People per acre', of: (hh, acres) => hh.reduce((n, x) => n + x.people.length, 0) / acres, text: (v) => v.toFixed(0) },
];

export function setupResidents(app) {
  const { households, homeIds } = app.data;
  const tracts = app.tracts;
  const byTract = tracts.map((_, i) => households.filter((x) => x.tract === i));
  const acres = tracts.map((id) => {
    const t = state.tracts.find((x) => x.geoid === id);
    return ringArea(t.outline[0]) / 4046.86;
  });
  const values = new Map(MEASURES.map((m) => [m.id, byTract.map((hh, i) => m.of(hh, acres[i]))]));
  const inBuilding = new Map();
  households.forEach((x) => { if (x.home >= 0) { if (!inBuilding.has(x.home)) inBuilding.set(x.home, []); inBuilding.get(x.home).push(x); } });
  const buildings = new Map(state.buildings.map((b) => [b.id, b]));
  const spots = [...inBuilding.keys()].map((i) => ({ i, b: buildings.get(homeIds[i]) })).filter((s) => s.b).map((s) => ({ ...s, box: bboxOf(s.b.outline) }));
  let on = false;

  $('measure').append(...MEASURES.map((m) => h('option', { value: m.id }, m.label)));
  $('measure').addEventListener('change', () => { setHover(null); draw(); });

  function draw() {
    const m = MEASURES.find((x) => x.id === $('measure').value) || MEASURES[0];
    const v = values.get(m.id);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const step = (x) => Math.min(RAMP.length - 1, Math.floor(((x - lo) / (hi - lo || 1)) * RAMP.length));
    map.shade = { key: `residents-${m.id}`, colors: new Map(tracts.map((id, i) => [id, RAMP[step(v[i])]])) };
    $('ramp').replaceChildren(h('span', {}, m.text(lo)), ...RAMP.map((c) => h('i', { style: { background: c } })), h('span', {}, m.text(hi)));
    const order = tracts.map((id, i) => ({ id, i, value: v[i] })).sort((a, b) => b.value - a.value);
    $('tract-bars').replaceChildren(bars(order.map(({ id, i, value }) => ({
      label: `Tract ${app.tractLabel(id)}`, value, text: m.text(value), color: RAMP[step(value)],
      onclick: () => flyTo(viewFor(bboxOf(state.tracts.find((t) => t.geoid === id).outline.flat()), 30)), title: `${num(byTract[i].length)} households`,
    }))));
    requestDraw();
  }
  $('residents-note').textContent = 'Zoom in and tap a building to see who the model puts there.';

  function describe(x) {
    const who = x.people.map(([age, works, school, remote]) => `${age || 'under 1'}${works ? (remote ? ', works from home' : ', works') : ''}${school ? `, ${SCHOOL[school]}` : ''}`);
    return h('li', {}, h('strong', {}, x.people.length === 1 ? 'One person' : `Household of ${x.people.length}`),
      h('span', {}, `${x.tenure === 1 ? `Rents for ${money(Math.round(x.rent / 10) * 10)} a month (${pct(x.burden)} of income${x.assisted ? ', likely income-restricted' : ''})` : 'Owns'}. Earns about ${money(Math.round(x.income / 1000) * 1000)}. ${x.cars === 0 ? 'No car' : x.cars === 1 ? 'One car' : `${x.cars} cars`}.`),
      h('span', {}, `${who.length === 1 ? 'Age' : 'Ages'} ${who.join('; ')}.`));
  }

  map.pickers.push((p, metersPerPx) => {
    if (!on || metersPerPx > 3) return null;
    for (const s of spots) {
      if (p[0] < s.box.minX || p[0] > s.box.maxX || p[1] < s.box.minY || p[1] > s.box.maxY || !inRing(p, s.b.outline)) continue;
      return { kind: 'home', item: s, world: p, outline: [s.b.outline] };
    }
    return null;
  });
  map.cards.home = (card, s) => {
    const list = inBuilding.get(s.i);
    card.append(h('h2', {}, list.length === 1 ? '1 household' : `${list.length} households`), h('p', {}, `${num(list.reduce((n, x) => n + x.people.length, 0))} made-up residents`));
    $('home').replaceChildren(h('h2', {}, 'In this building'), h('ul', { class: 'households' }, list.slice(0, 12).map(describe)));
    if (list.length > 12) $('home').append(h('p', { class: 'note' }, `And ${list.length - 12} more households.`));
    $('home').scrollIntoView({ block: 'nearest' });
  };

  return { enter() { on = true; draw(); }, leave() { on = false; map.shade = null; setHover(null); }, refresh() {} };
}
