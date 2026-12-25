// Puts the pieces together: build Chelsea once, run a normal weekday, then run
// it again with something changed and compare the two.
import { buildWorld } from './world.js';
import { makeResidents } from './residents.js';
import { makeTimetable, makeTransfers, Planner } from './transit.js';
import { makeTours, measure, chooseWays, KIND, WAYS } from './travel.js';
import { otherRiders, runDay } from './day.js';
import { applyRent } from './rent.js';
import { addHomes, join } from './newhomes.js';

export const NO_CHANGE = {
  busLane: { cut: 0, routes: ['111', '116', '743'] },
  tobinClosed: false,
  busFare: null, // dollars, or null for today's fare
  rapidFare: null,
  rent: 0, // 0.2 = rents go up 20%
  streetLanes: null, // { streets: ['Washington Avenue'], hours: 'all' | 'rush', cut } speeds buses on those streets
  lostLanes: null, // ['Broadway']: streets that give up the bus lane they have today
  stateLane: false, // a bus lane on Route 1 and the Tobin
  moreBuses: null, // { routes: ['111'], extra: 0.25 }
  freeRoutes: null, // ['112']
  newHomes: null, // [{ x, y, tract, homes, affordable }]
};

export const averageOf = (list) => list.reduce((a, b) => a + b, 0) / list.length;

export class ChelseaModel {
  constructor(data, { onProgress = () => {} } = {}) {
    const { model } = data;
    this.data = data;
    this.model = model;
    onProgress('Mapping streets and stops', 0);
    this.world = buildWorld(data, model, (f) => onProgress('Mapping streets and stops', f));
    onProgress('Making the residents', 0);
    this.residents = makeResidents({ census: data.census, homes: data.homes, tracts: this.world.tracts, model, seed: model.seed });
    onProgress('Planning their day', 0);
    this.tours = makeTours(this.world, this.residents, model, model.seed);
    this.transfers = makeTransfers(data.schedule, this.world.stopXY, model);
    this.observed = Object.fromEntries(Object.entries(data.ridership.routes).map(([id, r]) => [id, averageOf(r.weeks)]));
    this.measured = new Map(); // timetable key -> { timetable, planner, M }
    this.onProgress = onProgress;
    this.base = this.runBase();
  }

  // Travel times depend only on the timetable and roads; keep the ones we have.
  times(change) {
    const lane = change.busLane?.cut > 0 ? `${change.busLane.cut}:${[...change.busLane.routes].sort().join()}` : '';
    const key = [lane, change.tobinClosed ? 1 : 0, JSON.stringify(change.streetLanes || 0), (change.lostLanes || []).join(), change.stateLane ? 1 : 0, JSON.stringify(change.moreBuses || 0)].join('|');
    if (!this.measured.has(key)) {
      const timetable = makeTimetable(this.data.schedule, this.model, change, this.streetChanges(change));
      const planner = new Planner(timetable, this.transfers, this.model);
      const world = change.tobinClosed ? this.closedWorld() : this.world;
      const M = measure(world, this.tours, planner, this.model, (f) => this.onProgress('Finding everyone a way there', f));
      if (this.measured.size > 3) this.measured.delete([...this.measured.keys()][1]);
      this.measured.set(key, { timetable, planner, M, world });
    }
    return this.measured.get(key);
  }

  // Which hops run along streets that gain or lose a bus lane.
  streetChanges(change) {
    const out = [];
    const S = this.model.scenario;
    if (change.streetLanes?.streets.length) out.push({ cut: change.streetLanes.cut ?? S.laneSaves, hours: change.streetLanes.hours, share: this.world.alongStreets(change.streetLanes.streets) });
    if (change.lostLanes?.length) out.push({ cut: -S.lostLaneCosts, hours: 'all', share: this.world.alongStreets(change.lostLanes) });
    return out;
  }

