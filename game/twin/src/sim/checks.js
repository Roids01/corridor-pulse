// How close the model is to the public data it is built from. The page shows
// these, `npm run calibrate` prints them and the tests hold them to the limits
// in the plan.
import { WAYS, KIND } from './travel.js';
import { OWN, RENT } from './residents.js';

const AGE_GROUPS = [[0, 17, 'Under 18'], [18, 34, '18 to 34'], [35, 64, '35 to 64'], [65, 200, '65 and over']];

export function runChecks(model) {
  const { world, residents, tours, base } = model;
  const { people, households } = residents;
  const tractRows = [];
  world.tracts.forEach((geoid, ti) => {
    const t = world.census.tracts[geoid];
    const hh = households.filter((h) => h.tract === ti);
    const ps = people.filter((p) => p.tract === ti);
    const add = (what, got, want) => tractRows.push({ tract: geoid, what, got, want });
    add('People', ps.length, t.people);
    add('Workers', ps.filter((p) => p.works).length, WAYS.reduce((n, w) => n + t.commute[w], t.commute.home));
    for (const [k, key] of [[OWN, 'own'], [RENT, 'rent']]) {
      const mine = hh.filter((h) => h.tenure === k);
      const name = key === 'own' ? 'Owners' : 'Renters';
      add(`${name}, households`, mine.length, t.households[key]);
      t.size[key].forEach((n, i) => add(`${name}, ${i + 1}${i === 6 ? '+' : ''} people`, mine.filter((h) => (i < 6 ? h.size === i + 1 : h.size >= 7)).length, n));
      t.cars[key].forEach((n, i) => add(`${name}, ${i}${i === 5 ? '+' : ''} cars`, mine.filter((h) => h.cars === i).length, n));
      t.income[key].forEach((n, i) => add(`${name}, income group ${i + 1}`, mine.filter((h) => h.incomeGroup === i).length, n));
    }
    const tops = world.census.ageTops;
    for (const [lo, hi, label] of AGE_GROUPS) {
      add(label, ps.filter((p) => p.age >= lo && p.age <= hi).length, t.ages.reduce((n, c, i) => n + ((i ? tops[i - 1] + 1 : 0) >= lo && tops[i] <= Math.max(hi, 17) ? c : 0), 0));
    }
  });

  // Workplaces by town, and how people get there.
  const towns = world.jobs.towns;
  const want = {};
  const got = {};
  const bump = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  world.jobs.out.flat().forEach(([to, n]) => bump(want, to < 0 ? 'Chelsea' : towns[world.places[to][1]], n));
  const ways = new Array(WAYS.length).fill(0);
  const minutes = { drive: [0, 0], transit: [0, 0], walk: [0, 0] };
  for (let i = 0; i < tours.n; i++) {
    if (tours.kind[i] !== KIND.work) continue;
    bump(got, tours.anchor[i] >= 0 ? 'Chelsea' : towns[world.places[tours.place[i]][1]], 1);
    ways[base.way[i]]++;
    const m = minutes[WAYS[base.way[i]]];
    if (m && !Number.isNaN(base.minutes.there[i])) { m[0] += base.minutes.there[i]; m[1]++; }
  }
  const share = (o) => { const s = Object.values(o).reduce((a, b) => a + b, 0); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / s])); };
  const ws = share(want);
  const gs = share(got);
  const destinations = Object.keys(ws).sort((a, b) => ws[b] - ws[a]).map((k) => ({ what: k, got: gs[k] || 0, want: ws[k] }));
  const acs = {};
  world.tracts.forEach((g) => WAYS.forEach((w) => bump(acs, w, world.census.tracts[g].commute[w])));
  const as = share(acs);
  const total = ways.reduce((a, b) => a + b, 0);
  const modes = WAYS.map((w, i) => ({ what: w, got: ways[i] / total, want: as[w] }));

  const routes = model.data.schedule.routes.map((r, i) => ({
    id: r.id, what: r.name, got: base.day.boardings[i], want: model.observed[r.id] ? Math.round(model.observed[r.id]) : null, tied: model.tied[r.id],
  })).filter((r) => r.want || r.got > 200);
  const times = Object.entries(minutes).map(([k, [s, n]]) => ({ what: k, got: s / Math.max(1, n), want: world.census.commuteMinutes[k] }));
  return { tractRows, destinations, modes, routes, times };
}

// Small counts wobble, so a gap only counts once it passes both 5% and 5 people.
export const offBy = (r) => (Math.abs(r.got - r.want) <= 5 ? 0 : Math.abs(r.got - r.want) / Math.max(1, r.want));
