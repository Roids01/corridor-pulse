// ===== Challenges: goals to reach with the policy levers, scored at the deadline =====
// Each starts a fixed economy (the same seed every time, so different strategies can be compared fairly), sometimes with a shock.
// Goals are checked against the economy at the start; a side condition keeps the budget honest.
const CH_SEED=20261025;
function chalStats(M){const H=M.hist,last=(k,n)=>{const a=(H[k]||[]).slice(-n);return a.length?a.reduce((x,y)=>x+y,0)/a.length:0;};
  const renters=M.zones?M.hh.filter(h=>h.renter).length:0,ev=(H.evict||[]).slice(-12).reduce((a,b)=>a+b,0)*(12/Math.max(1,Math.min(12,(H.evict||[]).length)));
  const zu=id=>{if(!M.zones)return 0;const z=M.zones.find(x=>x.id===id);return z&&z.lE?z.uE/z.lE*100:0;};
  const mr=M.zones?M.hh.filter(h=>h.renter&&!h.sub):[],sev=mr.length?mr.filter(h=>h.burden>0.5).length/mr.length*100:0;
  let com=0,nw=0;for(const h of M.hh){if(h.emp===null||!h.firm||h.firm.zone<0)continue;com+=Math.min(150,commute(M,h));nw++;}
  return{com:nw?com/nw:0,rn:M.nursesWorking||0,sev,u:last('unemp',3),u12:last('unemp',12),infl:last('infl',3),debt:last('debt',3),rent:last('rent',3)*M.money,evict:renters?ev/renters*1000:0,ngap:last('ngap',12),drive:(M.driveShare||0)*100,zu,cpi:M.cpi,wage:last('wage',3)};}
