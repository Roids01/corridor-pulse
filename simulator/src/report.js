// ===== Industries card and the "what changed" report =====
let ghost=null,report=null;const GHOSTMAX=36;
// one-line summaries of a model, used to compare two runs month for month
// how groups of households are doing: income left after taxes, rent or mortgage, childcare and fares, in today's prices
function groups(M){const real=h=>(h.inc||0)/M.cpi,hh=M.hh,by=hh.slice().sort((a,b)=>(a.gross||0)-(b.gross||0)),q=Math.floor(by.length/5),G={};
  const put=(k,list)=>{let s=0,b=0;for(const h of list){s+=real(h);if(h.broke)b++;}G[k]={inc:list.length?s/list.length:0,broke:list.length?b/list.length*100:0,n:list.length};};
  put('low',by.slice(0,q));put('mid',by.slice(2*q,3*q));put('top',by.slice(by.length-q));
  if(M.zones){put('renters',hh.filter(h=>h.renter&&!h.sub));put('subsidized',hh.filter(h=>h.sub));put('owners',hh.filter(h=>!h.renter));}
  put('parents',hh.filter(h=>h.kids&&h.kids.some(a=>a<5)));put('retired',hh.filter(h=>h.ret&&!h.dis));put('nurses',hh.filter(h=>h.rn));return G;}
const GROUP_NAMES={low:'Lowest-income fifth',mid:'Middle-income fifth',top:'Highest-income fifth',renters:'Renters (market rent)',subsidized:'Renters in subsidized housing',owners:'Homeowners',parents:'Parents of children under five',retired:'Retirees',nurses:'Registered nurses'};
function rsum(M,t0){const H=M.hist,av=(a,k)=>{const s=(a||[]).slice(-k);return s.length?s.reduce((x,y)=>x+y,0)/s.length:0;};
  const win=t0!=null?Math.max(6,Math.min(36,M.t-t0)):6;const sec=SECTORS.map(s=>av(H['s_'+s.id],win));
  let zone=null,com=0,emp=0,rent=0;if(M.zones){zone=M.zones.map(z=>({n:z.lE||z.nE||0,un:z.uE||0,com:0,emp:0}));for(const h of M.hh){const z=zone[h.zone];if(!z)continue;if(h.emp!==null){const c=Math.min(150,commute(M,h));z.emp++;z.com+=c;com+=c;emp++;}}
    rent=M.zones.reduce((a,z,i)=>a+z.rentU*zone[i].n,0)/Math.max(1,M.nh)*M.money;}
  return{t:M.t,u:av(H.unemp,3),working:M.hh.filter(h=>h.emp!==null).length,gdp:av(H.gdp,6),cpi:M.cpi,rate:M.r*100,debt:av(H.debt,3),wage:av(H.wage,6),sec,zone,rent,com:emp?com/emp:0,
    wvac:M.zones?(()=>{let a=0,b=0;for(const z of M.zones)if(z.ws0){a+=(z.wvac||0)*z.ws;b+=z.ws;}return b?a/b*100:0;})():0,offBuilt:M.zones?M.zones.reduce((a,z)=>a+(z.wblds||[]).length,0):0,hp:M.hist.hprice&&M.hist.hprice.length?M.hist.hprice.at(-1):0,own:M.zones?M.hh.filter(h=>!h.renter).length/Math.max(1,M.hh.length)*100:0,ev:M.evictions||0,ngap:(M.nurseGap||0)*100,rn:M.nursesWorking||0,travel:M.travelSpend||0,drive:(M.driveShare||0)*100,pt:M.hh.filter(h=>h.pt).length,cc:M.ccEnrolled||0,pop:M.hh.length,ret:M.hh.filter(h=>h.ret).length,age:M.hh.reduce((a,h)=>a+(h.age||0),0)/Math.max(1,M.hh.length),disp:M.zones?M.zones.reduce((a,z)=>a+(z.displacedOut||0),0):0,builtAll:M.builtAll||0,skill:M.hh.reduce((a,h)=>a+h.skill,0)/Math.max(1,M.nh),svc:M.zones&&M.zones[0].svc!==undefined?M.zones.reduce((a,z)=>a+(z.svc||1),0)/M.zones.length:null,moved:M.zones?M.zones.reduce((a,z)=>a+(z.movedIn||0),0):0,riders:M.transitRiders||0,built:M.built3a||0,firms:M.firms.length,grp:groups(M)};}
