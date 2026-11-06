// ===== Compare two policies: the same economy run forward twice, without and with one policy =====
// Both futures start from this month with the same people and the same luck, so the gap between them is the
// policy. A second pair with different luck checks the result: a difference counts as sure only when both agree.
const DUEL_PRESETS=[
  {k:'rentcap',l:'Cap rent increases',on:P=>{P.rentcap=true;},off:P=>{P.rentcap=false;},need:'zones'},
  {k:'counsel',l:'Eviction protections',on:P=>{P.counsel=true;},off:P=>{P.counsel=false;},need:'zones'},
  {k:'vouchers',l:'More rental vouchers',on:P=>{P.vouchers=true;},off:P=>{P.vouchers=false;},need:'zones'},
  {k:'mbta3a',l:'Build under the MBTA Communities law',on:P=>{P.mbta3a=true;},off:P=>{P.mbta3a=false;},need:'gb'},
  {k:'childcare',l:'Affordable childcare',on:P=>{P.childcare=true;},off:P=>{P.childcare=false;}},
  {k:'freeFares',l:'Fare-free transit',on:P=>{P.freeFares=true;},off:P=>{P.freeFares=false;},need:'zones'},
  {k:'training',l:'Job training for people out of work',on:P=>{P.training=true;},off:P=>{P.training=false;}},
  {k:'nursing',l:'Train more nurses',on:P=>{P.nursing=true;},off:P=>{P.nursing=false;}},
  {k:'ubi',l:'Basic income (10% of the average wage)',on:P=>{P.ubi=10;},off:P=>{P.ubi=0;}},
  {k:'minWage',l:'Minimum wage up by a third',on:P=>{P.minWage=Math.min(100,Math.round(DEFAULTS.minWage*4/3));},off:P=>{P.minWage=DEFAULTS.minWage;}},
  {k:'tax',l:'Income tax 5 points higher',on:P=>{P.incomeTax=DEFAULTS.incomeTax+5;},off:P=>{P.incomeTax=DEFAULTS.incomeTax;}},
  {k:'gov',l:'Government spending 5 points higher',on:P=>{P.gov=DEFAULTS.gov+5;},off:P=>{P.gov=DEFAULTS.gov;}}];
// what we measure each month; good: which way is better for people (null: neither)
const DUEL_METRICS=[
  {k:'u',l:'Unemployment',fmt:v=>v.toFixed(1)+'%',dfmt:v=>sgnD(v,1)+' pts',good:-1},
  {k:'rent',l:'Typical rent',fmt:v=>'$'+Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0,'$'),good:-1,zones:true},
  {k:'burden',l:'Renters paying over 30% of income',fmt:v=>Math.round(v)+'%',dfmt:v=>sgnD(v,1)+' pts',good:-1,zones:true},
  {k:'evict',l:'Evictions from now on',fmt:v=>Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0),good:-1,zones:true},
  {k:'low',l:'Lowest-income fifth: money left each month',fmt:v=>'$'+Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0,'$'),good:1},
  {k:'mid',l:'Middle fifth: money left each month',fmt:v=>'$'+Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0,'$'),good:1},
  {k:'infl',l:'Inflation',fmt:v=>v.toFixed(1)+'%',dfmt:v=>sgnD(v,1)+' pts',good:-1},
  {k:'built',l:'New homes built',fmt:v=>Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0),good:1,zones:true},
  {k:'hprice',l:'Typical home price',fmt:v=>'$'+Math.round(v/1000).toLocaleString('en-US')+'k',dfmt:v=>sgnD(v/1000,0,'$')+'k',good:null,zones:true},
  {k:'gini',l:'Inequality (Gini)',fmt:v=>v.toFixed(3),dfmt:v=>sgnD(v,3),good:-1},
  {k:'debt',l:'Government debt (% of a year’s output)',fmt:v=>v.toFixed(0)+'%',dfmt:v=>sgnD(v,1)+' pts',good:-1},
  {k:'pop',l:'Households in the region',fmt:v=>Math.round(v).toLocaleString('en-US'),dfmt:v=>sgnD(v,0),good:null}];
