// ===== Live data from Corridor Pulse =====
// On the Corridor Pulse site the API is on the same host. On athousandhouseholds.com the game asks
// Corridor Pulse across sites (the API allows those two origins). Anywhere else, nothing is fetched.
(() => {
  // Corridor Pulse's address. After live.athousandhouseholds.com is set up in Netlify, this can change to it;
  // the netlify.app address keeps working either way.
  const PULSE = 'https://roidswarroom.netlify.app';
  const host = location.hostname || '';
  const onPulseSite = /^https?:$/.test(location.protocol) && /^\/simulator\//.test(location.pathname); // the simulator page on Corridor Pulse, any address
  const onGameSite = !onPulseSite && /(^|\.)athousandhouseholds\.(com|org)$/.test(host);
  const BASE = onPulseSite ? '' : onGameSite ? PULSE : null;
  let pulse = null, ship = null, changes = null, world = null, home = null;
  window.__liveShip = () => ship;
  if (BASE !== null) {
    const poll = async (path, set) => { try { const r = await fetch(BASE + path); if (r.ok) set(await r.json()); } catch (e) {} };
    const pollPulse = () => poll('/api/pulse?days=1', (j) => { pulse = j; });
    const pollShip = () => poll('/api/shipping', (j) => { ship = j && j.shipping; relobby(); });
    const pollChanges = () => poll('/api/changes', (j) => { changes = (j && j.changes) || []; renderStrip(); relobby(); });
    const pollWorld = () => poll('/api/world', (j) => { world = j && j.world; markWorld(); relobby(); });
    const pollHome = () => poll('/api/home', (j) => { home = j && j.t ? j : null; markWorld(); relobby(); });
    pollPulse(); pollShip(); pollChanges(); pollWorld(); pollHome(); setInterval(pollPulse, 600000); setInterval(pollShip, 1800000); setInterval(pollChanges, 300000); setInterval(pollWorld, 900000); setInterval(pollHome, 900000);
  }
  const SITE = onGameSite ? PULSE : '';
  const SHIP_URL = SITE + '/shipping.html';

  // ---- running a real-world scenario in the game ----
  const WORLD_NAME = { redsea: 'Red Sea closed', warrisk: 'A wider war abroad', coldsnap: 'Cold snap, gas squeeze', lng: 'Everett LNG offline', portstrike: 'Port strike' };
  const shockLabel = (k) => k.startsWith('energy:') ? 'Energy costs up ' + Math.round(+k.split(':')[1] * 100) + '% (from Corridor Pulse)' : WORLD_NAME[k] ? WORLD_NAME[k] + ' (from Corridor Pulse)' : k === 'flood' ? '100-year coastal storm (from Corridor Pulse)' : 'Nor’easter (from Corridor Pulse)';

  // ---- world events: which of them the real world looks like right now ----
  const CP = { hormuz: 'Hormuz', bab: 'Bab el-Mandeb', suez: 'Suez', panama: 'Panama' };
  function worldSignals() {
    const out = {};
    const tr = (ship && ship.traffic) || {};
    const red = ['bab', 'suez'].filter((k) => tr[k] && tr[k].status === 'disrupted');
    if (red.length) out.redsea = 'Traffic at ' + red.map((k) => CP[k]).join(' and ') + ' is down sharply right now.';
    const top = world && world.risk && world.risk[0], ratio = pulse && pulse.latest && pulse.latest.conflict && pulse.latest.conflict.ratio;
    const hz = tr.hormuz && tr.hormuz.status === 'disrupted';
    if (hz) out.warrisk = 'Shipping through Hormuz is down sharply right now.';
    else if (ratio != null && ratio >= 1.5) out.warrisk = 'Conflict reporting is running ' + ratio.toFixed(1) + '× its weekly average.';
    else if (top && top.score >= 80 && (top.d24 || 0) >= 8) out.warrisk = top.country + '’s risk score jumped to ' + top.score + ' in a day.';
    const g = home && home.grid, wa = (home && home.winter && home.winter.alerts) || [], gd = home && home.garden;
    const cold = wa.find((a) => /cold|chill|freez|winter storm|blizzard/i.test(a.event || ''));
    if (g && g.oilPct >= 3) out.coldsnap = 'New England is burning oil for ' + g.oilPct + '% of its power right now.';
    else if (cold) out.coldsnap = 'The weather service has a ' + cold.event + ' out for Chelsea.';
    else if (gd && gd.tonightLevel === 'hard freeze' && new Date().getMonth() <= 2) out.coldsnap = 'A hard freeze is forecast for Chelsea tonight (' + gd.tonight + '°F).';
    return out;
  }
  window.__liveWorld = worldSignals;
  function markWorld() {
    const box = document.getElementById('world-shocks'); if (!box) return;
    const sig = worldSignals();
    for (const b of box.querySelectorAll('[data-shock]')) {
      const why = sig[b.dataset.shock]; b.classList.toggle('is-live', !!why);
      let w = b.querySelector('.why'); if (why) { if (!w) { w = document.createElement('span'); w.className = 'why'; b.appendChild(w); } w.textContent = 'Live: ' + why; } else if (w) w.remove();
    }
  }
  if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', markWorld);
  const ready = () => typeof A !== 'undefined' && A && A.M && A.M.hh;
  function runShock(k) { const x = document.createElement('button'); x.dataset.shock = k; x.hidden = true; x.textContent = shockLabel(k); document.body.appendChild(x); x.click(); x.remove(); }
  // from the lobby: open the economy (Explore), then run the scenario once it's ready
  function playScenario(k, title) {
    let tries = 0;
    const go = () => { if (!ready()) { if (++tries < 120) setTimeout(go, 250); return; }
      if (typeof setMode === 'function' && typeof MODE !== 'undefined' && !MODE) setMode('explore');
      runShock(k); if (typeof say === 'function') say((title ? title + '. ' : '') + 'Running it in the economy now: press Play to watch prices, jobs and rents respond.');
      setTimeout(() => { const el = document.getElementById('kpis'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 500); };
    go();
  }

  // ---- Chelsea today: today's real numbers plus whatever is happening right now, in one click ----
  function activeShocks() {
    const out = [];
    for (const e of (changes || [])) { if (!e.sim || e.sim.startsWith('energy:') || Date.now() - Date.parse(e.t) > 2 * 864e5) continue; if (!out.includes(e.sim)) out.push(e.sim); }
    const w = worldSignals(); for (const k of ['redsea', 'warrisk', 'coldsnap']) if (w[k] && out.length < 2 && !out.includes(k)) out.push(k);
    return out.slice(0, 2); // one weather scenario and one world event at most; oil comes in through today's numbers
  }
  function playToday() {
    try {
      startMode = 'live'; const st = document.getElementById('s-start'); if (st) st.value = 'live';
      if (place !== 'corridor') { place = 'corridor'; const sp = document.getElementById('s-place'); if (sp) sp.value = 'corridor'; }
      reset(); if (typeof syncControls === 'function') syncControls();
      if (typeof setMode === 'function') setMode('explore');
    } catch (e) { if (typeof say === 'function') say('Couldn’t start from today’s numbers. Pick Explore, then choose “Start from today’s numbers”.'); return; }
    const L = A.live, sh = activeShocks(); sh.forEach(runShock);
    const bits = [];
    if (L) { bits.push('unemployment ' + L.unemp.toFixed(1) + '%', 'prices ' + (L.infl >= 0 ? '+' : '') + L.infl.toFixed(1) + '% over a year', 'mortgages at ' + L.mort.toFixed(2) + '%'); if (L.energy != null && L.energy >= 10) bits.push('oil up ' + Math.round(L.energy) + '%'); }
    if (sh.includes('flood')) bits.push('a coastal flood running'); if (sh.includes('storm')) bits.push('a nor’easter running');
    for (const k of ['redsea', 'warrisk', 'coldsnap']) if (sh.includes(k)) bits.push(WORLD_NAME[k].toLowerCase() + ' running');
    if (typeof say === 'function') say('Chelsea today: ' + (bits.length ? bits.join(', ') : 'the latest real numbers') + '. Press Play to see where it goes.');
    setTimeout(() => { const el = document.getElementById('kpis'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 500);
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-live-today]'); if (b) playToday(); });

  // ---- the strip at the top: the Corridor Pulse pages, and the latest real changes ----
  const STRIP_LINKS = [[SITE + '/', 'Live dashboard'], [SHIP_URL, 'Global Watch'], [SITE + '/civic.html', 'Civic guide'], [SITE + '/simulator/', 'Economy simulator'], ['https://athousandhouseholds.com', 'The game']].concat(onGameSite ? [] : [[SITE + '/games/', 'Arcade']]); // the Arcade's claude.ai games open only for their owner, so the game's own site doesn't point visitors there
  const STRIP_CSS = '#pulse-strip{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 18px;padding:7px max(16px,env(safe-area-inset-right,0px)) 7px max(16px,env(safe-area-inset-left,0px));font-family:var(--f-body,system-ui,sans-serif);font-size:12.5px;line-height:1.4;background:var(--surface,transparent);border-bottom:1px solid var(--line,rgba(127,127,127,.3));color:var(--muted,inherit)}'
    + '#pulse-strip nav{display:flex;flex-wrap:wrap;gap:2px 14px;margin-left:auto}#pulse-strip nav a{color:var(--muted,inherit);text-decoration:none;white-space:nowrap}#pulse-strip nav a:hover{color:var(--ink,inherit);text-decoration:underline}#pulse-strip nav a[aria-current]{color:var(--ink,inherit);font-weight:600}'
    + '#pulse-strip .lv{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;color:var(--ink,inherit);min-width:0;flex:1 1 360px}#pulse-strip .lvk{font-family:var(--f-mono,monospace);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--red,#c0392b);display:inline-flex;align-items:center;gap:6px}'
    + '#pulse-strip .lvk::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor;animation:pspulse 2s ease-in-out infinite}@keyframes pspulse{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){#pulse-strip .lvk::before{animation:none}}'
    + '#pulse-strip .lvi{display:inline-flex;align-items:center;gap:6px;min-width:0}#pulse-strip .lvi+.lvi::before{content:"·";color:var(--muted,inherit);margin-right:4px}'
    + '#pulse-strip button{font:inherit;font-size:11.5px;line-height:1.2;padding:2px 9px;min-height:0;border-radius:999px;border:1px solid var(--accent,currentColor);background:transparent;color:var(--accent,inherit);cursor:pointer}#pulse-strip button:hover{background:var(--accent-soft,transparent)}'
    + '@media (max-width:640px){#pulse-strip nav{margin-left:0;flex-wrap:wrap;gap:2px 16px;max-width:100%}#pulse-strip nav a{padding:6px 0;display:inline-block}#pulse-strip .lvi:nth-child(n+3){display:none}}';
  let strip = null;
  function renderStrip() {
    if (BASE === null || !document.body) return;
    if (!strip) { strip = document.createElement('div'); strip.id = 'pulse-strip'; strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', 'Live from Corridor Pulse');
      const st = document.createElement('style'); st.textContent = STRIP_CSS + LOBBY_CSS; document.head.appendChild(st); document.body.insertBefore(strip, document.body.firstChild); }
    const here = onPulseSite ? SITE + '/simulator/' : onGameSite ? 'https://athousandhouseholds.com' : '';
    const nav = '<nav aria-label="Corridor Pulse">' + STRIP_LINKS.map(([h, t]) => '<a href="' + h + '"' + (h === here ? ' aria-current="page"' : ' target="_top"') + '>' + t + '</a>').join('') + '</nav>';
    const top = (changes || []).filter((e) => Date.now() - Date.parse(e.t) < 2 * 864e5).slice(0, 2);
    const lv = top.length ? '<div class="lv"><span class="lvk">Live</span>' + top.map((e) => '<span class="lvi">' + esc(e.title) + (e.sim ? ' <button data-pshock="' + esc(e.sim) + '">Try it</button>' : '') + '</span>').join('') + '</div>' : '';
    strip.innerHTML = lv + nav;
  }
  if (BASE !== null) { if (document.body) setTimeout(renderStrip, 0); else document.addEventListener('DOMContentLoaded', renderStrip); }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-pshock]'); if (!b) return;
    if (!ready() || (typeof MODE !== 'undefined' && !MODE)) { playScenario(b.dataset.pshock); return; }
    runShock(b.dataset.pshock); });

  // ---- the lobby card: what is really happening, ready to play ----
  const LOBBY_CSS = '.lobby-live{border:1px solid var(--line);border-left:3px solid var(--red);border-radius:10px;background:var(--surface);padding:14px 16px;display:grid;gap:10px;margin:4px 0 6px}'
    + '.lobby-live .ll-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px}.lobby-live.calm{border-left-color:var(--accent)}.lobby-live.calm .ll-k{color:var(--accent)}.lobby-live .ll-k{font-family:var(--f-mono);font-size:var(--fs-xs);letter-spacing:.12em;text-transform:uppercase;color:var(--red)}'
    + '.lobby-live h3{font-family:var(--f-display);font-weight:400;font-size:26px;line-height:1.1;margin:2px 0 0}.lobby-live .ll-src{font-size:var(--fs-s);color:var(--muted)}.lobby-live .ll-src a{color:inherit}'
    + '.lobby-live .ll-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px}.lobby-live .ll-item{display:grid;gap:4px;align-content:start;border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--bg)}'
    + '@media (max-width:640px){.lobby-live .ll-list{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:8px;padding-bottom:4px}.lobby-live .ll-item{flex:0 0 82%;scroll-snap-align:start}}'
    + '.lobby-live .ll-item b{font-weight:600;font-size:15px}.lobby-live .ll-item span{font-size:var(--fs-s);color:var(--muted)}.lobby-live .ll-item button{justify-self:start;margin-top:4px}';
  function lobbyItems() {
    const out = [], seen = new Set();
    for (const e of (changes || [])) { if (!e.sim || Date.now() - Date.parse(e.t) > 2 * 864e5 || seen.has(e.sim)) continue; seen.add(e.sim);
      out.push({ k: e.sim, t: e.title, d: (e.detail ? e.detail + '. ' : '') + (e.sim === 'flood' ? 'Play it as a coastal flood on Chelsea and the waterfront.' : e.sim === 'storm' ? 'Play it as a nor’easter that shuts the harbor.' : 'Play it as an energy shock that lasts a year.') }); }
    const b = ship && ship.prices && ship.prices.brent;
    if (b && b.ch90 != null && b.ch90 >= 5 && !seen.has('energy')) { const amp = Math.min(2, b.ch90 / 100), k = 'energy:' + amp.toFixed(2);
      if (![...seen].some((x) => x.startsWith('energy:'))) out.push({ k, t: 'Oil is up ' + Math.round(b.ch90) + '% in three months', d: 'Brent crude is $' + b.value.toFixed(0) + ' a barrel. Play it as energy costs ' + Math.round(amp * 100) + '% higher for a year.' }); }
    const W = worldSignals();
    const WD = { redsea: 'Play it as the Red Sea staying closed: freight and fuel up, factory parts late for most of a year.', warrisk: 'Play it as a wider war: oil up 40%, travel and business investment pulling back.', coldsnap: 'Play it as a cold snap with a gas squeeze: energy up 60% for a winter.' };
    for (const k of ['redsea', 'warrisk', 'coldsnap']) if (W[k] && out.length < 3 && !seen.has(k)) { seen.add(k); out.push({ k, t: W[k].replace(/ right now\.$/, '.').replace(/\.$/, ''), d: WD[k] }); }
    return out.slice(0, 3);
  }
  window.__liveLobby = () => {
    if (BASE === null || (!changes && !ship)) return '';
    const items = lobbyItems();
    const today = '<button class="primary" data-live-today>Start from Chelsea today</button>';
    if (!items.length) return '<section class="lobby-live calm" aria-label="Right now in Chelsea and Boston"><div class="ll-head"><div><div class="ll-k">Right now · from Corridor Pulse</div><h3>A quiet day in Chelsea</h3></div>' + today + '</div>'
      + '<span class="ll-src">No alerts, flood tides or price shocks right now. Start from today’s real unemployment, prices, rates and oil instead. <a href="' + SITE + '/" target="_top">Live dashboard</a></span></section>';
    return '<section class="lobby-live" aria-label="Right now in Chelsea and Boston"><div class="ll-head"><div><div class="ll-k">Right now · from Corridor Pulse</div><h3>Play what’s really happening</h3></div>' + today + '</div>'
      + '<span class="ll-src">Start from today’s real unemployment, prices, rates and oil, with whatever is happening now, or play one event on its own. Checked every few minutes. <a href="' + SITE + '/" target="_top">Live dashboard</a></span>'
      + '<div class="ll-list">' + items.map((it) => '<div class="ll-item"><b>' + esc(it.t) + '</b><span>' + esc(it.d) + '</span><button data-live-play="' + esc(it.k) + '" data-live-title="' + esc(it.t) + '">Play it</button></div>').join('') + '</div></section>';
  };
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-live-play]'); if (!b) return; playScenario(b.dataset.livePlay, b.dataset.liveTitle); });
  const relobby = () => { if (typeof renderLobby === 'function') try { renderLobby(); } catch (e) {} };

  // A link from Chokepoint Watch like /simulator/#shock=energy:1.00 runs that energy shock once the economy is ready.
  let hash = ''; try { hash = decodeURIComponent(location.hash || ''); } catch (e) {}
  { const m = /^#shock=(energy:\d+(?:\.\d+)?|flood|storm|redsea|warrisk|coldsnap|lng|portstrike)$/.exec(hash); if (m) { const kind = m[1], amp = kind.startsWith('energy:') ? +kind.split(':')[1] : null; let tries = 0;
    const LABEL = shockLabel(kind);
    const SAY = WORLD_NAME[kind] ? WORLD_NAME[kind] + ', as flagged on Corridor Pulse. Press Play to watch prices, jobs and rents respond.' : amp != null ? 'Energy costs are up ' + Math.round(amp * 100) + '% for a year, as set on Corridor Pulse. Press Play to watch prices, jobs and rents respond.' : kind === 'flood' ? 'A coastal flood is hitting the shore, as flagged on Corridor Pulse. Press Play to see homes, businesses and rents respond.' : 'A nor’easter is shutting the harbor and ferries, as flagged on Corridor Pulse. Press Play to watch the coast recover.';
    const go = () => {
      if (typeof A === 'undefined' || !A || !A.M || !A.M.hh) { if (++tries === 4 && typeof say === 'function') say('Pick Explore or a role to start; the scenario from Corridor Pulse runs as soon as the economy is ready.'); if (tries < 2400) setTimeout(go, 500); return; }
      const b = document.createElement('button'); b.dataset.shock = kind; b.hidden = true; b.textContent = LABEL; document.body.appendChild(b); b.click(); b.remove();
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (typeof say === 'function') say(SAY);
    };
    setTimeout(go, 600); } }

  // Today's numbers for "Start from today's numbers": the collector's figures where it has them, otherwise the snapshot built into the page.
  window.__liveData = () => {
    const E = pulse && pulse.econ, L = JSON.parse(JSON.stringify(LIVE_SNAPSHOT));
    if (E) {
      if (E.unemp) L.unemp = { v: E.unemp.value, label: E.unemp.label }; if (E.cpi && E.cpi.change != null) L.infl = { v: E.cpi.change, label: E.cpi.label };
      if (E.rent && E.rent.change != null) L.rent = { v: E.rent.change, label: E.rent.label }; if (E.rate) L.rate = { v: E.rate.value, label: E.rate.label }; if (E.mort) L.mort = { v: E.mort.value, label: E.mort.label };
    }
    const b = ship && ship.prices && ship.prices.brent;
    if (b && b.ch90 != null) L.energy = { v: b.ch90, label: '90 days to ' + new Date(b.date + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), price: b.value };
    return L;
  };
  // Heating oil in New York Harbor, for the winter heating-oil event's wording.
  window.__liveHeat = () => { const h = ship && ship.prices && ship.prices.heat; return h ? { v: h.value, ch90: h.ch90 } : null; };

  const STORMY = /coastal flood|storm surge|hurricane|tropical storm|blizzard|winter storm|high wind|nor.?easter/i;
  window.__liveHTML = () => {
    if ((!pulse && !ship) || !A.M.zones) return '';
    const L = (pulse && pulse.latest) || {}, E = (pulse && pulse.econ) || {}, bits = [];
    const ev = (L.nws || []).filter((x) => STORMY.test(x));
    if (ev.length) { const fl = ev.some((x) => /flood|surge/i.test(x)); bits.push('<b style="color:var(--ink)">Right now:</b> ' + esc(ev.slice(0, 2).join(', ')) + ' around Chelsea and Boston. <button data-shock="' + (fl ? 'flood' : 'storm') + '">Simulate this storm</button>'); }
    else if (L.nws) bits.push('<b style="color:var(--ink)">Right now:</b> no storm warnings around Chelsea and Boston.');
    if (E.unemp) bits.push('Real unemployment in Massachusetts: ' + E.unemp.value.toFixed(1) + '% (' + esc(E.unemp.label) + '). In the simulation: ' + A.M.hist.unemp.at(-1).toFixed(1) + '%.');
    { const b = ship && ship.prices && ship.prices.brent, h = ship && ship.prices && ship.prices.heat;
      if (b && b.ch90 != null) { const amp = Math.min(2, b.ch90 / 100);
        bits.push('Oil: Brent $' + b.value.toFixed(0) + ' a barrel, ' + (b.ch90 >= 0 ? '+' : '') + b.ch90.toFixed(0) + '% over 90 days' + (h ? '; NY Harbor heating oil $' + h.value.toFixed(2) + ' a gallon' : '') + '.' + (amp >= 0.05 ? ' <button data-shock="energy:' + amp.toFixed(2) + '">Simulate this oil rise</button>' : '') + ' <a href="' + SHIP_URL + '" target="_blank" rel="noopener">Global Watch</a>'); }
      const down = ship && ship.traffic ? Object.entries(ship.traffic).filter(([, t]) => t && t.status === 'disrupted').map(([k]) => ({ hormuz: 'Hormuz', bab: 'Bab el-Mandeb', suez: 'Suez', panama: 'Panama', malacca: 'Malacca', taiwan: 'Taiwan Strait', turkish: 'the Turkish Straits', danish: 'the Danish Straits', gibraltar: 'Gibraltar', dover: 'Dover', cape: 'the Cape' }[k] || k)) : [];
      if (down.length) bits.push('Shipping: traffic is down sharply at ' + esc(down.join(', ')) + '.'); }
    if (E.cpi && E.cpi.change != null) bits.push('Real prices in the Boston area: ' + (E.cpi.change >= 0 ? '+' : '') + E.cpi.change.toFixed(1) + '% over a year (' + esc(E.cpi.label) + ').');
    return bits.length ? '<div class="livebox"><b style="color:var(--ink)">Live from Corridor Pulse</b><br>' + bits.join('<br>') + '</div>' : '';
  };
  window.__liveEcon = () => { const E = pulse && pulse.econ; if (!E || !E.unemp) return ''; return '<p class="note"><b style="color:var(--ink)">Latest real numbers:</b> Massachusetts unemployment ' + E.unemp.value.toFixed(1) + '% (' + esc(E.unemp.label) + ')' + (E.cpi && E.cpi.change != null ? '; Boston-area prices ' + (E.cpi.change >= 0 ? '+' : '') + E.cpi.change.toFixed(1) + '% over a year (' + esc(E.cpi.label) + ')' : '') + ', from the BLS via Corridor Pulse.</p>'; };
})();