const WHY={
 energy:'Energy became three times as expensive. Firms passed the cost on in prices and had less left for wages, so people could buy less.',
 pandemic:'People stayed home and spent less, and some could not work, so firms sold less and cut staff.',
 bank:'With most of its capital gone, the bank stopped lending to many firms. Firms short of cash laid people off or went bankrupt.',
 stimulus:'Every household got a payment, so spending rose and firms hired to keep up. Some of it showed up as higher prices.',
 boom:'New technology let each worker make more, so output rose faster than before.',
 bailout:'The government restored the bank’s capital, so it could lend again.',
 techbust:'Most of the region’s tech, finance and professional work is sold to customers outside the region. When they bought less, those firms cut jobs.',
 research:'Hospitals and universities depend on federal grants and outside money. With a quarter of it gone, they hired less and cut jobs.',
 fish:'Fishing and seafood firms sell most of their catch outside the region. With two thirds of it gone, boats and processors cut jobs, mostly in the fishing ports.',
 wind:'An offshore wind port brings lasting work for the port and two years of construction, paid for largely from outside the region.',
 storm:'The storm closed the harbor and stopped the ferries. Maritime firms and coastal businesses lost most of three months of sales.',
 blue:'Shuttle buses replaced Blue Line trains, so trips between East Boston, Revere and downtown took longer.',
 greene:'Shuttle buses replaced Green Line trains, so trips along the line took longer.',
 red:'Shuttle buses replaced Red Line trains, so trips from Cambridge, Somerville, Quincy and Braintree took longer.',
 orange:'Shuttle buses replaced Orange Line trains, so trips along the line (Charlestown, downtown, Back Bay and Roxbury in the corridor; Malden, Medford and Somerville beyond) took longer.',
 buses:'With fewer buses, people who depend on them waited longer for every trip.',
 flood:'A 100-year coastal storm flooded homes along the waterfront. Renters in damaged homes had to move, repairs took months, the harbor and ferries closed, and the Blue Line ran shuttles.',
 travel:'Logan, hotels and the businesses that serve visitors depend on people flying in. With two thirds of them gone for a year, those jobs went first.',
 tourboom:'Half again as many visitors filled hotels, restaurants and Logan for eight months, money that comes from outside the region.',
 covid:'COVID-19 shut offices, restaurants and travel. Many people could not work, and spending on anything in person collapsed for months.',
 cliff:'With fewer 18-year-olds, colleges enroll fewer students and lose tuition, so they cut staff, and apartments near campus open up.',
 labboom:'Drug and research companies sell mostly outside the region. When they expand, they hire, fill lab space and set off a round of lab construction.',
 rail:'With no commuter rail, people in rail towns without a car had no good way to reach jobs in Boston.',
 redsea:'With the Red Sea closed, ships sailed around Africa: freight and fuel cost more, factories waited longer for parts, and prices rose for most of a year.',
 warrisk:'A wider war abroad pushed oil up, and firms and travelers held back: less business investment, fewer visitors, higher prices.',
 coldsnap:'A cold snap filled the gas pipelines, so New England burned oil for power and heat. Energy cost far more for a winter, squeezing households and firms.',
 lng:'Without the Everett LNG terminal, New England lost its winter gas backstop, so energy cost more until supply caught up.',
 portstrike:'With Conley Terminal and the fuel docks shut, port work stopped and goods and building materials backed up for a couple of months.'};
