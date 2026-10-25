// ===== Street map and live MBTA (site version only) =====
(function(){
  if(!window.L)return;
  const card=$('mapcard'),cv=$('map');
  const wrap=document.createElement('div');wrap.className='mapwrap';cv.parentNode.insertBefore(wrap,cv);
  const leafEl=document.createElement('div');leafEl.id='leaf';wrap.appendChild(leafEl);wrap.appendChild(cv);cv.classList.add('over');
  const tg=document.createElement('div');tg.className='maptoggles';
  tg.innerHTML='<label><input type="checkbox" id="t-streets" checked> Streets</label><label><input type="checkbox" id="t-mbta" checked> Live MBTA</label><span id="mbta-status"></span>';
  card.querySelector('.maphead').appendChild(tg);
  const note=card.querySelector('.note');if(note)note.innerHTML='Drag and zoom the map. Hover a place for its numbers, or click it to follow it. Each dot is a household, standing for about <span class="dotscale">120</span> real ones. Coloured circles are MBTA trains and buses where they are right now.';
  let map=null,netShown=null;
  const BOUNDS={corridor:[[42.3026,-71.114],[42.4142,-70.986]],gb:[[41.6,-71.95],[42.85,-70.6]]};
  function fitNet(){const n=A.M.net||'corridor';netShown=n;map.fitBounds(BOUNDS[n]||BOUNDS.corridor,{padding:[6,6]});}
  function ensure(){if(map||card.hidden)return;
    map=L.map(leafEl,{zoomControl:true,scrollWheelZoom:false,zoomSnap:0.25,zoomAnimation:false,attributionControl:true});
    fitNet();
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors · MBTA'}).addTo(map);
    MAPM.leaf=map;MAPM.viewKey=null;
    map.on('move zoom resize viewreset',()=>{MAPM.viewKey=null;});
    map.on('mousemove',e=>{const zi=zoneAtXY(e.containerPoint.x,e.containerPoint.y);MAPM.hover=zi;const v=vehicleNear(e.containerPoint);if(v){showVehicleTip(e.originalEvent,v);}else mapTip(e.originalEvent,zi);leafEl.style.cursor=zi>=0?'pointer':'';});
    map.on('mouseout',()=>{MAPM.hover=-1;$('tip').hidden=true;});
    map.on('click',e=>{const zi=zoneAtXY(e.containerPoint.x,e.containerPoint.y);MAPM.sel=zi===MAPM.sel?-1:zi;renderZoneCard();});
    startMBTA();}
  window.__onMapShown=()=>{setTimeout(()=>{ensure();if(map){map.invalidateSize();if((A.M.net||'corridor')!==netShown){fitNet();MB.vehicles=[];MB.alerts=[];poll();pollAlerts();renderAlerts();}MAPM.viewKey=null;}},0);};
  window.__onMapShown();
  $('t-streets').onchange=e=>{MAPM.streets=e.target.checked;leafEl.classList.toggle('nostreets',!e.target.checked);};
  $('t-mbta').onchange=e=>{MB.on=e.target.checked;if(MB.on){poll();pollAlerts();}renderStatus();renderAlerts();};
  // ---- MBTA ----
  const MB={on:true,vehicles:[],shapes:[],alerts:[],at:0,err:false,timer:null};
  // the MBTA's own route ids for the Silver Line differ from their public names
  const SL_ID={'741':'SL1','742':'SL2','743':'SL3','746':'SLW','749':'SL5','751':'SL4'},SL_BACK=Object.fromEntries(Object.entries(SL_ID).map(([a,b])=>[b,a]));
  const KEYBUS=(typeof BUS_ROUTES!=='undefined'?BUS_ROUTES:[]).filter(r=>r.kind==='key'||r.kind==='sl').map(r=>[r.id,r.name,r.kind==='sl'?'#7C878E':'#FFC72C']);
  const ROUTES=[['Red','Red Line','#DA291C'],['Orange','Orange Line','#ED8B00'],['Blue','Blue Line','#003DA5'],['Green-B','Green Line B','#00843D'],['Green-C','Green Line C','#00843D'],['Green-D','Green Line D','#00843D'],['Green-E','Green Line E','#00843D'],['SL3','Silver Line 3','#7C878E']].concat(KEYBUS.filter(r=>r[0]!=='SL3'));
  const ROUTES_GB=[['Red','Red Line','#DA291C'],['Mattapan','Mattapan trolley','#DA291C'],['Orange','Orange Line','#ED8B00'],['Blue','Blue Line','#003DA5'],['Green-B','Green Line B','#00843D'],['Green-C','Green Line C','#00843D'],['Green-D','Green Line D','#00843D'],['Green-E','Green Line E','#00843D'],['SL3','Silver Line 3','#7C878E']].concat(KEYBUS.filter(r=>r[0]!=='SL3'))
    .concat(Object.keys(NET_GB.lines).filter(l=>/^CR-/.test(l)).map(l=>[l,NET_GB.lines[l].name,'#80276C']));
  const routes=()=>A.M.net==='gb'?ROUTES_GB:ROUTES;
  const COL=Object.fromEntries(ROUTES.concat(ROUTES_GB).map(r=>[r[0],r[2]])),NAME=Object.fromEntries(ROUTES.concat(ROUTES_GB).map(r=>[r[0],r[1]]));
  const key=(window.CONFIG&&window.CONFIG.mbta&&window.CONFIG.mbta.apiKey)||'';
  const api=(path,params)=>{const q=new URLSearchParams(params);if(key)q.set('api_key',key);return fetch('https://api-v3.mbta.com'+path+'?'+q,{headers:{Accept:'application/vnd.api+json'}}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();});};
  function decode(str){let i=0,lat=0,lng=0;const out=[];while(i<str.length){let b,sh=0,r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5;}while(b>=32);lat+=(r&1)?~(r>>1):(r>>1);sh=0;r=0;do{b=str.charCodeAt(i++)-63;r|=(b&31)<<sh;sh+=5;}while(b>=32);lng+=(r&1)?~(r>>1):(r>>1);out.push([lng/1e5,lat/1e5]);}return out;}
  async function loadShapes(){for(const[r]of ROUTES){try{const j=await api('/shapes',{'filter[route]':r});for(const s of j.data||[])if(s.attributes&&s.attributes.polyline)MB.shapes.push({route:r,pts:decode(s.attributes.polyline)});}catch(e){}}}
  async function poll(){if(!MB.on||document.hidden)return;
    try{const j=await api('/vehicles',{'filter[route]':routes().map(r=>SL_BACK[r[0]]||r[0]).join(',')});
      MB.vehicles=(j.data||[]).map(v=>({route:v.relationships&&v.relationships.route&&v.relationships.route.data?(SL_ID[v.relationships.route.data.id]||v.relationships.route.data.id):'',lat:v.attributes.latitude,lon:v.attributes.longitude,bearing:v.attributes.bearing||0,status:v.attributes.current_status||'',label:v.attributes.label||''})).filter(v=>v.lat&&v.lon);
      MB.at=Date.now();MB.err=false;}catch(e){MB.err=true;}
    renderStatus();}
  // ---- real service alerts ----
  const EFFECTS={SHUTTLE:'shut',SUSPENSION:'shut',STATION_CLOSURE:'slow',DELAY:'slow',DETOUR:'slow',SERVICE_CHANGE:'slow',REDUCED_SERVICE:'slow'};
  async function pollAlerts(){if(!MB.on||document.hidden)return;
    try{const R=new Set(routes().map(r=>r[0]));const j=await api('/alerts',{'filter[route]':[...R].map(r=>SL_BACK[r]||r).join(','),'filter[datetime]':'NOW'});
      MB.alerts=(j.data||[]).map(a=>{const at=a.attributes||{};const routes=[...new Set((at.informed_entity||[]).map(e=>SL_ID[e.route]||e.route).filter(r=>R.has(r)))];return{id:a.id,effect:at.effect,kind:EFFECTS[at.effect],routes,header:at.short_header||at.header||'',sev:at.severity||0};}).filter(a=>a.kind&&a.routes.length).sort((a,b)=>b.sev-a.sev).slice(0,4);}
    catch(e){MB.alerts=[];}
    renderAlerts();}
  const al=document.createElement('div');al.id='mbta-alerts';al.className='alerts';$('maplegend').after(al);
  function renderAlerts(){if(!MB.on||!MB.alerts.length){al.innerHTML='';return;}
    al.innerHTML='<b>MBTA alerts right now</b>'+MB.alerts.map((a,i)=>'<div class="alert"><span><i style="background:'+COL[a.routes[0]]+'"></i>'+esc(a.routes.map(r=>NAME[r]).join(', '))+' · '+esc(a.header.length>140?a.header.slice(0,137)+'…':a.header)+'</span><button data-alert="'+i+'">Simulate this</button></div>').join('');}
  al.addEventListener('click',e=>{const b=e.target.closest('[data-alert]');if(!b)return;const a=MB.alerts[+b.dataset.alert];if(!a||!A.M.zones)return;
    for(const r of a.routes){const kind='line:'+r+':'+a.kind+':1';applyShock(A.M,kind);if(B)applyShock(B.M,kind);}
    dirty=true;renderAll();say('Simulating today’s '+a.routes.map(r=>NAME[r]).join(' and ')+' disruption for a month. Watch the commute layer.');});
  function renderStatus(){const el=$('mbta-status');if(!MB.on){el.textContent='';return;}
    el.textContent=MB.err?'MBTA feed unavailable right now':MB.at?MB.vehicles.length+' vehicles · '+new Date(MB.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Loading MBTA…';}
  function startMBTA(){poll();pollAlerts();MB.timer=setInterval(poll,30000);setInterval(pollAlerts,300000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){poll();pollAlerts();}});}
  function vehicleNear(cp){if(!MB.on||!map)return null;let best=null,bd=10;for(const v of MB.vehicles){const p=map.latLngToContainerPoint([v.lat,v.lon]);const d=Math.hypot(p.x-cp.x,p.y-cp.y);if(d<bd){bd=d;best=v;}}return best;}
  function showVehicleTip(e,v){const tip=$('tip');tip.hidden=false;const st={IN_TRANSIT_TO:'moving',STOPPED_AT:'stopped',INCOMING_AT:'arriving'}[v.status]||'';
    tip.textContent=(NAME[v.route]||v.route)+(v.label?' · '+v.label:'')+(st?' · '+st:'');const w=tip.offsetWidth;tip.style.left=Math.min(window.innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY-36)+'px';}
  MAPM.extra={
    under(ctx){updLegend();drawSchematic(ctx,A.M);return;ctx.lineCap='round';ctx.lineJoin='round';
      for(const s of MB.shapes){const st=lineState(A.M,s.route);ctx.strokeStyle=st?TOK['--red']:(COL[s.route]||'#888');ctx.setLineDash(st?[7,6]:[]);ctx.globalAlpha=st?0.9:0.75;ctx.lineWidth=s.route==='111'||s.route==='SL3'?2.5:4;ctx.beginPath();s.pts.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}ctx.setLineDash([]);ctx.globalAlpha=1;},
    over(ctx){if(!MB.on)return;const gb=A.M.net==='gb';for(const v of MB.vehicles){if(gb&&/^CR-/.test(v.route)&&MAPM.leaf&&MAPM.leaf.getZoom()<10)continue;const[x,y]=MAPM.proj([v.lon,v.lat]);const c=COL[v.route]||'#888';
      ctx.save();ctx.translate(x,y);ctx.rotate((v.bearing||0)*Math.PI/180);ctx.fillStyle=c;ctx.strokeStyle='#fff';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,-3);ctx.lineTo(-5,-3);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(0,0,gb?4:5.5,0,7);ctx.fill();ctx.stroke();ctx.restore();}}};
  // ---- live data from Corridor Pulse (weather alerts and economic numbers) ----
  let pulse=null;
  async function pollPulse(){try{const r=await fetch('/api/pulse?days=1');if(r.ok)pulse=await r.json();}catch(e){}}
  pollPulse();setInterval(pollPulse,600000);
  // today's numbers for "Start from today's numbers": the collector's figures where it has them, otherwise the snapshot built into the page
  window.__liveData=()=>{const E=pulse&&pulse.econ,L=JSON.parse(JSON.stringify(LIVE_SNAPSHOT));if(!E)return L;
    if(E.unemp)L.unemp={v:E.unemp.value,label:E.unemp.label};if(E.cpi&&E.cpi.change!=null)L.infl={v:E.cpi.change,label:E.cpi.label};
    if(E.rent&&E.rent.change!=null)L.rent={v:E.rent.change,label:E.rent.label};if(E.rate)L.rate={v:E.rate.value,label:E.rate.label};if(E.mort)L.mort={v:E.mort.value,label:E.mort.label};return L;};
  const STORMY=/coastal flood|storm surge|hurricane|tropical storm|blizzard|winter storm|high wind|nor.?easter/i;
  window.__liveHTML=()=>{if(!pulse||!A.M.zones)return'';const L=pulse.latest||{},E=pulse.econ||{},bits=[];
    const ev=(L.nws||[]).filter(x=>STORMY.test(x));
    if(ev.length){const fl=ev.some(x=>/flood|surge/i.test(x));bits.push('<b style="color:var(--ink)">Right now:</b> '+esc(ev.slice(0,2).join(', '))+' around Chelsea and Boston. <button data-shock="'+(fl?'flood':'storm')+'">Simulate this storm</button>');}
    else if(L.nws)bits.push('<b style="color:var(--ink)">Right now:</b> no storm warnings around Chelsea and Boston.');
    if(E.unemp)bits.push('Real unemployment in Massachusetts: '+E.unemp.value.toFixed(1)+'% ('+esc(E.unemp.label)+'). In the simulation: '+A.M.hist.unemp.at(-1).toFixed(1)+'%.');
    if(E.cpi&&E.cpi.change!=null)bits.push('Real prices in the Boston area: '+(E.cpi.change>=0?'+':'')+E.cpi.change.toFixed(1)+'% over a year ('+esc(E.cpi.label)+').');
    return bits.length?'<div class="livebox"><b style="color:var(--ink)">Live from Corridor Pulse</b><br>'+bits.join('<br>')+'</div>':'';};
  window.__liveEcon=()=>{const E=pulse&&pulse.econ;if(!E||!E.unemp)return'';return'<p class="note"><b style="color:var(--ink)">Latest real numbers:</b> Massachusetts unemployment '+E.unemp.value.toFixed(1)+'% ('+esc(E.unemp.label)+')'+(E.cpi&&E.cpi.change!=null?'; Boston-area prices '+(E.cpi.change>=0?'+':'')+E.cpi.change.toFixed(1)+'% over a year ('+esc(E.cpi.label)+')':'')+', from the BLS via Corridor Pulse.</p>';};
  // legend line for transit
  const lg=document.createElement('div');lg.className='maplegend transit';lg.innerHTML=ROUTES.map(r=>'<span class="k"><b class="dot" style="background:'+r[2]+';opacity:1;width:9px;height:9px;border:1.5px solid #fff;box-sizing:content-box"></b>'+r[1]+'</span>').join('');
  $('maplegend').after(lg);
  function updLegend(){const k=transitLegend();if(lg.dataset.k!==k){lg.dataset.k=k;lg.innerHTML=k;}}
})();
