// The link to City Hall in A Thousand Households. The game embeds this page
// and sends a "city plan": what the player has done to Chelsea's streets. The
// twin runs the day with it and sends the results back.
import { $, h } from './dom.js';

const STREETS = ['Broadway', 'Washington Avenue', 'Everett Avenue'];
const ROUTES = ['104', '111', '112', '114', '116', '743'];
const between = (v, lo, hi, or = lo) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : or);
const pick = (list, allowed) => (Array.isArray(list) ? allowed.filter((x) => list.includes(x)) : []);

// Keeps only what the twin knows, within limits. Anything else is dropped.
export function cleanPlan(raw, sites) {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  const lanes = pick(raw.lanes?.streets, STREETS);
  const lost = pick(raw.lostLanes, STREETS).filter((s) => !lanes.includes(s));
  const homes = (Array.isArray(raw.newHomes) ? raw.newHomes : []).slice(0, 4).map((x) => {
    const n = Math.round(between(x?.homes, 0, 3000));
    return { site: sites.some((s) => s.id === x?.site) ? x.site : 'station', homes: n, affordable: Math.round(between(x?.affordable, 0, n)) };
  }).filter((x) => x.homes > 0);
  return {
    when: String(raw.when || '').slice(0, 40),
    notes: (Array.isArray(raw.notes) ? raw.notes : []).slice(0, 8).map((x) => String(x).slice(0, 160)),
    lanes: lanes.length ? { streets: lanes, hours: raw.lanes.hours === 'rush' ? 'rush' : 'all' } : null,
    lostLanes: lost,
    stateLane: raw.stateLane === true,
    moreBuses: between(raw.moreBuses, -0.5, 0.5, 0), // 0.25 is a quarter more trips, -0.25 a quarter fewer
    freeRoutes: pick(raw.freeRoutes, ROUTES),
    newHomes: homes,
    worn: raw.worn == null ? null : between(raw.worn, 0, 0.8),
  };
}

// Adds a plan to the changes set by hand on the What if tab.
export function withPlan(change, plan, place) {
  if (!plan) return change;
  const c = { ...change };
  if (plan.lanes) {
    const mine = change.streetLanes;
    c.streetLanes = { streets: [...new Set([...plan.lanes.streets, ...(mine?.streets || [])])], hours: mine && mine.hours !== plan.lanes.hours ? 'all' : plan.lanes.hours };
  }
  if (plan.lostLanes.length) c.lostLanes = plan.lostLanes;
  if (plan.stateLane) c.stateLane = true;
  const extra = plan.moreBuses + (change.moreBuses?.extra || 0);
  if (plan.moreBuses) c.moreBuses = Math.abs(extra) < 0.005 ? null : { routes: ROUTES, extra: Math.min(0.75, extra) };
  if (plan.freeRoutes.length) c.freeRoutes = plan.freeRoutes;
  if (plan.newHomes.length) c.newHomes = [...(change.newHomes || []), ...plan.newHomes.map((x) => ({ ...place(x.site), homes: x.homes, affordable: x.affordable }))];
  return c;
}

export function setupCityPlan(app) {
  let plan = null;
  let asked = 0; // the run that answers the game, by number
  let waiting = null; // a plan that arrived while the model was busy
  // Only a page from this same site can send a plan or hear the results.
  const embedded = (() => { try { return window.parent !== window && window.parent.location.origin === location.origin && location.origin !== 'null'; } catch { return false; } })();
  const tell = (msg) => { if (embedded) window.parent.postMessage({ from: 'chelsea-twin', ...msg }, location.origin); };

  function show() {
    const box = $('city-plan');
    box.hidden = !plan;
    if (!plan) return;
    box.replaceChildren(h('h2', {}, plan.when ? `Your Chelsea, ${plan.when}` : 'Your Chelsea'),
      plan.notes.length ? h('ul', { class: 'plain' }, plan.notes.map((x) => h('li', {}, x))) : h('p', {}, 'Nothing you\'ve decided has changed the streets yet.'),
      ...[plan.worn > 0 && h('p', { class: 'note' }, 'Dashed streets on the map are due for repaving. How many depends on your public works score; which ones is made up.')].filter(Boolean),
      h('p', { class: 'note' }, 'These come from City Hall. Anything you change below is added on top.'));
  }

  function receive(raw) {
    const next = cleanPlan(raw, app.data.places.sites);
    if (!next) return;
    if (app.whatIf.busy) { waiting = raw; return; }
    plan = next;
    show();
    app.go('what-if');
    asked = app.whatIf.runNow();
    if (!asked) { app.whatIf.clear(); tell({ type: 'result', result: null }); }
  }

  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== window.parent || !embedded) return;
    if (e.data?.type === 'city-plan') receive(e.data.plan);
  });

  return {
    get plan() { return plan; },
    receive, // for the playtest
    ready() { tell({ type: 'ready' }); },
    // Called after each run; only the first run of a plan answers the game.
    finished(id, d) {
      if (waiting) { const raw = waiting; waiting = null; receive(raw); return; }
      if (!d || id !== asked) return;
      const routes = app.routes.map((r, i) => ({ name: r.short, before: d.before.boardings[i], after: d.after.boardings[i] })).filter((r) => r.before > 100 || r.after > 100);
      tell({ type: 'result', result: {
        transitMinutes: [d.before.transitMinutes, d.after.transitMinutes], transitTrips: [d.before.transitTrips, d.after.transitTrips],
        crowded: [d.before.crowdedShare, d.after.crowdedShare], passedUp: [d.before.turnedAway, d.after.turnedAway],
        slower: d.slower, faster: d.faster, routes, added: d.added || null,
      } });
    },
  };
}