const SHOCK_SECTORS={redsea:['make','sea'],warrisk:['air','prof'],portstrike:['sea','make'],lng:['sea'],cliff:['edu'],labboom:['prof','health'],travel:['air'],tourboom:['air','retail'],flood:['sea','retail'],techbust:['prof'],research:['health','edu'],fish:['sea'],wind:['sea','build'],storm:['sea','retail']};
function realN(n){const pl=PLACES[place];if(!pl||!pl.realHH)return'';const v=Math.abs(n)*pl.realHH/A.M.nh;if(v<50)return'';const r=v>=1e6?(v/1e6).toFixed(1)+' million':v>=10000?Math.round(v/1000).toLocaleString('en-US')+',000':v>=1000?(Math.round(v/100)*100).toLocaleString('en-US'):Math.round(v/10)*10+'';return r;}
const sgn=(v,d)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(d===undefined?1:d);
// two independent pairs (the real run and its shadow, plus a twin pair with different luck): an effect counts only when both pairs agree
function perturb(M){M.seed=(M.seed^0x9e3779b9)>>>0;return M;}
function startShockShadow(kind,label){setTimeout(()=>{if(ghost&&ghost.kind===kind&&A.M.lastFlood&&A.M.lastFlood.t===ghost.t0)ghost.flood=A.M.lastFlood;},0);const Y1=cloneModel(A.M),X2=perturb(cloneModel(A.M)),Y2=cloneModel(X2);applyShock(X2,kind);for(const m of[Y1,X2,Y2])m.dead=[];ghost={mode:'shock',kind,label,t0:A.M.t,Y1,X2,Y2,final:null};report=null;$('report').hidden=true;}
function startPolicyShadow(){const Y2=perturb(cloneModel(A.M)),X2=cloneModel(Y2);for(const m of[X2,Y2])m.dead=[];ghost={mode:'policy',t0:A.M.t,X2,Y2,final:null};}
function stepShadow(){const g=ghost;if(!g||g.final)return;if(g.mode==='shock'){if(B)return;step(g.Y1,A.P);step(g.X2,A.P);step(g.Y2,A.P);}else{if(!B)return;step(g.X2,B.P);step(g.Y2,A.P);}
  if(A.M.t-g.t0>=GHOSTMAX){g.final=shadowPairs();g.Y1=g.X2=g.Y2=null;}}