const CHALLENGES=[
 {id:'evict',level:'Medium',place:'corridor',months:60,title:'Keep families housed',
  brief:'Evictions in Chelsea and Boston’s neighborhoods are running well above what a lawyer and a little help could prevent. Cut them by three quarters within five years, without rents running away or the state’s debt piling up.',
  hint:'Eviction protections help directly. A rent cap lowers rents for tenants who stay but can push up rents for newcomers; more homes ease the pressure.',
  goals:[{txt:s0=>'Evictions at most '+(s0.evict*0.25).toFixed(1)+' a year per 1,000 renting households (a quarter of today’s '+s0.evict.toFixed(1)+')',val:s=>s.evict.toFixed(1),ok:(s,s0)=>s.evict<=s0.evict*0.25},
         {txt:s0=>'Typical rent no more than 18% higher than '+withScale(()=>fmt$(s0.rent/A.M.money)),val:s=>withScale(()=>fmt$(s.rent/A.M.money)),ok:(s,s0)=>s.rent<=s0.rent*1.18}],
  side:{txt:s0=>'Government debt up no more than 6 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=6}},
 {id:'roxbury',level:'Hard',place:'corridor',months:48,title:'Roxbury back to work',
  brief:'Roxbury has the corridor’s highest unemployment. Bring it under 7% (averaged over the last year) within four years, without the rest of the corridor paying for it.',
  hint:'Jobs people can reach matter as much as jobs that exist: transit, training, childcare and where homes and offices get built all count.',
  goals:[{txt:()=>'Roxbury unemployment under 7%',val:s=>s.zu('roxbury').toFixed(1)+'%',ok:s=>s.zu('roxbury')<7},
         {txt:s0=>'Corridor unemployment no higher than '+(s0.u+0.5).toFixed(1)+'%',val:s=>s.u12.toFixed(1)+'%',ok:(s,s0)=>s.u12<=s0.u+0.5}],
  side:{txt:()=>'Government debt up no more than 8 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=8}},
 {id:'nurses',level:'Medium',place:'gb',months:72,title:'Fill the nursing gap',
  brief:'About one hospital nursing post in ten sits empty across Greater Boston, so hospitals hire travel nurses and close beds. Get the share of empty posts under 4% within six years with 15% more nurses at work, and keep prices in check.',
  hint:'New nurses take two years of school and the NCLEX-RN. Safe-staffing ratios raise how many nurses hospitals need.',
  goals:[{txt:()=>'Nursing posts unfilled under 4% (last year’s average)',val:s=>s.ngap.toFixed(1)+'%',ok:s=>s.ngap<4},
         {txt:s0=>'At least 15% more nurses working in hospitals and clinics (from '+Math.round(s0.rn)+' simulated)',val:(s,s0)=>(s.rn/Math.max(1,s0.rn)*100-100>=0?'+':'')+(s.rn/Math.max(1,s0.rn)*100-100).toFixed(0)+'%',ok:(s,s0)=>s.rn>=s0.rn*1.15},
         {txt:()=>'Inflation under 3.5%',val:s=>s.infl.toFixed(1)+'%',ok:s=>s.infl<3.5}],
  side:{txt:()=>'Government debt up no more than 5 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=5}},
 {id:'orange',level:'Easy',place:'corridor',months:12,shock:[[1,'orange']],title:'Get through the Orange Line shutdown',
  brief:'The Orange Line shuts for three months, as it did in 2022, and shuttle buses take over. Keep the corridor moving: average commutes must never get more than 1.8 minutes longer, and unemployment must never rise more than a point.',
  hint:'Watch commutes and who can still reach their jobs. Bus lanes, free fares and remote work all change who gets stranded.',
  track:'maxU',
  goals:[{txt:s0=>'Average commute never above '+(s0.com+1.8).toFixed(1)+' minutes (from '+s0.com.toFixed(1)+')',val:(s,s0,c)=>c.maxCom.toFixed(1)+' min at worst',ok:(s,s0,c)=>c.maxCom<=s0.com+1.8},
         {txt:s0=>'Unemployment never above '+(s0.u+1).toFixed(1)+'%',val:(s,s0,c)=>c.maxU.toFixed(1)+'% at worst',ok:(s,s0,c)=>c.maxU<=s0.u+1}],
  side:{txt:()=>'Government debt up no more than 4 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=4}},
 {id:'traffic',level:'Medium',place:'gb',months:36,title:'Unjam the roads',
  brief:'Most Greater Boston commuters who cross town lines drive. Cut the share who drive by 4 points in three years without costing jobs.',
  hint:'A congestion charge, faster buses and homes near transit all shift trips. Crowded trains push people back to their cars.',
  goals:[{txt:s0=>'Share driving at most '+(s0.drive-4).toFixed(0)+'% (from '+s0.drive.toFixed(0)+'%)',val:s=>s.drive.toFixed(0)+'%',ok:(s,s0)=>s.drive<=s0.drive-4},
         {txt:s0=>'Unemployment no higher than '+(s0.u+2.2).toFixed(1)+'%',val:s=>s.u12.toFixed(1)+'%',ok:(s,s0)=>s.u12<=s0.u+2.2}],
  side:{txt:()=>'Government debt up no more than 5 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=5}},
 {id:'landing',level:'Hard',place:'simple',months:24,shock:[[1,'energy:1.5']],title:'Soft landing',
  brief:'Energy prices jump by half and inflation takes off. Bring inflation back between 0% and 2.5% within two years without unemployment ever passing 6%. You have the interest rate, taxes and spending.',
  hint:'Raising rates cools prices but costs jobs; the central bank’s automatic rule is one answer, but not the only one.',
  track:'maxU',
  goals:[{txt:()=>'Inflation between 0% and 2.5% at the end (no overshoot into falling prices)',val:s=>s.infl.toFixed(1)+'%',ok:s=>s.infl<2.5&&s.infl>=0},
         {txt:()=>'Unemployment never above 6%',val:(s,s0,c)=>c.maxU.toFixed(1)+'% at worst',ok:(s,s0,c)=>c.maxU<=6}],
  side:{txt:()=>'Government debt up no more than 5 points',val:(s,s0)=>(s.debt-s0.debt>=0?'+':'')+(s.debt-s0.debt).toFixed(1),ok:(s,s0)=>s.debt-s0.debt<=5}}
];
let CHAL=null;
function chalStart(id){const d=CHALLENGES.find(c=>c.id===id);if(!d)return;if(CITY&&CITY.on)setCity(false);
  place=d.place;$('s-place').value=place;sizeMult=1;$('s-size').value='1';startMode='typical';$('s-start').value='typical';nextSeed=CH_SEED;reset();
  CHAL={d,t0:A.M.t,s0:chalStats(A.M),maxU:0,done:false,result:null,log:[]};CHAL.maxU=CHAL.s0.u;CHAL.maxCom=CHAL.s0.com;if(playing)$('b-play').click();// paused: set your policies first, then press Play
  logEv(A.M,'Challenge: '+d.title,'good');renderChal();$('chal-card').scrollIntoView({behavior:'smooth',block:'nearest'});}
function chalTick(){const c=CHAL;if(!c||c.done)return;const M=A.M,m=M.t-c.t0;
  for(const[at,k]of c.d.shock||[])if(m===at){applyShock(M,k);if(typeof startShockShadow==='function'&&!B)startShockShadow(k.split(':')[0],k==='orange'?'Orange Line shutdown':'Energy price shock');}
  const s=chalStats(M);if(s.u>c.maxU)c.maxU=s.u;if(s.com>c.maxCom)c.maxCom=s.com;
  if(m>=c.d.months)chalFinish();renderChal();}
function chalEval(){const c=CHAL,s=chalStats(A.M);const g=c.d.goals.map(x=>({txt:x.txt(c.s0),val:x.val(s,c.s0,c),ok:!!x.ok(s,c.s0,c)})),side={txt:c.d.side.txt(c.s0),val:c.d.side.val(s,c.s0,c),ok:!!c.d.side.ok(s,c.s0,c)};
  const met=g.filter(x=>x.ok).length,stars=met===g.length?(side.ok?3:2):met?1:0;return{g,side,stars,s};}
function chalFinish(){const c=CHAL;c.done=true;c.result=chalEval();if(playing)$('b-play').click();
  const N={freeFares:'fare-free transit',busLanes:'bus lanes',mbta3a:'MBTA Communities building',training:'job training',override:'Proposition 2½ overrides',seas:'rising seas',seawall:'a seawall',remote:'remote and hybrid work',freecc:'free community college',dorms:'more dorms',convert:'office-to-home conversions',rentcap:'a rent cap',counsel:'eviction protections',childcare:'affordable childcare',cordon:'a congestion charge',nursing:'more nurses trained',ratios:'safe-staffing ratios'};
  const L={incomeTax:'income tax',corpTax:'corporate tax',gov:'government spending',benefit:'unemployment benefit',ubi:'basic income',minWage:'minimum wage',rate:'interest rate'};
  c.policy=Object.entries(A.P).filter(([k,v])=>DEFAULTS[k]!==v&&typeof v!=='object').map(([k,v])=>N[k]?(v?N[k]:'no '+N[k]):k==='auto'?(v?'automatic interest rate':'interest rate set by hand'):k==='arrivals'?'newcomers from abroad: '+['few','typical','many'][v]:L[k]?L[k]+' '+v+'%':k).join(', ');}
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
let CHAL_FOLD=false;// once you start the economy running, the challenge list folds to one line until you ask for it
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-chal-show],[data-free-play],#b-play');if(!t)return;if(t.dataset.chalShow!==undefined)CHAL_FOLD=t.dataset.chalShow!=='1';else if(!CHAL)CHAL_FOLD=true;renderChal();});
function renderChal(){const el=$('chal-card');if(!el)return;const c=CHAL;
  if(!c&&CHAL_FOLD){const html='<div class="chal-fold"><b>Challenges</b> <span class="note">'+CHALLENGES.length+' goals to reach with the policy levers, each on a clock.</span><button data-chal-show="1">Show challenges</button></div>';if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}return;}
  if(!c){const html=(A.M&&A.M.t>=1&&MODE==='explore'?'<div class="row" style="justify-content:flex-end"><button data-chal-show="0">Hide challenges</button></div>':'')+'<div class="rhead"><h2>Start with a challenge</h2></div><p class="note">Reach a goal with the policy levers before time runs out. Each starts the same economy every time, so you can try different strategies and compare.</p><div class="chal-list">'+
      CHALLENGES.map(d=>'<div class="chal-item"><div><b>'+esc(d.title)+'</b> <span class="chal-meta">'+esc(d.level)+' · '+esc(PLACES[d.place].name)+' · '+(d.months/12)+' year'+(d.months===12?'':'s')+'</span><br><span class="note">'+esc(d.brief)+'</span></div><button data-chal="'+d.id+'">Start</button></div>').join('')+'</div><div class="chal-free"><b>Or just play.</b> <span class="note">Run Chelsea and its neighbors, pull the policy levers, and see what happens.</span><button class="primary" data-free-play>Run the economy</button></div>';
    if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}return;}
  const m=A.M.t-c.t0,left=Math.max(0,c.d.months-m),r=c.done?c.result:chalEval();
  const row=x=>'<li class="'+(x.ok?'ok':'no')+'"><span>'+(x.ok?'✓':'✗')+'</span> '+esc(x.txt)+' <b>'+esc(x.val)+'</b></li>';
  const html='<div class="rhead"><h2>'+esc(c.d.title)+'</h2><div class="row">'+(c.done?'<button data-chal-print>Printable summary</button><button data-chal="'+c.d.id+'">Try again</button>':'')+'<button data-chal-quit>'+(c.done?'All challenges':'Give up')+'</button></div></div>'+
    (c.done?'<p class="chal-result">'+stars(r.stars)+' '+(r.stars===3?'Every goal met, within budget.':r.stars===2?'Every goal met, but over budget.':r.stars===1?'Some goals met.':'No goals met this time.')+'</p>':'<p class="note">'+esc(c.d.brief)+'</p><div class="chal-bar"><i style="width:'+Math.min(100,m/c.d.months*100)+'%"></i></div><p class="note">'+(m===0?'<b>Paused.</b> Set your policies, then press Play. ':'')+left+' month'+(left===1?'':'s')+' left. '+esc(c.d.hint)+'</p>')+
    '<ul class="chal-goals">'+r.g.map(row).join('')+row(r.side)+'</ul>'+(c.done&&c.policy?'<p class="note">Your policy at the end: '+esc(c.policy)+'.</p>':'');
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}}
function chalPrint(){const c=CHAL;if(!c||!c.result)return;const r=c.result;let el=$('printview');if(!el){el=document.createElement('div');el.id='printview';el.className='printview';document.body.appendChild(el);}
  el.innerHTML='<div class="pv-bar"><button id="pv-print" class="primary">Print or save as PDF</button><button id="pv-close">Close</button></div><article class="pv-page"><header><div class="pv-kicker">A Thousand Households · Challenge · '+esc(PLACES[c.d.place].name)+'</div><h1>'+esc(c.d.title)+' '+stars(r.stars)+'</h1><p>'+esc(c.d.brief)+'</p></header>'+
    '<table class="pv-t"><thead><tr><th>Goal</th><th>Result</th><th></th></tr></thead><tbody>'+r.g.concat([r.side]).map(x=>'<tr><td>'+esc(x.txt)+'</td><td>'+esc(x.val)+'</td><td>'+(x.ok?'Met':'Missed')+'</td></tr>').join('')+'</tbody></table>'+
    '<h3>Policy at the end</h3><p>'+esc(c.policy||'No changes from the defaults')+'</p><h3>What happened</h3><ul>'+A.M.events.filter(e=>e.t>=c.t0).slice(0,12).map(e=>'<li>'+esc(when(e.t))+': '+esc(e.txt)+'</li>').join('')+'</ul>'+
    '<footer><p>Same starting economy every time (seed '+CH_SEED+'), so results can be compared between strategies. A model for building intuition, not a forecast.</p></footer></article>';el.hidden=false;document.body.classList.add('printing');}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;const s=t.closest('[data-chal]');if(s){chalStart(s.dataset.chal);return;}
  if(t.closest('[data-chal-quit]')){CHAL=null;renderChal();return;}if(t.closest('[data-chal-print]'))chalPrint();});

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-free-play]');if(!t)return;if(!playing)$('b-play').click();const k=$('kpis');if(k)k.scrollIntoView({behavior:'smooth',block:'start'});});