function sgnD(v,d,pre){const a=Math.abs(v),s=(pre||'')+(d===0?Math.round(a).toLocaleString('en-US'):a.toFixed(d));return(v>0?'+':v<0?'−':'±')+s;}
function duelMeasure(M,t0Evict){const H=M.hist,last=(a,k)=>{const s=(a||[]).slice(-(k||1));return s.length?s.reduce((x,y)=>x+y,0)/s.length:0;},money=M.money;
  const G=groups(M);let rn=0,rb=0;for(const h of M.hh)if(h.renter&&!h.sub&&!h.dbl&&(h.gross||0)>0){rn++;if(h.burden>0.3)rb++;}
  return{t:M.t,u:last(H.unemp,3),rent:last(H.rent,3)*money,burden:rn?rb/rn*100:0,evict:(M.evictions||0)-t0Evict,low:G.low.inc*money,mid:G.mid.inc*money,infl:last(H.infl,6),built:M.builtAll||0,hprice:last(H.hprice,3)*money,gini:last(H.gini,3),debt:last(H.debt,3),pop:M.hh.length};}
let DUEL={k:'rentcap',pref:'rentcap',years:5,run:null,res:null};
function duelAvail(M){const z=!!M.zones,gb=M.net==='gb'||M.net==='ma';return DUEL_PRESETS.filter(p=>!p.need||(p.need==='zones'&&z)||(p.need==='gb'&&gb));}
function duelStart(){if(!A)return;const M=A.M,pr=DUEL_PRESETS.find(p=>p.k===DUEL.k);if(!pr)return;
  const PA=Object.assign({},A.P),PB=Object.assign({},A.P);pr.off(PA);pr.on(PB);
  const months=DUEL.years*12,e0=M.evictions||0;
  const mk=(m,P)=>{const c=cloneModel(m);c.dead=[];return{M:c,P:Object.assign({},P),s:[duelMeasure(c,e0)]};};
  const X=perturb(cloneModel(M));
  DUEL.run={pr,months,done:0,t0:M.t,e0,pairs:[[mk(M,PA),mk(M,PB)],[mk(X,PA),mk(X,PB)]],pair:0,id:Math.random()};DUEL.res=null;renderDuel();duelTick(DUEL.run.id);}
function duelTick(id){const R=DUEL.run;if(!R||R.id!==id)return;const pair=R.pairs[R.pair];const t1=performance.now();
  while(performance.now()-t1<40&&R.done<R.months){for(const r of pair){step(r.M,r.P);if((r.M.t-R.t0)%3===0||R.done===R.months-1)r.s.push(duelMeasure(r.M,R.e0));}R.done++;}
  if(R.done>=R.months){if(R.pair===0){R.pair=1;R.done=0;DUEL.res=duelResult(R);}else{DUEL.res=duelResult(R,true);DUEL.run=null;renderDuel();return;}}
  renderDuelProgress();setTimeout(()=>duelTick(id),0);}
// the final six months of each run, compared
function duelResult(R,both){const mets=DUEL_METRICS.filter(m=>!m.zones||A.M.zones),end=s=>{const x=s.slice(-3);const o={};for(const m of mets)o[m.k]=x.reduce((a,v)=>a+v[m.k],0)/x.length;return o;};
  const [a1,b1]=R.pairs[0],e1a=end(a1.s),e1b=end(b1.s);let e2a=null,e2b=null;if(both){e2a=end(R.pairs[1][0].s);e2b=end(R.pairs[1][1].s);}
  const rows=mets.map(m=>{const d1=e1b[m.k]-e1a[m.k],d2=both?e2b[m.k]-e2a[m.k]:null,scale=Math.max(1e-9,Math.abs(e1a[m.k])),small=Math.abs(d1)/scale<0.004&&Math.abs(d1)<(m.k==='u'||m.k==='infl'||m.k==='burden'?0.15:m.k==='gini'?0.002:m.k==='debt'?0.3:0.5);
    const agree=both?(Math.sign(d1)===Math.sign(d2)&&!small):null;return{m,a:e1a[m.k],b:e1b[m.k],d:d1,small,agree};});
  return{id:R.id+(both?'b':'a'),pr:R.pr,years:R.months/12,rows,series:{a:a1.s,b:b1.s},both};}
