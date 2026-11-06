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
  let pulse = null, ship = null, changes = null;
  window.__liveShip = () => ship;
  if (BASE !== null) {
    const poll = async (path, set) => { try { const r = await fetch(BASE + path); if (r.ok) set(await r.json()); } catch (e) {} };
    const pollPulse = () => poll('/api/pulse?days=1', (j) => { pulse = j; });
    const pollShip = () => poll('/api/shipping', (j) => { ship = j && j.shipping; });
    const pollChanges = () => poll('/api/changes', (j) => { changes = (j && j.changes) || []; renderStrip(); });
    pollPulse(); pollShip(); pollChanges(); setInterval(pollPulse, 600000); setInterval(pollShip, 1800000); setInterval(pollChanges, 300000);
  }
  const SITE = onGameSite ? PULSE : '';
  const SHIP_URL = SITE + '/shipping.html';

  // A slim strip at the top of the page: the Corridor Pulse pages, and the latest real changes.
  const STRIP_LINKS = [[SITE + '/', 'Live dashboard'], [SHIP_URL, 'Chokepoint Watch'], [SITE + '/civic.html', 'Civic guide'], [SITE + '/simulator/', 'Economy simulator'], ['https://athousandhouseholds.com', 'The game']];
  let strip = null;
  function renderStrip() {
    if (BASE === null) return;
    if (!strip) { strip = document.createElement('div'); strip.id = 'pulse-strip'; strip.setAttribute('role', 'region'); strip.setAttribute('aria-label', 'Live from Corridor Pulse');
      const st = document.createElement('style'); st.textContent = '#pulse-strip{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;padding:6px max(14px,env(safe-area-inset-left,0px));font-size:12.5px;line-height:1.4;border-bottom:1px solid var(--line,rgba(127,127,127,.3));color:var(--muted,inherit)}#pulse-strip a{color:inherit}#pulse-strip a[aria-current]{color:var(--ink,inherit);font-weight:600}#pulse-strip .lv{color:var(--ink,inherit);min-width:0;flex:1 1 320px}#pulse-strip .lv b{font-weight:600}#pulse-strip .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#d0453a;margin-right:6px;vertical-align:1px}#pulse-strip .lv button{font:inherit;font-size:11.5px;margin-left:6px;cursor:pointer}';
      document.head.appendChild(st); document.body.insertBefore(strip, document.body.firstChild); }
    const here = onPulseSite ? SITE + '/simulator/' : onGameSite ? 'https://athousandhouseholds.com' : '';
    const nav = STRIP_LINKS.map(([h, t]) => '<a href="' + h + '"' + (h === here ? ' aria-current="page"' : '') + (h === here ? '' : ' target="_top"') + '>' + t + '</a>').join('');
    const top = (changes || []).filter((e) => Date.now() - Date.parse(e.t) < 2 * 864e5).slice(0, 2);
    const lv = top.length ? '<span class="lv"><span class="dot" aria-hidden="true"></span><b>Live:</b> ' + top.map((e) => esc(e.title) + (e.sim ? ' <button data-pshock="' + esc(e.sim) + '">Try it</button>' : '')).join(' · ') + '</span>' : '';
    strip.innerHTML = lv + nav;
  }
  if (BASE !== null) { if (document.body) renderStrip(); else document.addEventListener('DOMContentLoaded', renderStrip); }
  // "Try it" in the strip: run the scenario once an economy is open, otherwise say how
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-pshock]'); if (!b) return;
    if (typeof A === 'undefined' || !A || !A.M || !A.M.hh) { if (typeof say === 'function') say('Pick Explore or a role first, then press Try it again.'); return; }
    const x = document.createElement('button'); x.dataset.shock = b.dataset.pshock; x.hidden = true; x.textContent = b.dataset.pshock.startsWith('energy:') ? 'Energy costs up ' + Math.round(+b.dataset.pshock.split(':')[1] * 100) + '% (from Corridor Pulse)' : b.dataset.pshock === 'flood' ? '100-year coastal storm (from Corridor Pulse)' : 'Nor’easter (from Corridor Pulse)';
    document.body.appendChild(x); x.click(); x.remove(); });

  // A link from Chokepoint Watch like /simulator/#shock=energy:1.00 runs that energy shock once the economy is ready.
  let hash = ''; try { hash = decodeURIComponent(location.hash || ''); } catch (e) {}
  { const m = /^#shock=(energy:\d+(?:\.\d+)?|flood|storm)$/.exec(hash); if (m) { const kind = m[1], amp = kind.startsWith('energy:') ? +kind.split(':')[1] : null; let tries = 0;
    const LABEL = amp != null ? 'Energy costs up ' + Math.round(amp * 100) + '% (from Corridor Pulse)' : kind === 'flood' ? '100-year coastal storm (from Corridor Pulse)' : 'Nor’easter (from Corridor Pulse)';
    const SAY = amp != null ? 'Energy costs are up ' + Math.round(amp * 100) + '% for a year, as set on Corridor Pulse. Press Play to watch prices, jobs and rents respond.' : kind === 'flood' ? 'A coastal flood is hitting the shore, as flagged on Corridor Pulse. Press Play to see homes, businesses and rents respond.' : 'A nor’easter is shutting the harbor and ferries, as flagged on Corridor Pulse. Press Play to watch the coast recover.';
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
        bits.push('Oil: Brent $' + b.value.toFixed(0) + ' a barrel, ' + (b.ch90 >= 0 ? '+' : '') + b.ch90.toFixed(0) + '% over 90 days' + (h ? '; NY Harbor heating oil $' + h.value.toFixed(2) + ' a gallon' : '') + '.' + (amp >= 0.05 ? ' <button data-shock="energy:' + amp.toFixed(2) + '">Simulate this oil rise</button>' : '') + ' <a href="' + SHIP_URL + '" target="_blank" rel="noopener">Chokepoint Watch</a>'); }
      const down = ship && ship.traffic ? Object.entries(ship.traffic).filter(([, t]) => t && t.status === 'disrupted').map(([k]) => ({ hormuz: 'Hormuz', bab: 'Bab el-Mandeb', suez: 'Suez', panama: 'Panama', malacca: 'Malacca', taiwan: 'Taiwan Strait', turkish: 'the Turkish Straits', danish: 'the Danish Straits', gibraltar: 'Gibraltar', dover: 'Dover', cape: 'the Cape' }[k] || k)) : [];
      if (down.length) bits.push('Shipping: traffic is down sharply at ' + esc(down.join(', ')) + '.'); }
    if (E.cpi && E.cpi.change != null) bits.push('Real prices in the Boston area: ' + (E.cpi.change >= 0 ? '+' : '') + E.cpi.change.toFixed(1) + '% over a year (' + esc(E.cpi.label) + ').');
    return bits.length ? '<div class="livebox"><b style="color:var(--ink)">Live from Corridor Pulse</b><br>' + bits.join('<br>') + '</div>' : '';
  };
  window.__liveEcon = () => { const E = pulse && pulse.econ; if (!E || !E.unemp) return ''; return '<p class="note"><b style="color:var(--ink)">Latest real numbers:</b> Massachusetts unemployment ' + E.unemp.value.toFixed(1) + '% (' + esc(E.unemp.label) + ')' + (E.cpi && E.cpi.change != null ? '; Boston-area prices ' + (E.cpi.change >= 0 ? '+' : '') + E.cpi.change.toFixed(1) + '% over a year (' + esc(E.cpi.label) + ')' : '') + ', from the BLS via Corridor Pulse.</p>'; };
})();
