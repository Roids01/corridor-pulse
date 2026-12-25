// Draws a what-if on the map: painted bus lanes, new buildings and, when City
// Hall sends its public works score, the streets that need repaving.
import { map, state, useWorldTransform } from '../map.js';
import { worldToScreen } from '../geo.js';
import { FONT } from '../map-style.js';
import { inRing } from './shapes.js';

const PAINT = '#8a1c0c';
const CITY_STREETS = new Set(['residential', 'tertiary', 'secondary', 'unclassified', 'living_street']);

export function setupChanges(app) {
  let local = null; // Chelsea's own streets, worst first
  function cityStreets() {
    if (!local) {
      const rings = state.tracts.filter((t) => t.inArea).map((t) => t.outline[0]);
      const hash = (s) => { let x = 7; for (let i = 0; i < s.length; i++) x = (Math.imul(x, 31) + s.charCodeAt(i)) >>> 0; return x; };
      local = state.streets.filter((s) => CITY_STREETS.has(s.class) && rings.some((r) => inRing(s.line[s.line.length >> 1], r)))
        .map((s) => [hash(s.id), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    }
    return local;
  }
  const inCity = (s) => state.tracts.some((t) => t.inArea && inRing(s.line[s.line.length >> 1], t.outline[0]));
  const laneStreets = new Map();
  const shown = () => (app.runs.change && (app.view === 'what-if' || (app.view === 'day' && app.active === 'change')) ? app.runs.change : null);
  const trace = (ctx, streets) => { ctx.beginPath(); for (const s of streets) s.line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };

  map.under.push((ctx) => {
    const run = shown();
    const onPlan = app.view === 'what-if' || (app.view === 'day' && app.active === 'change');
    const worn = onPlan ? app.cityPlan?.plan?.worn || 0 : 0;
    if (!run && !worn) return;
    const { scale } = state.view;
    ctx.save();
    useWorldTransform();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (worn > 0) {
      const all = cityStreets();
      trace(ctx, all.slice(0, Math.round(all.length * worn)));
      ctx.setLineDash([5 / scale, 6 / scale]);
      ctx.lineWidth = Math.max(3, 1.6 / scale);
      ctx.strokeStyle = 'rgba(74, 58, 44, 0.75)';
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const lanes = run?.change.streetLanes?.streets || [];
    if (lanes.length) {
      const key = lanes.join();
      if (!laneStreets.has(key)) laneStreets.set(key, state.streets.filter((s) => lanes.includes(s.name) && inCity(s)));
      trace(ctx, laneStreets.get(key));
      ctx.lineWidth = Math.max(15, 11 / scale);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.lineWidth = Math.max(12, 8.5 / scale);
      ctx.strokeStyle = PAINT;
      ctx.stroke();
    }
    ctx.restore();
  });

  map.over.push((ctx) => {
    const run = shown();
    if (!run?.movie.built.length) return;
    const { view, width: w, height: h } = state;
    ctx.save();
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    for (const b of run.movie.built) {
      const [x, y] = worldToScreen(view, w, h, b.x, b.y);
      const floors = Math.min(7, 3 + Math.floor(b.homes / 90));
      const bw = Math.max(20, 34 * view.scale);
      const top = y - floors * 6 - 2;
      ctx.fillStyle = '#10262a';
      ctx.fillRect(x - bw / 2 - 1.5, top - 1.5, bw + 3, floors * 6 + 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - bw / 2, top, bw, floors * 6 + 2);
      ctx.fillStyle = map.night > 0.4 ? '#ffc72c' : '#2f8488';
      for (let f = 0; f < floors; f++) for (let k = 0; k < 4; k++) ctx.fillRect(x - bw / 2 + ((k + 0.25) * bw) / 4, top + 2 + f * 6, bw / 8, 3);
      const label = `${b.homes} new homes`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.strokeText(label, x, y + 16);
      ctx.fillStyle = '#10262a';
      ctx.fillText(label, x, y + 16);
    }
    ctx.restore();
  });
}