function duelHeadline(res){const good=res.rows.filter(r=>r.m.good&&!r.small&&r.agree!==false).sort((x,y)=>Math.abs(y.d/(Math.abs(y.a)||1))-Math.abs(x.d/(Math.abs(x.a)||1))).slice(0,3);
  if(!good.length)return'Over '+res.years+' years, <b>'+esc(res.pr.l.toLowerCase())+'</b> barely moves the big numbers here.';
  const bit=r=>{const better=Math.sign(r.d)===r.m.good;return'<span class="'+(better?'dg':'db')+'">'+esc(r.m.l.toLowerCase().replace(/: money left each month/,'’s money left'))+' '+r.m.dfmt(r.d)+'</span>';};
  return'After '+res.years+' years with <b>'+esc(res.pr.l.toLowerCase())+'</b>: '+good.map(bit).join(', ')+'.';}
function duelChart(res,k,label){const a=res.series.a.map(s=>s[k]),b=res.series.b.map(s=>s[k]),all=a.concat(b),lo=Math.min(...all),hi=Math.max(...all),W=260,H=74,n=a.length;
  if(!n||!isFinite(lo))return'';const pad=(hi-lo)*0.1||Math.abs(hi)*0.05||1,Y=v=>H-6-((v-(lo-pad))/((hi+pad)-(lo-pad)))*(H-14),X=i=>(i/(Math.max(1,n-1)))*W;
  const path=s=>s.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+','+Y(v).toFixed(1)).join('');
  return'<figure class="dchart"><figcaption>'+esc(label)+'</figcaption><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(label)+' without and with the policy"><path d="'+path(a)+'" class="la"/><path d="'+path(b)+'" class="lb"/></svg><div class="dyrs"><span>now</span><span>'+res.years+' yrs</span></div></figure>';}
function renderDuelProgress(){const R=DUEL.run,el=$('duel-prog');if(!R||!el)return;const tot=R.months*2,done=R.pair*R.months+R.done;el.innerHTML='<div class="dbar"><i style="width:'+Math.round(done/tot*100)+'%"></i></div><span>'+(R.pair===0?'Running both futures: year '+Math.ceil(Math.max(1,R.done)/12)+' of '+R.months/12:'Checking with different luck: year '+Math.ceil(Math.max(1,R.done)/12)+' of '+R.months/12)+'</span>';
  if(R.pair===1&&DUEL.res&&!$('duel-res').dataset.shown){renderDuelResult();}}
function renderDuelResult(){const el=$('duel-res');if(!el)return;const res=DUEL.res;if(!res){el.innerHTML='';delete el.dataset.shown;delete el.dataset.rid;return;}if(el.dataset.rid===res.id)return;el.dataset.rid=res.id;el.dataset.shown='1';
  const keys=[['u','Unemployment'],A.M.zones?['rent','Typical rent']:['infl','Inflation'],['low','Lowest fifth: money left'],A.M.zones?['burden','Renters over 30% of income']:['gini','Inequality']];
  el.innerHTML='<p class="dhead">'+duelHeadline(res)+'</p>'+
    '<div class="dlegend"><span class="chip a"><i></i>Without</span><span class="chip b"><i></i>With '+esc(res.pr.l.toLowerCase())+'</span></div>'+
    '<div class="dcharts">'+keys.map(([k,l])=>duelChart(res,k,l)).join('')+'</div>'+
    '<div class="tblwrap"><table class="ind dtab"><thead><tr><th scope="col">After '+res.years+' years</th><th scope="col" class="num">Without</th><th scope="col" class="num">With</th><th scope="col" class="num">Difference</th><th scope="col" class="num" title="Does a second run with different luck agree?">Sure?</th></tr></thead><tbody>'+
    res.rows.map(r=>{const cls=r.small||r.m.good===null?'':Math.sign(r.d)===r.m.good?'dg':'db';return'<tr><th scope="row">'+esc(r.m.l)+'</th><td class="num">'+r.m.fmt(r.a)+'</td><td class="num">'+r.m.fmt(r.b)+'</td><td class="num '+cls+'">'+(r.small?'about the same':r.m.dfmt(r.d))+'</td><td class="num">'+(r.agree===null?'<span class="muted">checking…</span>':r.small?'':r.agree?'✓':'<span class="muted" title="The second run disagrees: this could be luck">luck?</span>')+'</td></tr>';}).join('')+'</tbody></table></div>'+
    (res.both?'<p class="note">Both runs start from this month with the same households. A ✓ means a second pair of runs with different luck moved the same way. Green is better for people, red worse; prices and population are neither.</p><div class="row">'+(B?'':'<button data-duel-adopt>Turn it on in my economy</button>')+'<button data-duel-fork>Watch it month by month (A and B)</button></div>':'');}