  // Same streets, but cars can't use the bridge and the ones that did add to
  // traffic on the way around.
  closedWorld() {
    const { world, model } = this;
    return {
      ...world,
      driveOut(node, place) {
        const usual = world.driveOut(node, place);
        if (usual.gate < 0 || !world.gates[usual.gate].tobin) return usual;
        const around = world.driveOut(node, place, true);
        return { ...around, minutes: around.minutes + model.scenario.tobinCarMinutes, km: around.km + 2 };
      },
    };
  }

  fares(change) {
    const F = this.model.fares;
    return { bus: change.busFare ?? F.bus, rapid: change.rapidFare ?? F.rapid, freeRoutes: change.freeRoutes?.length ? new Set(change.freeRoutes) : null };
  }

  runBase() {
    const { timetable, planner, M } = this.times(NO_CHANGE);
    this.onProgress('Choosing bus, car or feet', 0);
    const { way, habit } = chooseWays(this.world, this.residents, this.tours, M, this.model, this.fares(NO_CHANGE));
    this.habit = habit;
    // A first run without other riders shows how many each route still needs.
    const alone = runDay({ world: this.world, timetable, planner, tours: this.tours, way, M, others: [] });
    this.gaps = {};
    this.data.schedule.routes.forEach((r, i) => {
      if (this.observed[r.id]) this.gaps[r.id] = this.observed[r.id] - alone.boardings[i];
    });
    this.tied = Object.fromEntries(this.data.schedule.routes.map((r, i) => [r.id, alone.boardings[i]]));
    this.others = otherRiders(this.data.schedule, this.gaps, this.model.seed);
    return this.finish(NO_CHANGE, this.residents, way, { timetable, planner, M });
  }

  run(change) {
    const c = { ...NO_CHANGE, ...change };
    const t = this.times(c);
    const rent = c.rent ? applyRent(this.residents, c.rent, this.model) : null;
    let residents = rent ? rent.residents : this.residents;
    let { tours } = this;
    let { M } = t;
    // New neighbors go on the end, so everyone already here keeps their dice.
    const added = c.newHomes?.some((s) => s.homes > 0) ? addHomes(this.world, this.residents, this.tours, c.newHomes, this.model) : null;
    if (added) {
      residents = { ...residents, households: [...residents.households, ...added.households], people: [...residents.people, ...added.people] };
      tours = join(tours, added.tours);
      M = join(M, measure(t.world, added.tours, t.planner, this.model));
    }
    this.onProgress('Choosing bus, car or feet', 0);
    const { way } = chooseWays(this.world, residents, tours, M, this.model, this.fares(c), this.habit);
    return this.finish(c, residents, way, { ...t, M }, rent, tours, added);
  }

  finish(change, residents, way, { timetable, planner, M }, rent = null, tours = this.tours, added = null) {
    this.onProgress('Running the day', 0);
    const day = runDay({ world: this.world, timetable, planner, tours, way, M, others: this.others, onProgress: (f) => this.onProgress('Running the day', f) });
    const minutes = this.tripMinutes(tours, way, M, day);
    return { change, residents, tours, way, M, timetable, day, minutes, rent, added };
  }

  // Door-to-door minutes for each tour, there and back (NaN when not made).
  tripMinutes(tours, way, M, day) {
    const there = new Float32Array(tours.n).fill(NaN);
    const back = new Float32Array(tours.n).fill(NaN);
    for (let i = 0; i < tours.n; i++) {
      if (!tours.on[i] || way[i] === 2) continue;
      const w = way[i];
      const peak = tours.kind[i] === KIND.work || tours.kind[i] === KIND.inbound ? 1.2 : 1;
      const m = w === 3 ? M.walk[i] : w === 4 ? (M.walk[i] * 4.8) / 14 + 2 : M.drive[i] * peak + (w === 1 ? 6 : w === 5 ? 5 : 0);
      there[i] = m; back[i] = m;
    }
    const R = day.riders;
    for (let r = 0; r < R.n; r++) {
      if (R.tour[r] < 0 || R.end[r] < 0) continue;
      (R.back[r] ? back : there)[R.tour[r]] = (R.end[r] - R.start[r]) / 60;
    }
    return { there, back };
  }
}

export { WAYS, KIND };