function shadowShock(kind){if(ghost&&ghost.mode==='policy'&&ghost.X2){applyShock(ghost.X2,kind);applyShock(ghost.Y2,kind);}}
function shadowPairs(){const g=ghost;if(g.final)return g.final;const t0=g.t0;return g.mode==='shock'?[[rsum(A.M,t0),rsum(g.Y1,t0)],[rsum(g.X2,t0),rsum(g.Y2,t0)]]:[[rsum(B.M,t0),rsum(A.M,t0)],[rsum(g.X2,t0),rsum(g.Y2,t0)]];}
function buildReport(P,ctx){const M=A.M,[X,Y]=P[0],months=X.t-ctx.t0,items=[],why=[],secLines=[],placeLines=[],unclear=[];
  // an effect is clear when both pairs move the same way and by more than they disagree
  const eff=(f,thr)=>{const d1=f(P[0][0],P[0][1]),d2=f(P[1][0],P[1][1]),v=(d1+d2)/2,ok=Math.sign(d1)===Math.sign(d2)&&Math.abs(v)>=thr&&Math.abs(v)>1.5*Math.abs(d1-d2);return{v,ok,d1,d2};};
  const uX=(P[0][0].u+P[1][0].u)/2,uY=(P[0][1].u+P[1][1].u)/2;
  const w=eff((x,y)=>x.working-y.working,Math.max(2,M.nh*0.002)),u=eff((x,y)=>x.u-y.u,0.1);
  if(w.ok&&u.ok){const n=Math.round(w.v),r=realN(n);items.push((n<0?Math.abs(n).toLocaleString('en-US')+' fewer':n.toLocaleString('en-US')+' more')+' households working'+(r?' (about '+r+' in the real '+(M.zones?'region':'place')+')':'')+'; unemployment '+uX.toFixed(1)+'% instead of '+uY.toFixed(1)+'%');}
  else unclear.push('jobs and unemployment');
  const add=(name,f,thr,fmt)=>{const e=eff(f,thr);if(e.ok)items.push(fmt(e.v));else if(Math.abs(e.d1)>=thr||Math.abs(e.d2)>=thr)unclear.push(name);};
  add('output',(x,y)=>(x.gdp/Math.max(1e-9,y.gdp)-1)*100,0.2,v=>'Output '+sgn(v)+'%');
  add('prices',(x,y)=>(x.cpi/y.cpi-1)*100,0.3,v=>'Prices '+sgn(v)+'%');
  add('real wages',(x,y)=>(x.wage/y.wage-1)*100,0.5,v=>'Real wages '+sgn(v)+'%');
  if(M.zones){add('rents',(x,y)=>(x.rent/Math.max(1e-9,y.rent)-1)*100,0.5,v=>'Rents '+sgn(v)+'%');
    add('evictions',(x,y)=>x.ev-y.ev,Math.max(2,M.nh*0.001),v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' evictions');add('home prices',(x,y)=>(x.hp/Math.max(1e-9,y.hp)-1)*100,1,v=>'Home prices '+sgn(v)+'%');add('home ownership',(x,y)=>x.own-y.own,0.5,v=>'Home ownership '+sgn(v)+' points');
    add('driving',(x,y)=>x.drive-y.drive,1,v=>'Share of commuters driving '+sgn(v,0)+' points');add('commutes',(x,y)=>x.com-y.com,0.5,v=>'Average commute '+sgn(v)+' minutes');
    add('moves',(x,y)=>x.disp-y.disp,Math.max(2,M.nh*0.002),v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' households priced out of their neighborhood');
    const bl=eff((x,y)=>(x.builtAll||0)-(y.builtAll||0),1);if(bl.ok){const r=realN(bl.v);items.push(Math.abs(Math.round(bl.v))+(bl.v>0?' more':' fewer')+' new homes built'+(r?' (each stands for about '+Math.round(PLACES[place].realHH/M.nh)+' real homes)':''));}
    if(X.svc!==null&&Y.svc!==null)add('town services',(x,y)=>(x.svc-y.svc)*100,2,v=>'Town schools and services '+sgn(v,0)+'% of their starting level');}
  add('part-time parents',(x,y)=>x.pt-y.pt,Math.max(2,M.nh*0.001),v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' parents working part-time to look after small children');
  add('nurse vacancy',(x,y)=>x.ngap-y.ngap,1,v=>'Hospital nursing posts unfilled '+sgn(v,0)+' points');add('nurses',(x,y)=>x.rn-y.rn,Math.max(2,M.nh*0.001),v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' nurses working in hospitals and clinics');
  add('skills',(x,y)=>(x.skill/y.skill-1)*100,0.3,v=>'Average skills '+sgn(v)+'%');
  if(M.zones){add('office vacancy',(x,y)=>x.wvac-y.wvac,1,v=>'Empty office and lab space '+sgn(v,0)+' points');add('office building',(x,y)=>x.offBuilt-y.offBuilt,1,v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' new office and lab buildings');}
  add('community college',(x,y)=>x.cc-y.cc,2,v=>Math.abs(Math.round(v))+(v>0?' more':' fewer')+' people from the simulation in community college classes');
  add('population',(x,y)=>(x.pop/y.pop-1)*100,0.5,v=>'Households in the region '+sgn(v)+'%');
  add('government debt',(x,y)=>x.debt-y.debt,2,v=>'Government debt '+sgn(v,0)+' points of a year’s output');
  const rr=eff((x,y)=>x.rate-y.rate,0.25);if(rr.ok)items.push('Interest rate '+((P[0][0].rate+P[1][0].rate)/2).toFixed(2)+'% instead of '+((P[0][1].rate+P[1][1].rate)/2).toFixed(2)+'%');
  if(ctx.flood&&ctx.flood.homes){const r=realN(ctx.flood.homes);items.unshift(ctx.flood.homes+' households had their homes flooded'+(r?' (about '+r+' in the real '+(M.zones?'region':'place')+')':'')+(ctx.flood.places.length?', most in '+ctx.flood.places.slice(0,3).join(', '):''));}
  // industries
  const sd=SECTORS.map((s,k)=>{const e=eff((x,y)=>x.sec[k]-y.sec[k],Math.max(2,M.nh*0.002));const base=(P[0][1].sec[k]+P[1][1].sec[k])/2;return{s,d:Math.round(e.v),pct:base?e.v/base*100:0,ok:e.ok};}).filter(o=>o.ok&&Math.abs(o.pct)>=4);
  const down=sd.filter(o=>o.d<0).sort((a,b)=>a.pct-b.pct).slice(0,3),up=sd.filter(o=>o.d>0).sort((a,b)=>b.pct-a.pct).slice(0,2);
  for(const o of down.concat(up)){const r=realN(o.d);secLines.push(o.s.name+': '+sgn(o.pct,0)+'% jobs ('+(o.d>0?'+':'−')+Math.abs(o.d)+(r?', about '+r+' real jobs':'')+')');}
  // places
  if(X.zone&&Y.zone){const zd=M.zones.map((z,i)=>{const p=k=>{const x=P[k][0].zone[i],y=P[k][1].zone[i];return{d:x.un-y.un,ux:x.n?x.un/x.n*100:0,uy:y.n?y.un/y.n*100:0,n:x.n,dc:(x.emp?x.com/x.emp:0)-(y.emp?y.com/y.emp:0)};};const a=p(0),b=p(1);
      return{z,i,n:(a.n+b.n)/2,d:(a.d+b.d)/2,ux:(a.ux+b.ux)/2,uy:(a.uy+b.uy)/2,agree:Math.sign(a.d)===Math.sign(b.d)&&Math.min(Math.abs(a.d),Math.abs(b.d))>=Math.max(1,Math.abs(a.d-b.d)),dc:(a.dc+b.dc)/2,dcAgree:a.dc>0&&b.dc>0};});
    const okp=o=>o.agree&&o.n>=25&&Math.abs(o.ux-o.uy)>=6&&Math.abs(o.d)>=Math.max(2,o.n*0.05);
    const hit=zd.filter(o=>o.d>0&&okp(o)).sort((a,b)=>b.d-a.d).slice(0,4),gain=zd.filter(o=>o.d<0&&okp(o)).sort((a,b)=>a.d-b.d).slice(0,2);
    for(const o of hit)placeLines.push('<b>'+esc(o.z.name)+'</b>: '+o.ux.toFixed(0)+'% out of work instead of '+o.uy.toFixed(0)+'%');
    for(const o of gain)placeLines.push('<b>'+esc(o.z.name)+'</b> did better: '+o.ux.toFixed(0)+'% out of work instead of '+o.uy.toFixed(0)+'%');
    const slow=zd.filter(o=>o.dcAgree&&X.zone[o.i].emp>=4).sort((a,b)=>b.dc-a.dc)[0];
    if(ctx.kind&&/^(blue|greene|red|orange|buses|rail|storm)$/.test(ctx.kind)&&slow&&slow.dc>=2)why.push('Commutes from '+slow.z.name+' got about '+Math.round(slow.dc)+' minutes longer each way. When a trip runs past about '+maxC(M)+' minutes, people turn the job down or quit.');}
  // who gained and who lost: income left after housing and other bills, in today's prices
  const gainLines=[];if(X.grp&&Y.grp)for(const k of Object.keys(GROUP_NAMES)){if(!X.grp[k]||!Y.grp[k]||X.grp[k].n<15)continue;const e=eff((x,y)=>x.grp[k]&&y.grp[k]&&y.grp[k].inc?(x.grp[k].inc/y.grp[k].inc-1)*100:0,1.5);
    if(e.ok)gainLines.push({k,v:e.v,txt:GROUP_NAMES[k]+': '+sgn(e.v)+'% to spend each month after housing and bills'});}
  gainLines.sort((a,b)=>b.v-a.v);
  // mechanisms
  if(ctx.kind&&WHY[ctx.kind])why.unshift(WHY[ctx.kind]);
  if(ctx.policy)for(const d of ctx.policy)why.push(policyWhy(d));
  const prim=SHOCK_SECTORS[ctx.kind]||[];const ret=sd.find(o=>o.s.id==='retail');
  if(prim.length&&prim.indexOf('retail')<0&&ret&&ret.d<0)why.push('Workers who lost income spent less, so shops, restaurants and entertainment lost '+Math.abs(ret.d)+' jobs too. That knock-on loss is the multiplier.');
  else if(w.ok&&w.v<0&&ret&&ret.d<0&&!prim.length)why.push('People who lost work spent less, which cost shops and restaurants '+Math.abs(ret.d)+' more jobs.');
  {const pe=eff((x,y)=>(x.cpi/y.cpi-1)*100,2);if(pe.ok&&pe.v<=-2)why.push('As demand weakened, wages and prices fell (about '+Math.abs(pe.v).toFixed(0)+'%), which stretched household budgets and propped up spending in some industries.');}
  if(rr.ok&&rr.v<=-0.25)why.push('The central bank cut rates to cushion the blow.');else if(rr.ok&&rr.v>=0.25)why.push('The central bank raised rates to keep prices in check.');
  if(!items.length&&!secLines.length&&!placeLines.length)items.push('No clear effect yet. Give it more months, or the change may be too small to show up in an economy this size.');
  const title=ctx.policy?'How B differs from A':'What the '+ctx.label.toLowerCase()+' did';
  const lede=ctx.policy?'After '+months+' month'+(months===1?'':'s')+', B compared with A, which started from the same people at '+whenLong(ctx.t0)+'.':'After '+months+' month'+(months===1?'':'s')+', compared with the same economy without the '+ctx.label.toLowerCase()+'.';
  return{title,lede,items,secLines,placeLines,why,months,gainLines:gainLines.map(g=>g.txt),pairs:P,ctx,note:'Measured twice, against the same economy and against a copy with different luck. Only changes that both agree on are shown.'+(unclear.length?' Too small to tell apart from chance: '+unclear.join(', ')+'.':'')};}
