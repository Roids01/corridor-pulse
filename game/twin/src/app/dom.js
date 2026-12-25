// Small helpers for building the panels. Text always goes in as text.
export const $ = (id) => document.getElementById(id);

export function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-') && v != null) { node.setAttribute(k, String(v)); continue; }
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style') Object.assign(node.style, v);
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}

export const num = (n) => Math.round(n).toLocaleString('en-US');
export const pct = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const money = (n) => `$${num(n)}`;
export const signed = (x, digits = 1) => { const t = Math.abs(x).toFixed(digits); return Number(t) === 0 ? t : `${x > 0 ? '+' : '−'}${t}`; };

export function clock(seconds) {
  const m = Math.floor(seconds / 60) % 1440;
  const hour = Math.floor(m / 60);
  return `${hour % 12 || 12}:${String(m % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function formatDate(iso) {
  if (!iso) return 'date unknown';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function routeChip(route) {
  return h('span', { class: 'chip', style: { background: route.color, color: route.textColor || '#fff' } }, route.name.replace(/ Line$/, ''));
}

// Horizontal bars: rows of { label, value, text, note }. Long lists fold.
export function bars(rows, { max = Math.max(...rows.map((r) => Math.abs(r.value))), color = 'var(--harbor)' } = {}) {
  return h('div', { class: 'bars' }, rows.map((r) => h(r.onclick ? 'button' : 'div', { class: 'bar', type: r.onclick && 'button', onclick: r.onclick, title: r.title },
    h('span', { class: 'bar-label' }, r.label),
    h('span', { class: 'bar-track' }, h('span', { class: 'bar-fill', style: { width: `${max ? (Math.abs(r.value) / max) * 100 : 0}%`, background: r.color || color } })),
    h('span', { class: 'bar-value' }, r.text),
  )));
}
