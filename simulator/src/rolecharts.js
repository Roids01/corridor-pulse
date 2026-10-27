// ===== Your office, month by month: charts of what the game is actually tracking for your role =====
// The economy charts describe the whole region; these follow your city (or state, district, schools) and mark
// the moments that move them: budgets passed and elections.
function rcRole(M){if(M.school)return{k:'school',X:M.school};if(M.gov2&&!M.gov2.ai)return{k:'gov',X:M.gov2};if(M.rep)return{k:'rep',X:M.rep};if(M.hall&&!M.hall.ai)return{k:'city',X:M.hall};return null;}
function rcZone(M,zs,uR){let n=0,lf=0,un=0,rent=0;const set=new Set(zs);for(const h of M.hh){if(!set.has(h.zone))continue;n++;if(!h.ret){lf++;if(h.emp===null)un++;}}
  for(const zi of zs)rent+=(M.zones[zi]?M.zones[zi].rentU:0)/zs.length;return{n,un:lf?(un+(uR||0)/100*20)/(lf+20)*100:0,rent:rent*(M.money||1)};}
const rcRegion=M=>({un:M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:0,rent:M.hist.rent.length?M.hist.rent[M.hist.rent.length-1]*(M.money||1):0});
// called by the model every month, after the offices have had their turn
function roleTrack(M,t){const r=rcRole(M);if(!r)return;const X=r.X;if(X.over&&X.mh&&X.mh.length&&X.mh[X.mh.length-1].t>=X.over.t)return;const mh=X.mh=X.mh||[];if(mh.length&&mh[mh.length-1].t===t)return;
  const e={t},rg=rcRegion(M),ev=[];
  if(r.k==='city'){const H=X,z=rcZone(M,[H.z],rg.un);Object.assign(e,{ap:H.approval*100,res:H.reserves,levy:H.rev.levy,lim:H.limit,q:DEPTS.reduce((s,d)=>s+H.q[d.k],0)/DEPTS.length,rent:z.rent,rentR:rg.rent,un:z.un,unR:rg.un,n:z.n*(H.scale||1)});
    if(H.adoptedLast&&H.adoptedLast.t===t)ev.push('Budget passed');if((H.inbox||[]).some(n=>n.t===t&&/election/i.test(n.txt)))ev.push('Election');}
  else if(r.k==='school'){const S=X;Object.assign(e,{ap:S.approval*100,ach:S.ach,absent:S.absent,onTime:S.onTime,turn:S.turnover});
    if((S.inbox||[]).some(n=>n.t===t&&/^The committee adopted a /.test(n.txt)))ev.push('Budget passed');if((S.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost/.test(n.txt)))ev.push('Election');}
  else if(r.k==='gov'){const G=X;Object.assign(e,{ap:G.approval*100,rainy:G.rainy,un:rg.un,rent:rg.rent,unin:G.uninsured});
    if((G.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost/.test(n.txt)))ev.push('Election');}
  else if(r.k==='rep'){const R=X,z=rcZone(M,(R.parts||[]).map(p=>p.zi),rg.un);Object.assign(e,{ap:R.approval*100,trust:(R.trust||0)*100,un:z.un,unR:rg.un,rent:z.rent,rentR:rg.rent});
    if((R.inbox||[]).some(n=>n.t===t&&/^Re-elected|^You lost|^You won|primary/.test(n.txt)))ev.push('Election');}
  if(ev.length)e.ev=ev;mh.push(e);if(mh.length>240)mh.shift();}