function policyWhy(d){if(/more nurses trained/.test(d))return'More nursing places mean more new nurses after two years and the NCLEX-RN. As they join hospitals, fewer posts sit empty, hospitals spend less on travel nurses and close fewer beds, and nurses’ pay premium eases.';
  if(/safe-staffing ratios/.test(d))return'Ratios raise how many nurses hospitals need. Without more nurses to hire, more posts sit empty: hospitals pay travel nurses and close beds, nurses’ pay rises, and some burn out and leave.';
  if(/congestion charge/.test(d))return'A charge for driving into the core makes some drivers switch to transit; the roads clear for those who keep driving, buses and trains get fuller, and the state collects the money.';
  if(/rent cap/.test(d))return'A cap keeps rents down for tenants who stay, so fewer are priced out or evicted. But fewer people move, so fewer homes come free, rents for newcomers rise faster, and some builders hold back.';
  if(/eviction protections/.test(d))return'A lawyer and a one-time payment of back rent keep families in their homes through a bad patch, at a cost to the state.';
  if(/affordable childcare/.test(d))return'When childcare costs no more than 7% of income, parents of small children keep working full-time, so firms have more workers and families more to spend. The state pays the difference.';
  if(/free community college/.test(d))return'Free community college lets working adults without a degree take classes for a year and come out more skilled, so they can move into better-paid work. The state pays the tuition.';
  if(/more dorms/.test(d))return'More dorms take students out of the rental market near campus, which eases rents for families in places like Fenway, Mission Hill and Allston.';
  if(/office-to-home/.test(d))return'Turning empty offices into apartments adds homes downtown and shrinks the glut of empty workspace, though it trims the commercial tax base a little.';
  if(/newcomers/.test(d))return'Newcomers fill jobs that would otherwise go unfilled and spend their pay locally, but they also need homes, which pushes rents up where housing is short.';
  if(/remote and hybrid/.test(d))return'With fewer days in the office, commutes shrink, people can take jobs farther from home, and lunch-hour spending moves from downtown to the neighborhoods where people live.';
  if(/job training/.test(d))return'Job training takes people who have been out of work for three months and raises their skills over six months, so they can get better-paid jobs and firms can produce more.';
  if(/Proposition 2/.test(d))return'Proposition 2½ limits property tax growth to 2.5% a year plus new homes. When costs rise faster, towns without overrides cut schools and services; with overrides they keep them whole, and property taxes rise.';
  if(/rising seas/.test(d))return'Rising seas make coastal floods more frequent and deeper, so waterfront homes flood, renters move and repairs pull money into construction.';
  if(/seawall/.test(d))return'A seawall costs the state about four years of construction spending, then cuts flooding along the most exposed waterfronts by three quarters.';
  if(/MBTA Communities/.test(d))return'Under the MBTA Communities law, towns zoned for multifamily homes near transit and builders added them. More homes than households means more vacancies, which holds rents down and lets people move closer to work.';
  if(/fare-free/.test(d))return'Free fares leave transit riders with about $90 more a month to spend; the government covers the cost.';
  if(/bus lanes/.test(d))return'Bus lanes make bus trips about 30% faster, so more jobs are within reach for people without a car.';
  if(/minimum wage/.test(d))return'A higher minimum wage raises pay for the lowest-paid, but firms won’t hire people whose work earns them less than it.';
  if(/basic income/.test(d))return'A basic income goes to every household and raises spending; unless taxes pay for it, it adds to debt and prices.';
  if(/income tax|corporate tax/.test(d))return'Taxes change how much households and firms keep to spend and invest, and how much the government has to spend or must borrow.';
  if(/government spending/.test(d))return'Government purchases are orders for firms, so more spending means more jobs, paid for by taxes or borrowing.';
  if(/unemployment benefit/.test(d))return'Benefits keep up the spending of people out of work, but make them a little choosier about which jobs to take.';
  if(/interest rate/.test(d))return'Interest rates set the cost of borrowing for firms and the reward for saving for households.';
  return'B’s policy: '+d+'.';}
