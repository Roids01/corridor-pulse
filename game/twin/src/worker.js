// The model runs here, off the page's thread, so the map stays smooth.
import { ChelseaModel } from './sim/model.js';
import { movieTrees, makeMovie, movieBuffers } from './sim/movie.js';
import { compareRuns, summarize } from './sim/compare.js';
import { runChecks, offBy } from './sim/checks.js';

let model = null;
let trees = null;
const progress = (label, part) => postMessage({ type: 'progress', label, part });

async function load() {
  const read = async (name) => {
    const res = await fetch(new URL(`../${name}`, import.meta.url));
    if (!res.ok) throw new Error(`Could not load ${name} (${res.status})`);
    return res.json();
  };
  const names = {
    area: 'config/area.json', model: 'config/model.json', places: 'config/places.json', ridership: 'config/ridership.json',
    streets: 'data/streets.json', buildings: 'data/buildings.json', tracts: 'data/tracts.json', homes: 'data/homes.json',
    jobs: 'data/jobs.json', schedule: 'data/schedule.json', census: 'data/census.json',
  };
  const list = await Promise.all(Object.values(names).map(read));
  const d = Object.fromEntries(Object.keys(names).map((k, i) => [k, list[i]]));
  return { ...d, streets: d.streets.streets, buildings: d.buildings.buildings, tracts: d.tracts.tracts, homes: d.homes.homes };
}

async function start() {
  progress('Loading the census', 0);
  const data = await load();
  model = new ChelseaModel(data, { onProgress: progress });
  trees = movieTrees(model.world);
  const movie = makeMovie(model, model.base, trees);
  const checks = runChecks(model);
  const { world, residents, tours } = model;
  // Commute lines: residents going out to work and workers coming in, by town.
  const flows = { out: {}, in: {} };
  const { jobs } = world;
  world.tracts.forEach((id, t) => {
    const list = (flows.out[id] = {});
    for (const [to, n] of jobs.out[t]) { const k = to < 0 ? 'Chelsea' : jobs.towns[jobs.places[to][1]]; list[k] = (list[k] || 0) + n; }
    flows.in[id] = {};
  });
  for (const [from, block, n] of jobs.in) {
    const list = flows.in[world.tracts[jobs.blocks[block][0]]];
    const k = jobs.towns[jobs.places[from][1]];
    list[k] = (list[k] || 0) + n;
  }
  world.tracts.forEach((_, h) => {
    for (const [to, n] of jobs.out[h]) if (to < 0) { const list = flows.in[world.tracts[jobs.blocks[-1 - to][0]]]; list.Chelsea = (list.Chelsea || 0) + n; }
  });
  const townXY = {};
  jobs.places.forEach((p, i) => {
    const name = jobs.towns[p[1]];
    const s = (townXY[name] ??= [0, 0, 0]);
    const w = p[4] + 1;
    s[0] += world.placeXY[i][0] * w; s[1] += world.placeXY[i][1] * w; s[2] += w;
  });
  for (const k of Object.keys(townXY)) { const [x, y, w] = townXY[k]; townXY[k] = [x / w, y / w]; }

  postMessage({
    type: 'ready',
    households: residents.households.map(({ members, ...h }) => ({ ...h, people: members.map((m) => {
      const p = residents.people[m];
      return [p.age, p.works ? 1 : 0, p.school, p.remote ? 1 : 0];
    }) })),
    apart: residents.people.reduce((list, p) => { if (p.household < 0) list[p.tract]++; return list; }, world.tracts.map(() => 0)),
    homeXY: world.homeXY, homeIds: world.homes.map((h) => h[0]),
    net: { x: world.net.x, y: world.net.y }, trees: trees.list,
    flows, townXY, movie, summary: summarize(model, model.base),
    routes: data.schedule.routes, stopNames: data.schedule.stops.map((s) => s[1]), scheduleDate: data.schedule.date,
    checks: { ...checks, tractRows: undefined, totals: checks.tractRows.length, worst: Math.max(...checks.tractRows.map(offBy)) },
    counts: { residents: residents.people.length, households: residents.households.length, tours: tours.n, commutersIn: tours.kind.reduce((n, k) => n + (k === 4 ? 1 : 0), 0) },
    assumptions: data.model, ridership: data.ridership, places: data.places,
  }, movieBuffers(movie));
}

function runChange(id, change) {
  const run = model.run(change);
  const movie = makeMovie(model, run, trees);
  const result = compareRuns(model, model.base, run);
  postMessage({ type: 'result', id, change, result, movie }, movieBuffers(movie));
}

onmessage = ({ data }) => {
  try {
    if (data.type === 'run') runChange(data.id, data.change);
  } catch (err) {
    postMessage({ type: 'error', message: err.message });
  }
};

start().catch((err) => postMessage({ type: 'error', message: err.message }));