function renderDuel(){const el=$('duel-card');if(!el||!A)return;const av=duelAvail(A.M);DUEL.k=av.some(p=>p.k===DUEL.pref)?DUEL.pref:av[0].k;const busy=!!DUEL.run;
  if(!el.dataset.built){el.dataset.built='1';el.innerHTML='<h2>Compare two policies</h2><p class="note">Run this economy forward twice from today, once without a policy and once with it: same people, same luck. The gap between the two futures is what the policy does.</p>'+
    '<div class="dctl"><label for="duel-k">Policy</label><select id="duel-k"></select><span class="seg dyears" role="group" aria-label="How far ahead"><button data-duel-y="2">2 years</button><button data-duel-y="5">5 years</button><button data-duel-y="10">10 years</button></span><button class="primary" id="duel-go">Run both futures</button></div>'+
    '<div id="duel-prog" class="dprog" aria-live="polite"></div><div id="duel-res"></div>';
    $('duel-k').addEventListener('change',e=>{DUEL.k=DUEL.pref=e.target.value;});$('duel-go').addEventListener('click',()=>{if(DUEL.run){DUEL.run=null;renderDuel();return;}const r=$('duel-res');if(r){r.innerHTML='';delete r.dataset.shown;delete r.dataset.rid;}duelStart();});}
  const sel=$('duel-k'),opts=av.map(p=>'<option value="'+p.k+'"'+(p.k===DUEL.k?' selected':'')+'>'+esc(p.l)+'</option>').join('');if(sel.dataset.o!==opts){sel.innerHTML=opts;sel.dataset.o=opts;}
  sel.disabled=busy;for(const b of el.querySelectorAll('[data-duel-y]')){b.setAttribute('aria-pressed',String(+b.dataset.duelY===DUEL.years));b.disabled=busy;}
  $('duel-go').textContent=busy?'Stop':'Run both futures';
  const pg=$('duel-prog');if(!busy&&pg)pg.innerHTML=DUEL.res?'':'<span class="muted">First results in about '+(DUEL.years<=2?'10':DUEL.years<=5?'25':'50')+' seconds on a laptop, then a second run with different luck checks them. The page keeps working meanwhile.</span>';
  if(!busy)renderDuelResult();}
document.addEventListener('click',e=>{const y=e.target.closest&&e.target.closest('[data-duel-y]');if(y&&!DUEL.run){DUEL.years=+y.dataset.duelY;renderDuel();return;}
  if(e.target.closest&&e.target.closest('[data-duel-adopt]')&&DUEL.res&&!B){DUEL.res.pr.on(A.P);if(typeof syncControls==='function')syncControls();if(typeof say==='function')say(DUEL.res.pr.l+' is on in your economy. Press Play to watch it work.');dirty=true;renderAll();return;}
  if(e.target.closest&&e.target.closest('[data-duel-fork]')&&DUEL.res&&!B){const pr=DUEL.res.pr;pr.off(A.P);if(typeof syncControls==='function')syncControls();$('b-compare').click();pr.on(B.P);if(typeof syncControls==='function')syncControls();if(typeof say==='function')say('A is without '+pr.l.toLowerCase()+', B is with it. Press Play and watch the lines split.');if(typeof etabGo==='function')etabGo('trends');dirty=true;renderAll();}});
