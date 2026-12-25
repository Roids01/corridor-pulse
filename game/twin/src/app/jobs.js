// The Jobs tab: lines from Chelsea to the towns where residents work, or
// from the towns where Chelsea's workers live.
import { $, h, num, pct, bars } from './dom.js';
import { map, state, requestDraw, flyTo, viewFor, resetView } from '../map.js';
import { worldToScreen } from '../geo.js';

const COLORS = { out: '#0b5359', in: '#8a3a78' };
const WAY_NAMES = { drive: 'Drive alone', carpool: 'Carpool', transit: 'Bus or train', walk: 'Walk', bike: 'Bike', other: 'Taxi or other' };

export function setupJobs(app) {
  const { flows, townXY } = app.data;
  let dir = 'out';
  let on = false;
  let list = [];
  $('jobs-tract').append(...app.tracts.map((id) => h('option', { value: id }, app.tractLabel(id))));

  function collect() {
    const id = $('jobs-tract').value;
    const sum = {};
    for (const t of id ? [id] : app.tracts) for (const [k, n] of Object.entries(flows[dir][t])) sum[k] = (sum[k] || 0) + n;
    list = Object.entries(sum).map(([town, n]) => ({ town, n })).sort((a, b) => b.n - a.n);
  }

  function draw() {
    collect();
    const total = list.reduce((n, x) => n + x.n, 0);
    const here = list.find((x) => x.town === 'Chelsea')?.n || 0;
    const where = $('jobs-tract').value ? `Tract ${app.tractLabel($('jobs-tract').value)}` : 'Chelsea';
    $('jobs-lead').textContent = dir === 'out'
      ? `${pct(here / total)} of ${where}'s ${num(total)} employed residents work in Chelsea. Boston draws ${pct((list.find((x) => x.town === 'Boston')?.n || 0) / total)}.`
      : `${num(total)} people work in ${where}, and ${pct(here / total)} of them live in the city.`;
    const top = list.slice(0, 12);
    const rest = list.slice(12);
    $('jobs-bars').replaceChildren(bars(top.map((x) => ({ label: x.town, value: x.n, text: num(x.n), color: COLORS[dir] }))),
      h('p', { class: 'note' }, `Plus ${num(rest.reduce((n, x) => n + x.n, 0))} people spread over ${rest.length} more towns. Primary jobs only, so a second job isn't counted.`));
    $('modes-title').hidden = $('modes').hidden = dir === 'in';
    for (const d of ['out', 'in']) $(`jobs-${d}`).setAttribute('aria-pressed', d === dir);
    requestDraw();
  }

  $('modes').replaceChildren(bars(app.data.checks.modes.map((m) => ({ label: WAY_NAMES[m.what], value: m.got, text: pct(m.got) }))));
  $('jobs-out').addEventListener('click', () => { dir = 'out'; draw(); });
  $('jobs-in').addEventListener('click', () => { dir = 'in'; draw(); });
  $('jobs-tract').addEventListener('change', draw);

  map.over.push((ctx) => {
    if (!on) return;
    const { view, width: w, height: ht } = state;
    const id = $('jobs-tract').value;
    const from = id ? state.tracts.find((t) => t.geoid === id).center : [0, 0];
    const [ax, ay] = worldToScreen(view, w, ht, ...from);
    const towns = list.filter((x) => x.town !== 'Chelsea' && townXY[x.town]);
    const most = towns[0]?.n || 1;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLORS[dir];
    ctx.fillStyle = COLORS[dir];
    for (const x of [...towns].reverse()) {
      if (x.n < most * 0.004) continue;
      const [bx, by] = worldToScreen(view, w, ht, ...townXY[x.town]);
      const width = Math.max(0.8, Math.sqrt(x.n / most) * 13);
      ctx.globalAlpha = Math.min(0.85, 0.3 + Math.sqrt(x.n / most) * 0.6);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      // A slight bow keeps lines to neighboring towns apart.
      ctx.quadraticCurveTo((ax + bx) / 2 - (by - ay) * 0.12, (ay + by) / 2 + (bx - ax) * 0.12, bx, by);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2, width * 0.55), 0, 7);
      ctx.fill();
    }
    ctx.restore();
  });

  return {
    enter() {
      on = true;
      map.region = true;
      draw();
      const reach = 17000;
      flyTo(viewFor({ minX: -reach, minY: -reach, maxX: reach * 0.8, maxY: reach }, 8), 900);
    },
    leave() { on = false; map.region = false; resetView(); },
    refresh() {},
  };
}
