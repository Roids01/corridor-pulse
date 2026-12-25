// Starts the map, hands the model to a worker, and switches between tabs.
import { init, state, setInsets, requestDraw } from './map.js';
import { $, num } from './app/dom.js';
import { createTraffic } from './app/traffic.js';
import { measuredLine } from './sim/polyline.js';
import { setupDay } from './app/day.js';
import { setupResidents } from './app/residents.js';
import { setupJobs } from './app/jobs.js';
import { setupWhatIf } from './app/whatif.js';
import { setupAbout } from './app/about.js';
import { setupLive } from './app/live.js';
import { setupCityPlan } from './app/cityplan.js';
import { setupChanges } from './app/changes.js';

const VIEWS = ['day', 'residents', 'jobs', 'what-if', 'about'];
const phone = window.matchMedia('(max-width: 820px)');

const app = {
  data: null,
  tracts: [],
  routes: [],
  runs: { base: null, change: null, id: 0 },
  active: 'base',
  view: null,
  run: () => app.runs[app.active],
  tractLabel: (id) => state.tracts.find((t) => t.geoid === id)?.label || id,
  go,
  showRun(which) {
    app.active = which === 'change' && app.runs.change ? 'change' : 'base';
    $('which-day').hidden = !app.runs.change;
    $('show-base').setAttribute('aria-pressed', app.active === 'base');
    $('show-change').setAttribute('aria-pressed', app.active === 'change');
    app.day.refresh();
  },
  runChange(change) { app.runs.id++; worker.postMessage({ type: 'run', id: app.runs.id, change }); },
  clearChange() { app.runs.change = null; app.showRun('base'); },
};
window.ChelseaTwin = app; // for the playtest and devtools
let panels = {};
let worker = null;

// ---- Tabs ----
function go(view) {
  if (!VIEWS.includes(view) || !app.data) return;
  if (app.view !== view) {
    panels[app.view]?.leave();
    app.view = view;
    for (const v of VIEWS) {
      $(v).hidden = v !== view;
      $(`tab-${v}`).setAttribute('aria-selected', v === view);
      $(`tab-${v}`).tabIndex = v === view ? 0 : -1;
    }
    $('views').scrollTop = 0;
    panels[view].enter();
  }
  try { if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`); } catch { /* some embeds don't allow it */ }
}
$('tabs').addEventListener('click', (e) => { const id = e.target.closest('button')?.id; if (id) go(id.slice(4)); });
$('tabs').addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step || !app.view) return;
  const next = VIEWS[(VIEWS.indexOf(app.view) + step + VIEWS.length) % VIEWS.length];
  go(next);
  $(`tab-${next}`).focus();
});
window.addEventListener('hashchange', () => go(location.hash.slice(1)));

// ---- Panel size: the map centers on whatever the panel leaves open ----
function layout() {
  const r = $('panel').getBoundingClientRect();
  setInsets(phone.matches ? { left: 0, right: 0, top: 0, bottom: Math.round(window.innerHeight - r.top) } : { left: document.body.classList.contains('folded') ? 0 : Math.round(r.right), right: 0, top: 0, bottom: 0 });
}
$('fold').addEventListener('click', () => {
  const folded = document.body.classList.toggle('folded');
  $('fold').textContent = folded ? 'Show panel' : 'Hide panel';
  $('fold').setAttribute('aria-expanded', !folded);
  layout();
});
const watchPanel = new ResizeObserver(layout);
watchPanel.observe($('panel'));
window.addEventListener('resize', layout);

function fail(message) {
  $('status').textContent = 'The model could not start.';
  $('loading').hidden = false;
  $('loading-label').textContent = message;
  console.error(message);
}

// ---- The model ----
function begin(d) {
  app.data = d;
  app.runs.base = { movie: d.movie, summary: d.summary };
  app.tracts = state.area.areaTracts;
  app.routes = d.routes.map((r) => ({ ...state.routes.find((x) => x.id === r.id), id: r.id, short: r.name.length > 4 ? 'CR' : r.name }));
  const lines = app.schedule.patterns.map((p) => measuredLine(p.line.map((q) => state.project(...q))));
  const traffic = createTraffic({
    net: d.net, trees: d.trees, homeXY: d.homeXY, homeIds: d.homeIds, households: d.households, routes: app.routes,
    patternsLine: { stops: app.schedule.stops.map((s) => state.project(s[2], s[3])), lines },
  });
  app.traffic = traffic;
  app.day = setupDay(app);
  setupChanges(app);
  app.live = setupLive(app, lines);
  app.cityPlan = setupCityPlan(app);
  app.whatIf = setupWhatIf(app);
  panels = { day: app.day, residents: setupResidents(app), jobs: setupJobs(app), 'what-if': app.whatIf, about: setupAbout(app) };
  $('loading').hidden = true;
  $('status').textContent = `${num(d.counts.residents)} made-up residents, matched to the census`;
  app.day.refresh();
  const wanted = location.hash.slice(1);
  go(VIEWS.includes(wanted) ? wanted : 'day');
  if (app.view === 'day' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) app.day.play(true);
  app.ready = true;
  if (wanted === 'live') app.live.set(true); // the link from Corridor Pulse
  app.cityPlan.ready();
}

function onMessage({ data: m }) {
  if (m.type === 'progress') {
    if (!app.data) {
      $('loading-label').textContent = m.label;
      const steps = ['Loading the census', 'Mapping streets and stops', 'Making the residents', 'Planning their day', 'Finding everyone a way there', 'Choosing bus, car or feet', 'Running the day'];
      const at = [0, 0.05, 0.15, 0.2, 0.25, 0.85, 0.92, 1];
      const i = Math.max(0, steps.indexOf(m.label));
      $('loading-bar').style.width = `${(at[i] + (at[i + 1] - at[i]) * m.part) * 100}%`;
    } else {
      const base = { 'Finding everyone a way there': [0, 0.8], 'Choosing bus, car or feet': [0.8, 0.05], 'Running the day': [0.85, 0.15] }[m.label];
      if (base) panels['what-if'].progress(base[0] + base[1] * m.part);
    }
  } else if (m.type === 'ready') {
    begin(m);
  } else if (m.type === 'result') {
    if (m.id !== app.runs.id) return;
    app.runs.change = { change: m.change, result: m.result, movie: m.movie, summary: m.result.after };
    app.showRun('change');
    panels['what-if'].done();
    if (!panels['what-if'].visible) requestDraw();
    app.resultReady = m.id;
    app.cityPlan.finished(m.id, m.result);
  } else if (m.type === 'error') {
    if (app.data) { panels['what-if'].done(false); app.cityPlan.finished(0, null); $('result').textContent = `That run failed: ${m.message}`; console.error(m.message); } else fail(m.message);
  }
}

async function start() {
  layout();
  await init();
  layout();
  $('status').textContent = 'Building the residents…';
  const res = await fetch('data/schedule.json');
  if (!res.ok) throw new Error(`Could not load data/schedule.json (${res.status})`);
  app.schedule = await res.json();
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = onMessage;
  worker.onerror = (e) => fail(e.message || 'The worker could not start.');
}

start().catch((err) => fail(err.message));