const rcPct=v=>Math.round(v)+'%',rcPct1=v=>v.toFixed(1)+'%',rcMoney=v=>typeof fmtM==='function'?fmtM(v):'$'+v.toFixed(1)+'M',rcRent=v=>'$'+Math.round(v).toLocaleString('en-US'),rcNum=v=>Math.round(v).toLocaleString('en-US');
const RC_SPECS={
  city:[{k:'ap',t:'Residents who approve',fmt:rcPct,good:1,ref:50,refL:'half'},
    {pct:1,k:'res',t:'Reserves',fmt:rcMoney,good:1},
    {pct:1,k:'levy',t:'Property tax levy',fmt:rcMoney,cmp:'lim',cmpL:'the Prop 2½ limit'},
    {k:'q',t:'City services (average of five)',fmt:v=>Math.round(v)+' / 100',good:1},
    {pct:1,k:'rent',t:'Typical rent in your city',fmt:rcRent,good:-1,cmp:'rentR',cmpL:'the region'},
    {k:'un',t:'Unemployment in your city',fmt:rcPct1,good:-1,cmp:'unR',cmpL:'the region'},
    {pct:1,k:'n',t:'Households in your city',fmt:rcNum}],
  school:[{k:'ap',t:'Families who approve',fmt:rcPct,good:1,ref:50,refL:'half'},{k:'ach',t:'Students meeting expectations',fmt:rcPct,good:1},{k:'absent',t:'Chronically absent',fmt:rcPct,good:-1},{k:'onTime',t:'Buses on time',fmt:rcPct,good:1},{k:'turn',t:'Teacher turnover',fmt:rcPct,good:-1}],
  gov:[{k:'ap',t:'Voters who approve',fmt:rcPct,good:1,ref:50,refL:'half'},{pct:1,k:'rainy',t:'Rainy-day fund',fmt:v=>typeof fmtB==='function'?fmtB(v):rcMoney(v),good:1},{k:'un',t:'Unemployment, statewide',fmt:rcPct1,good:-1},{pct:1,k:'rent',t:'Typical rent',fmt:rcRent,good:-1},{k:'unin',t:'Uninsured',fmt:rcPct1,good:-1}],
  rep:[{k:'ap',t:'Approval in your district',fmt:rcPct,good:1,ref:50,refL:'half'},{k:'trust',t:'Leadership’s trust in you',fmt:rcPct,good:1},{k:'un',t:'Unemployment in your district',fmt:rcPct1,good:-1,cmp:'unR',cmpL:'the state'},{pct:1,k:'rent',t:'Typical rent in your district',fmt:rcRent,good:-1,cmp:'rentR',cmpL:'the state'}]};