function reportText(r){return[r.title,'',r.lede,'',...r.items.map(x=>'• '+x),...(r.secLines.length?['','Jobs by industry, averaged since it began',...r.secLines.map(x=>'• '+x)]:[]),...(r.placeLines.length?['','Places',...r.placeLines.map(x=>'• '+x.replace(/<\/?b>/g,''))]:[]),...(r.why.length?['','Why',...r.why.map(x=>'• '+x)]:[]),'',r.note].join('\n');}
function showReport(r){report=r;const el=$('report');el.hidden=false;
  el.innerHTML='<div class="rhead"><h2>'+esc(r.title)+'</h2><div class="row"><button id="rp-print">Printable report</button><button id="rp-copy">Copy as text</button><button id="rp-close" aria-label="Close report">Close</button></div></div><p class="note">'+esc(r.lede)+'</p>'+
    '<ul class="rlist">'+r.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+
    (r.secLines.length?'<h3>Jobs by industry, averaged since it began</h3><ul class="rlist">'+r.secLines.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
    (r.placeLines.length?'<h3>Places</h3><ul class="rlist">'+r.placeLines.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'')+
    (r.gainLines&&r.gainLines.length?'<h3>Who gained and who lost</h3><ul class="rlist">'+r.gainLines.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
    (r.why.length?'<h3>Why</h3><ul class="rlist">'+r.why.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+'<p class="note">'+esc(r.note)+'</p>';
  el.scrollIntoView({behavior:'smooth',block:'start'});}
function renderReportBar(){const bar=$('reportbar');if(!bar||!A)return;const g=ghost;
  if(B){bar.hidden=false;const m=A.M.t-forkT;$('rb-text').textContent=m<3?'Let A and B run a few months, then ask what changed.':'A and B have run '+m+' months apart'+(g&&g.final?'; measured over three years.':'.');$('rb-go').textContent='Explain the difference';$('rb-go').disabled=m<3||!g;return;}
  if(g&&g.mode==='shock'){bar.hidden=false;const m=Math.min(GHOSTMAX,A.M.t-g.t0);$('rb-text').textContent=m>=GHOSTMAX?'Measured the '+g.label.toLowerCase()+' over three years against the same economy without it.':'Measuring the '+g.label.toLowerCase()+' against the same economy without it: '+m+' of '+GHOSTMAX+' months.';
    $('rb-go').textContent='What did it do?';$('rb-go').disabled=m<3;return;}
  bar.hidden=true;}
function runReport(){const g=ghost;if(!g)return;
  if(g.mode==='policy'){if(!B)return;const d=policyDiff();showReport(buildReport(shadowPairs(),{t0:g.t0,policy:d.length?d:['(no policy difference yet)']}));return;}
  if(B)return;showReport(buildReport(shadowPairs(),{t0:g.t0,kind:g.kind,label:g.label,flood:g.flood}));}
document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
  if(t.closest('#rb-go'))runReport();
  else if(t.closest('#rp-close')){$('report').hidden=true;report=null;}
  else if(t.closest('#rp-print')&&report)printReport(report);
  else if(t.closest('#pv-close')){$('printview').hidden=true;document.body.classList.remove('printing');}
  else if(t.closest('#pv-print')){try{window.print();}catch(err){say('Printing isn’t available here; use Copy as text instead.');}}
  else if(t.closest('#rp-copy')&&report){const txt=reportText(report);const done=()=>say('Copied the report.');try{navigator.clipboard.writeText(txt).then(done,()=>say('Couldn’t copy here; select the text instead.'));}catch(err){say('Couldn’t copy here; select the text instead.');}}});
// ---- industries card ----
function renderInd(){const el=$('ind-card');if(!el||!A)return;const M=A.M,H=M.hist;const n=SECTORS.map(()=>0);for(const f of M.firms)n[f.sec||0]+=f.workers.length;const tot=sumv(n)||1,mx=Math.max(...n)||1;
  const rows=SECTORS.map((s,k)=>{const h=H['s_'+s.id]||[];const prev=h.length>12?h[h.length-13]:null;const ch=prev?((n[k]/Math.max(1,prev)-1)*100):null;const r=realN(n[k]);
    return'<tr><th scope="row">'+esc(s.name)+'<i class="b" style="width:'+Math.max(1,n[k]/mx*100).toFixed(1)+'%"></i></th><td class="num">'+(n[k]/tot*100).toFixed(1)+'%</td><td class="num">'+(ch===null?'–':Math.abs(ch)<0.5?'0%':(ch>0?'+':'−')+Math.abs(ch).toFixed(0)+'%')+'</td></tr>';}).join('');
  const key=rows;if(el.dataset.k===key)return;el.dataset.k=key;
  el.innerHTML='<h2>Industries</h2><table class="ind"><thead><tr><th scope="col">Industry</th><th scope="col" class="num">Share of jobs</th><th scope="col" class="num">Past year</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p class="note">Households buy from every industry. Health care, education and construction also sell to the government, and tech, health, education, manufacturing and the port sell to the rest of the world, which pays for what the region buys from outside.</p>';}

// ---- a one-page printable report: the numbers side by side, what changed, for whom, and why ----
function printReport(r){const P=r.pairs,M=A.M,av=(k,i)=>(P[0][i][k]+P[1][i][k])/2,pl=PLACES[place],gb=M.net==='gb';
  const m$=v=>withScale(()=>fmt$(v)),rows=[['Unemployment',v=>v.toFixed(1)+'%','u'],['Households working',v=>Math.round(v).toLocaleString('en-US'),'working'],['Output (first month = 100)',v=>(v/Math.max(1e-9,P[0][1].gdp)*100).toFixed(1),'gdp'],
    ['Price level',v=>(v/P[0][1].cpi*100).toFixed(1),'cpi'],['Interest rate',v=>v.toFixed(2)+'%','rate'],['Government debt (% of a year’s output)',v=>v.toFixed(0)+'%','debt']];
  if(M.zones)rows.push(['Typical rent',v=>'$'+Math.round(v).toLocaleString('en-US')+'/mo','rent'],['Typical home price',v=>m$(v),'hp'],['Average commute',v=>v.toFixed(1)+' min','com'],['Commuters driving',v=>v.toFixed(0)+'%','drive'],['Evictions since the start',v=>Math.round(v).toLocaleString('en-US'),'ev'],['Hospital nursing posts unfilled',v=>v.toFixed(0)+'%','ngap']);
  const body=rows.filter(([, ,k])=>Number.isFinite(av(k,0))&&Number.isFinite(av(k,1))).map(([n,f,k])=>{const x=av(k,0),y=av(k,1);return'<tr><td>'+esc(n)+'</td><td>'+esc(f(x))+'</td><td>'+esc(f(y))+'</td></tr>';}).join('');
  const what=r.ctx.policy?'Policy: '+r.ctx.policy.join('; '):'Event: '+r.ctx.label;
  const L=(h,a)=>a&&a.length?'<h3>'+h+'</h3><ul>'+a.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'';
  let el=$('printview');if(!el){el=document.createElement('div');el.id='printview';el.className='printview';document.body.appendChild(el);}
  el.innerHTML='<div class="pv-bar"><button id="pv-print" class="primary">Print or save as PDF</button><button id="pv-close">Close</button></div><article class="pv-page">'+
    '<header><div class="pv-kicker">A Thousand Households · '+esc(pl.name)+(M.live?' · started from '+esc(M.live.labels?M.live.labels.unemp:'today')+'’s numbers':'')+'</div><h1>'+esc(r.title)+'</h1><p>'+esc(what)+'. '+esc(r.lede)+'</p></header>'+
    '<table class="pv-t"><thead><tr><th></th><th>'+(r.ctx.policy?'With B’s policy':'With the '+esc(r.ctx.label.toLowerCase()))+'</th><th>'+(r.ctx.policy?'With A’s':'Without it')+'</th></tr></thead><tbody>'+body+'</tbody></table>'+
    L('What changed',r.items.map(esc))+L('Who gained and who lost',(r.gainLines||[]).map(esc))+L('Places',r.placeLines)+L('Jobs by industry',r.secLines.map(esc))+L('Why',r.why.map(esc))+
    '<footer><p>'+esc(r.note)+' Numbers are averages of the two comparisons, after '+r.months+' month'+(r.months===1?'':'s')+'. Each simulated household stands for about '+Math.round((pl.realHH||M.nh)/(M.nh0||M.nh)).toLocaleString('en-US')+' real ones. This is a model for building intuition, not a forecast.</p></footer></article>';
  el.hidden=false;document.body.classList.add('printing');el.scrollTop=0;}