const RC_TITLE={city:'Your city, month by month',school:'Your schools, month by month',gov:'Your state, month by month',rep:'Your district, month by month'};
let RC_HOVER=null;
function rcDate(M,r,t){const X=r.X;try{if(r.k==='gov'&&typeof govDate==='function')return govDate(X,t);if(r.k==='rep'&&typeof repDate==='function')return repDate(X,t);const H=M.hall;if(H&&typeof hwhen==='function')return hwhen(H,t);}catch(e){}return typeof whenLong==='function'?whenLong(t):'Month '+t;}
function rcChart(M,r,s,mh){const pts=mh.filter(e=>e[s.k]!==undefined&&isFinite(e[s.k]));if(pts.length<2)return'';
  const W=300,Hh=96,pl=4,pr=4,pt=8,pb=14,vals=pts.map(e=>e[s.k]).concat(s.cmp?pts.map(e=>e[s.cmp]).filter(isFinite):[]).concat(s.ref!==undefined?[s.ref]:[]);
  let lo=Math.min(...vals),hi=Math.max(...vals);if(hi-lo<1e-9){hi+=1;lo-=1;}const padv=(hi-lo)*0.12;lo-=padv;hi+=padv;
  const n=pts.length,x=i=>pl+(W-pl-pr)*i/(n-1),y=v=>pt+(Hh-pt-pb)*(1-(v-lo)/(hi-lo));
  const line=k=>pts.map((e,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(e[k]).toFixed(1)).join('');
  const hi_=RC_HOVER&&RC_HOVER.k===s.k?Math.max(0,Math.min(n-1,RC_HOVER.i)):n-1,cur=pts[hi_],first=pts[0][s.k];
  const d=cur[s.k]-first,same=s.fmt(cur[s.k])===s.fmt(first)&&(!s.pct||Math.abs(d/first)<0.005),dir=s.good&&!same?Math.sign(d)*s.good:0,cls=dir>0?'up':dir<0?'down':'';
  const dtx=same?'unchanged since you took office':(d>0?'+':'−')+(s.pct?(Math.abs(d/first)*100).toFixed(1)+'%':s.fmt(Math.abs(d)).replace(/^-/,'').replace(/%$| \/ 100$/,' pts'))+' since you took office';
  const evs=pts.map((e,i)=>e.ev?'<g class="rc-ev"><path d="M'+x(i).toFixed(1)+' '+pt+'V'+(Hh-pb)+'"/><text x="'+x(i).toFixed(1)+'" y="'+(Hh-2)+'">'+(e.ev.some(v=>/Election/.test(v))?'E':'B')+'</text></g>':'').join('');
  const cross=RC_HOVER&&RC_HOVER.k===s.k?'<path class="rc-x" d="M'+x(hi_).toFixed(1)+' '+pt+'V'+(Hh-pb)+'"/><circle class="rc-dot" cx="'+x(hi_).toFixed(1)+'" cy="'+y(cur[s.k]).toFixed(1)+'" r="3.5"/>':'<circle class="rc-dot" cx="'+x(n-1).toFixed(1)+'" cy="'+y(cur[s.k]).toFixed(1)+'" r="3"/>';
  const cmpTxt=s.cmp&&isFinite(cur[s.cmp])?' · '+s.cmpL+' '+s.fmt(cur[s.cmp]):'';
  const evTxt=cur.ev?' · '+cur.ev.join(', '):'';
  return'<div class="rc-chart" data-rc="'+s.k+'"><div class="rc-h"><span class="rc-t">'+esc(s.t)+'</span><b class="rc-v">'+esc(s.fmt(cur[s.k]))+'</b></div>'+
    '<div class="rc-s"><span>'+esc(rcDate(M,r,cur.t))+'</span>'+(hi_===n-1&&!(RC_HOVER&&RC_HOVER.k===s.k)?'<span class="rc-d '+cls+'">'+esc(dtx)+'</span>':'<span>'+esc((cmpTxt+evTxt).replace(/^ · /,''))+'</span>')+'</div>'+
    '<svg viewBox="0 0 '+W+' '+Hh+'" preserveAspectRatio="none" role="img" aria-label="'+esc(s.t)+' over your time in office">'+
    '<path class="rc-base" d="M'+pl+' '+(Hh-pb)+'H'+(W-pr)+'"/>'+(s.ref!==undefined?'<path class="rc-ref" d="M'+pl+' '+y(s.ref).toFixed(1)+'H'+(W-pr)+'"/>':'')+evs+
    (s.cmp?'<path class="rc-cmp" d="'+line(s.cmp)+'"/>':'')+'<path class="rc-line" d="'+line(s.k)+'"/>'+cross+'</svg>'+
    (s.cmp||s.ref!==undefined?'<div class="rc-k">'+(s.cmp?'<span><i class="l"></i>yours</span><span><i class="c"></i>'+esc(s.cmpL)+'</span>':'')+(s.ref!==undefined?'<span><i class="r"></i>'+esc(s.refL)+'</span>':'')+'</div>':'')+'</div>';}
function renderRoleCharts(){const el=$('role-charts');if(!el)return;const M=A.M,r=rcRole(M);const mh=r&&r.X.mh;
  if(!r||!mh||mh.length<2){el.hidden=true;return;}el.hidden=false;
  const card=r.k==='gov'?$('gov-card'):r.k==='rep'?$('rep-card'):$('hall-card');if(card&&card.nextElementSibling!==el)card.insertAdjacentElement('afterend',el);
  const specs=RC_SPECS[r.k];
  el.innerHTML='<h2>'+esc(RC_TITLE[r.k])+'</h2><p class="note">What your choices are doing, from the day you took office. Tap or hover a chart to read any month. <span class="rc-kk">B</span> a budget passed, <span class="rc-kk">E</span> an election.</p><div class="rc-grid">'+specs.map(s=>rcChart(M,r,s,mh)).join('')+'</div>';}
if(typeof document!=='undefined'){
  const pick=e=>{const c=e.target.closest&&e.target.closest('.rc-chart');if(!c)return;const sv=c.querySelector('svg');if(!sv)return;const r=sv.getBoundingClientRect(),M=A.M,ro=rcRole(M);if(!ro||!ro.X.mh)return;
    const s=RC_SPECS[ro.k].find(x=>x.k===c.dataset.rc);const n=ro.X.mh.filter(e=>e[s.k]!==undefined&&isFinite(e[s.k])).length;const i=Math.round((e.clientX-r.left)/r.width*(n-1));
    if(RC_HOVER&&RC_HOVER.k===s.k&&RC_HOVER.i===i)return;RC_HOVER={k:s.k,i};renderRoleCharts();};
  document.addEventListener('pointermove',pick);document.addEventListener('pointerdown',pick);
  document.addEventListener('pointerover',e=>{if(RC_HOVER&&!(e.target.closest&&e.target.closest('#role-charts'))){RC_HOVER=null;renderRoleCharts();}});}
