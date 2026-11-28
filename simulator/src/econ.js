// ===== The economist's desk: the model next to real life, who wins and who loses, where the money goes,
// and (when comparing) where two futures part ways on the map =====
const ECON={base:null,pKey:'',marks:0,forM:null,diff:false,dm:'unemp',grp:'tenure'};
// latest real figures (checked October 2026): sources are linked on the card
const REAL={ma:{u:4.3,when:'September 2026',src:['Mass.gov: September jobs report','https://www.mass.gov/news/massachusetts-gains-jobs-labor-force-continues-to-grow-in-september'],
    pov:9.7,kidPov:11.1,povSrc:['USAFacts: poverty in Massachusetts','https://usafacts.org/answers/what-is-the-us-poverty-rate/state/massachusetts/'],
    b30:52.4,b30Src:['USAFacts: housing costs in Massachusetts','https://usafacts.org/answers/how-many-households-in-the-united-states-spend-too-much-on-housing/state/massachusetts/'],
    b50:25.6,b50Src:['Stacker: rent burden in Massachusetts (2023 Census data)','https://stacker.com/massachusetts/half-renters-pay-more-30-their-income-shelter-amid-worsening-affordable-housing-shortage-heres-how'],
    // 17.4 filings per 1,000 renter households in April to September 2024: about 3.5 per 100 over a year
    filed:3.5,filedSrc:['MHP Housing Stability Monitor, 4th edition','https://www.mhp.net/assets/resources/documents/Housing-Stability-Monitor-4th-Edition-February-2025.pdf']},
  boston:{pov:16.6,when:'American Community Survey',src:['Data USA: Boston, MA','https://datausa.io/profile/geo/boston-ma']},
  chelsea:{u:4.6,uWhen:'August 2026',uSrc:['YCharts: Chelsea unemployment (BLS local area data)','https://ycharts.com/indicators/chelsea_ma_unemployment_rate'],
    rent:74,fb:46,inc:72179,pov:20.7,when:'2024 American Community Survey',src:['Data USA: Chelsea, MA','https://datausa.io/profile/geo/chelsea-ma/']}};
const ec$=v=>'$'+Math.round(v).toLocaleString('en-US');
function ecMedian(a){if(!a.length)return 0;a=a.slice().sort((x,y)=>x-y);return a[a.length>>1];}
function ecPovLine(n){return 15060+5380*Math.max(0,(n||1)-1);}// HHS poverty guideline, 2024, 48 states
// people, not households: a household is one or two adults plus its children
const ecPeople=h=>((h.size0||h.size||1)>0.95?2:1)+(h.kids?h.kids.length:0);
// the 2024 guideline, moved with the model's prices so it stays the same real line as the years go by
const ecPoor=(M,h)=>(h.gross||0)*12*(M.money||1)<ecPovLine(ecPeople(h))*(M.cpi0?M.cpi/M.cpi0:1);
function ecPovRate(M,H,kids){let n=0,p=0;for(const h of H){const k=kids?(h.kids?h.kids.length:0):ecPeople(h);if(!k)continue;n+=k;if(ecPoor(M,h))p+=k;}return n?p/n*100:0;}
const WHY_POV={lo:'Why lower: the model has at most one earner and two adults per household and pays part-time and cash workers close to the minimum wage, so it misses some of the very lowest incomes.',hi:'Why higher: the model has one earner per household, so it can’t show a second parent’s or roommate’s paycheck, and its minimum wage follows average pay, so the part-time poor rise or fall with it.'};
function ecChelsea(M){return M.zones?M.zones.findIndex(z=>z.id==='chelsea'):-1;}

// ---- real life next to the model ----
// unemployment bounces month to month in a small sample: the card shows the last six months' average
function ecAvgU(M,key,v){const H=ECON.u||(ECON.u={});const a=H[key]||(H[key]=[]);if(!a.length||a[a.length-1][0]!==M.t)a.push([M.t,v]);while(a.length>6)a.shift();return a.reduce((t,x)=>t+x[1],0)/a.length;}
function ecReality(M){const ci=ecChelsea(M),lf=M.hh.filter(h=>!h.ret),u=ecAvgU(M,'r',lf.length?lf.filter(h=>h.emp===null).length/lf.length*100:0),rows=[];
  const reg=M.net==='ma'?'Massachusetts':M.net==='gb'?'Greater Boston':M.zones?'the corridor (Chelsea to Mission Hill)':'the whole economy';
  rows.push({k:'Unemployment, '+reg,m:u,r:REAL.ma.u,f:v=>v.toFixed(1)+'%',note:'Massachusetts, '+REAL.ma.when+'. The model’s figure is the average of the last six months',src:REAL.ma.src});
  if(ci>=0){const C=M.hh.filter(h=>h.zone===ci);if(C.length>=20){const cl=C.filter(h=>!h.ret),R=REAL.chelsea,mo=12*(M.money||1);
    rows.push({k:'Unemployment, Chelsea',m:ecAvgU(M,'c',cl.length?cl.filter(h=>h.emp===null).length/cl.length*100:0),r:R.u,f:v=>v.toFixed(1)+'%',note:R.uWhen+(C.length<400?'. Chelsea is only '+C.length+' simulated households at this size, so its rate bounces; a bigger economy (Size, at the top) steadies it':''),src:R.uSrc});
    rows.push({k:'Homes rented, Chelsea',m:C.filter(h=>h.renter).length/C.length*100,r:R.rent,f:v=>Math.round(v)+'%',note:R.when,src:R.src});
    if(M.traits)rows.push({k:'Born abroad, Chelsea',m:C.filter(h=>h.fb).length/C.length*100,r:R.fb,f:v=>Math.round(v)+'%',note:R.when,src:R.src});
    rows.push({k:'Median household income, Chelsea',m:ecMedian(C.map(h=>(h.gross||0)*mo)),r:R.inc,f:v=>ec$(v),note:R.when,src:R.src,scale:1000});
    rows.push({k:'People in poverty, Chelsea',m:ecPovRate(M,C),r:R.pov,f:v=>v.toFixed(1)+'%',note:R.when+'. The model uses the 2024 federal poverty guideline, moved with its prices'+(C.length<400?'; at this size Chelsea is only '+C.length+' simulated households':''),src:R.src,why:WHY_POV});}}
  // housing and poverty statewide: only the Massachusetts economy covers the same ground as the published figures
  if(M.net==='ma'&&M.traits){const R=REAL.ma,rent=M.hh.filter(h=>h.renter&&!h.sub&&!h.dbl),fm=M.filedM||[],nr=M.hh.filter(h=>h.renter).length;
    rows.push({k:'People in poverty, Massachusetts',m:ecPovRate(M,M.hh),r:R.pov,f:v=>v.toFixed(1)+'%',note:'2024',src:R.povSrc,why:WHY_POV});
    rows.push({k:'Children in poverty, Massachusetts',m:ecPovRate(M,M.hh,true),r:R.kidPov,f:v=>v.toFixed(1)+'%',note:'2024',src:R.povSrc,why:{hi:'Why higher: the model has one earner per household, and most poor children in it have a parent on disability or working part-time with no second paycheck; real two-parent families more often have one.',lo:WHY_POV.lo}});
    if(rent.length)rows.push({k:'Renters paying 30% or more of income for rent',m:rent.filter(h=>h.burden>=0.3).length/rent.length*100,r:R.b30,f:v=>Math.round(v)+'%',note:'Massachusetts, 2024. The model counts renters at market rent',src:R.b30Src});
    if(rent.length)rows.push({k:'Renters paying half their income or more',m:rent.filter(h=>h.burden>=0.5).length/rent.length*100,r:R.b50,f:v=>Math.round(v)+'%',note:'Massachusetts, 2023',src:R.b50Src});
    if(fm.length>=6&&nr)rows.push({k:'Eviction filings a year, per 100 renter households',m:fm.reduce((a,x)=>a+x,0)*12/fm.length/nr*100,r:R.filed,f:v=>v.toFixed(1),note:'Massachusetts, April to September 2024 (17.4 per 1,000 renters in six months). The model’s figure is the last '+(fm.length===12?'year':fm.length+' months, scaled to a year'),src:R.filedSrc,why:{hi:'Why higher: early on, the model’s lowest-income renters are still sorting themselves into homes they can afford (moving, doubling up, leaving the state), so filings run high for the first couple of years and then settle closer to the real rate.',lo:'Why lower: the model’s landlords file only after three months of missed rent; many real landlords file sooner.'}});}
  const bi=M.zones?M.zones.findIndex(z=>z.id==='boston'):-1;
  if(bi>=0&&M.traits){const B=M.hh.filter(h=>h.zone===bi);if(B.length>=50)rows.push({k:'People in poverty, Boston',m:ecPovRate(M,B),r:REAL.boston.pov,f:v=>v.toFixed(1)+'%',note:REAL.boston.when,src:REAL.boston.src,why:WHY_POV});}
  return rows;}
function ecRealCard(M){const el=$('real-card');if(!el)return;const rows=ecReality(M);
  const bar=(v,mx,cls)=>'<i class="'+cls+'" style="width:'+Math.max(1,Math.min(100,v/mx*100)).toFixed(1)+'%"></i>';
  el.innerHTML='<h2>The model and real life</h2><p class="note">How this economy compares with the latest real numbers. The model isn’t fitted to match each one; these are what it produces from its own rules. Close is a good sign; far apart is worth asking why.</p>'+
    '<div class="ec-real">'+rows.map(r=>{const mx=Math.max(r.m,r.r)*1.15||1,gap=r.r?Math.abs(r.m-r.r)/r.r:0,tag=gap<=0.12?'close':gap<=0.3?'near':'far';
      return'<div class="ecr"><div class="ecr-k">'+esc(r.k)+' <span class="ecr-t ecr-'+tag+'">'+(tag==='close'?'close':tag==='near'?'in range':'far off')+'</span></div>'+
        '<div class="ecr-b"><span>Model</span>'+bar(r.m,mx,'m')+'<b>'+esc(r.f(r.m))+'</b></div><div class="ecr-b"><span>Real</span>'+bar(r.r,mx,'r')+'<b>'+esc(r.f(r.r))+'</b></div>'+
        '<div class="ecr-n">'+esc(r.note)+' · <a href="'+r.src[1]+'" target="_blank" rel="noopener">'+esc(r.src[0])+'</a></div>'+(tag==='far'&&r.why?'<div class="ecr-n">'+esc(typeof r.why==='string'?r.why:r.m<r.r?r.why.lo:r.why.hi)+'</div>':'')+'</div>';}).join('')+'</div>';}

// ---- who wins and who loses ----
// each household's money left after taxes, housing, fares and childcare, in today's prices
const ecVal=(M,h)=>(h.inc||0)/(M.cpi||1);
function ecGroups(M,snap,grp){const G=[];const ci=ecChelsea(M);
  if(grp==='tenure'){G.push(['Renters',h=>snap(h).renter],['Owners',h=>!snap(h).renter],['Renters in subsidized housing',h=>snap(h).sub]);}
  else if(grp==='income'){const q=['Lowest fifth','Second fifth','Middle fifth','Fourth fifth','Top fifth'];q.forEach((n,i)=>G.push([n+' by income',h=>snap(h).q===i]));}
  else if(grp==='who'){G.push(['Out of work at the start',h=>snap(h).un],['Retired or on disability',h=>snap(h).ret],['Families with children',h=>snap(h).kids],['Paid in cash',h=>snap(h).cash],['Born abroad',h=>snap(h).fb]);}
  else{const Z=M.zones||[];const big=Z.map((z,i)=>[i,M.hh.filter(h=>h.zone===i).length]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);const pick=(ci>=0?[ci]:[]).concat(big.filter(i=>i!==ci)).slice(0,8);
    for(const i of pick)G.push([Z[i].name,h=>snap(h).zone===i]);}
  return G;}
function ecSnap(M){const q=M.hh.map(h=>h.gross||0).sort((a,b)=>a-b),cut=k=>q[Math.floor(q.length*k/5)]||0,cuts=[cut(1),cut(2),cut(3),cut(4)],m=new Map();
  for(const h of M.hh)m.set(h.uid,{v:ecVal(M,h),renter:!!h.renter,sub:!!h.sub,q:cuts.filter(c=>(h.gross||0)>=c).length,zone:h.zone,un:h.emp===null&&!h.ret,ret:!!h.ret,kids:!!(h.kids&&h.kids.length),cash:!!h.cash,fb:!!h.fb,emp:h.emp!==null});return m;}
function ecWinRows(){const M=A.M;let rows=[],title='',sub='';
  if(B){const mB=new Map(B.M.hh.map(h=>[h.uid,h])),sA=ecSnap(M),snap=h=>sA.get(h.uid);
    title='In B compared with A';sub='The same households in both futures, '+(M.t-forkT)+' month'+(M.t-forkT===1?'':'s')+' after the split. Money left after taxes, rent or mortgage, fares and childcare, in today’s prices.';
    for(const[n,f]of ecGroups(M,snap,ECON.grp)){let a=0,b=0,k=0;for(const h of M.hh){const o=snap(h);if(!o||!f(h))continue;const hb=mB.get(h.uid);if(!hb)continue;a+=ecVal(M,h);b+=ecVal(B.M,hb);k++;}if(k>=5)rows.push({n,ch:a>0?b/a-1:0,k});}}
  else{const S=ECON.base;if(!S)return null;const snap=h=>S.snap.get(h.uid);
    title='Who’s better off since '+S.why;sub='Households here then and now, '+(M.t-S.t)+' month'+(M.t-S.t===1?'':'s')+' later. Money left after taxes, rent or mortgage, fares and childcare, in today’s prices. Households that moved away aren’t counted.';
    for(const[n,f]of ecGroups(M,snap,ECON.grp)){let a=0,b=0,k=0;for(const h of M.hh){const o=snap(h);if(!o||!f(h))continue;a+=o.v;b+=ecVal(M,h);k++;}if(k>=5)rows.push({n,ch:a>0?b/a-1:0,k});}}
  return{title,sub,rows};}
function ecWinCard(){const el=$('win-card');if(!el)return;const R=ecWinRows();if(!R){el.innerHTML='';return;}
  const mx=Math.max(0.05,...R.rows.map(r=>Math.abs(r.ch)));const tabs=[['tenure','Renters and owners'],['income','By income'],['who','Who they are']].concat(A.M.zones?[['place','By neighborhood']]:[]);
  el.innerHTML='<h2>'+esc(R.title)+'</h2><p class="note">'+esc(R.sub)+'</p><div class="ec-tabs">'+tabs.map(([k,t])=>'<button type="button" class="ms-chip" data-ec-grp="'+k+'" aria-pressed="'+(ECON.grp===k)+'">'+t+'</button>').join('')+'</div>'+
    (R.rows.length?'<div class="ec-win">'+R.rows.map(r=>{const w=Math.abs(r.ch)/mx*50;return'<div class="ecw"><span class="ecw-n">'+esc(r.n)+'</span><span class="ecw-bar"><i class="'+(r.ch>=0?'up':'dn')+'" style="'+(r.ch>=0?'left:50%':'right:50%')+';width:'+w.toFixed(1)+'%"></i><em></em></span><b class="'+(r.ch>=0?'up':'dn')+'">'+(r.ch>=0?'+':'−')+(Math.abs(r.ch)*100).toFixed(1)+'%</b></div>';}).join('')+'</div>':'<p class="note">Not enough households in these groups yet.</p>')+
    (B?'':'<p class="note">The comparison restarts whenever you change a policy or hit the economy with a shock. <button type="button" class="linkish" data-ec-rebase>Start counting from this month</button></p>');}
function ecRebase(why){const M=A.M;ECON.base={t:M.t,why,snap:ecSnap(M)};}

// ---- where the money goes ----
// one bar for each side of the economy: what came in, what went out, colored by who was on the other end
const EC_WHO={hh:['Households','--accent'],firms:['Businesses','--ink'],gov:['City and state','--mark'],land:['Landlords','--serB'],bank:['The bank','--muted'],world:['Outside the region','--red']};
function ecFlowCard(){const el=$('flow-card');if(!el)return;const M=A.M,F=M.flow;if(!F){el.innerHTML='';return;}
  const realHH=(typeof PLACES!=='undefined'&&PLACES[place]&&PLACES[place].realHH)||M.hh.length,k=(M.money||1)*realHH/Math.max(1,M.hh.length);
  const fm=v=>{v*=k;return v>=1e9?'$'+(v/1e9).toFixed(2)+' billion':v>=1e6?'$'+Math.round(v/1e6).toLocaleString('en-US')+' million':ec$(v);};
  const S=[['Households',[['firms',F.wages,'Wages'],['gov',F.transfers,'Benefits, Social Security, aid'],['land',F.rent,'Rent, to landlords who live here']],[['firms',F.spend,'Spending'],['land',F.rent,'Rent'],['gov',F.taxes,'Taxes and fares'],['bank',F.mort,'Mortgages'],['world',F.imports,'Spent outside the region']]],
    ['Businesses',[['hh',F.spend,'Sales to households'],['gov',F.gov,'Sales to the government']],[['hh',F.wages,'Wages'],['bank',F.bank,'Loan interest'],['gov',F.corp,'Business taxes']]],
    ['City and state',[['hh',F.taxes,'Taxes and fares'],['firms',F.corp,'Business taxes']],[['hh',F.transfers,'Benefits and aid'],['firms',F.gov,'Buying from businesses']]]];
  const mx=Math.max(...S.flatMap(([,a,b])=>[a,b].map(x=>x.reduce((t,y)=>t+Math.max(0,y[1]),0))));
  // bars grow or shrink from last month's sizes to this month's, so a shift in where the money goes is something you see happen
  const W0=ECON.flowW||{},W1={};let sec='';
  const bar=(segs,lbl)=>{const tot=segs.reduce((t,y)=>t+Math.max(0,y[1]),0),bk=sec+'|'+lbl,bw=+(tot/mx*100).toFixed(1);W1[bk]=bw;return'<div class="ecm-row"><span class="ecm-l">'+lbl+'</span><span class="ecm-bar" data-w="'+bw+'" style="width:'+(W0[bk]!==undefined?W0[bk]:bw)+'%">'+segs.filter(y=>y[1]>0).map(([w,v,l])=>{const sk=bk+'|'+l,f=+(v/Math.max(1e-9,tot)).toFixed(4);W1[sk]=f;return'<i data-f="'+f+'" style="flex-grow:'+(W0[sk]!==undefined?W0[sk]:f)+';background:var('+EC_WHO[w][1]+')" title="'+esc(l+': '+fm(v))+'"></i>';}).join('')+'</span><b>'+fm(tot)+'</b></div>'+
    '<ul class="ecm-k">'+segs.filter(y=>y[1]>0).map(([w,v,l])=>'<li><i style="background:var('+EC_WHO[w][1]+')"></i>'+esc(l)+' <span>'+fm(v)+'</span></li>').join('')+'</ul>';};
  const gap=F.taxes+F.corp-F.transfers-F.gov-F.govInt;
  el.innerHTML='<h2>Where the money went this month</h2><p class="note">Counted from every household, business and government in the simulation, then scaled up to the '+Math.round(realHH).toLocaleString('en-US')+' real households it stands for. Colors show who was on the other end. Landlords are mostly other households here; their rent comes back as income.</p>'+
    S.map(([n,i,o])=>{sec=n;return'<div class="ecm"><h4>'+n+'</h4>'+bar(i,'In')+bar(o,'Out')+'</div>';}).join('')+
    '<p class="note">'+(gap<0?'City and state spent '+fm(-gap)+' more than they took in this month, counting interest on the debt. They borrow the difference.':'City and state took in '+fm(gap)+' more than they spent this month, after interest on the debt, and paid down what they owe.')+'</p>';
  ECON.flowW=W1;requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const b of el.querySelectorAll('.ecm-bar'))b.style.width=b.dataset.w+'%';for(const i of el.querySelectorAll('.ecm-bar i'))i.style.flexGrow=i.dataset.f;}));}

// ---- where A and B part ways, on the map ----
// memoized: econOver asks for this every frame, but it only changes when either economy advances
function ecDiffVals(metric){const k=A.M.t+'|'+B.M.t+'|'+metric+'|'+A.M.moves.length+'|'+B.M.moves.length,c=ECON.dvc;if(c&&c.k===k&&c.A===A.M&&c.B===B.M)return c.v;const v=ecDiffVals0(metric);ECON.dvc={k,A:A.M,B:B.M,v};return v;}
function ecDiffVals0(metric){const a=zoneStats0(A.M),b=zoneStats0(B.M);return a.map((s,i)=>{const t=b[i]||s;if(metric==='unemp')return t.unemp-s.unemp;if(metric==='rent')return(B.M.zones[i].rentU/A.M.zones[i].rentU-1)*100;if(metric==='pop')return(t.n/Math.max(1,s.n)-1)*100;return 0;});}
function econOver(ctx,M,now){if(!B||!ECON.diff||!M.zones||!MAPM.paths)return;const d=ecDiffVals(ECON.dm),mx=Math.max(0.5,...d.map(Math.abs));
  GEOS().forEach((g,gi)=>{const zi=zoneIndexOfGeo(gi);if(zi<0)return;const v=d[zi]||0,t=ECON.dm==='unemp'?-v/mx:v/mx*(ECON.dm==='rent'?-1:1);ctx.fillStyle=divCol(clampv(t,-1,1));ctx.globalAlpha=0.9;ctx.fill(MAPM.paths[gi]);ctx.globalAlpha=1;ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1;ctx.stroke(MAPM.paths[gi]);});
  if(LAYERS.labels)drawLabels(ctx,M);}
function ecDiffStrip(){let el=$('econmap');const mc=$('mapcard');if(!mc)return;if(!el){el=document.createElement('div');el.id='econmap';el.className='mapstory';const lg=$('maplegend');mc.insertBefore(el,lg);}
  if(!B||!A.M.zones){el.hidden=true;el.innerHTML='';ECON.diff=false;mc.classList.remove('ms-mode');return;}el.hidden=false;
  const ch=(on,a,t)=>'<button type="button" class="ms-chip" '+a+' aria-pressed="'+on+'">'+t+'</button>';
  el.innerHTML='<div class="ms-top">'+ch(ECON.diff,'data-ec-diff','Where A and B differ')+(ECON.diff?[['unemp','Unemployment'],['rent','Rent'],['pop','Who lives there']].map(([k,t])=>ch(ECON.dm===k,'data-ec-dm="'+k+'"',t)).join(''):'')+'</div>'+
    (ECON.diff?'<p class="ms-note">'+(ECON.dm==='unemp'?'Blue: fewer people out of work in B than in A. Red: more.':ECON.dm==='rent'?'Blue: rent lower in B than in A. Red: higher.':'Blue: more households live there in B than in A. Red: fewer.')+' Gray: about the same.</p>':'');
  mc.classList.toggle('ms-mode',ECON.diff);}

// ---- each render ----
function renderEcon(){const M=A&&A.M;if(!M)return;if(typeof etabsApply==='function')etabsApply();if(typeof polPanelRender==='function')polPanelRender();
  for(const b of document.querySelectorAll('.shocks .maponly'))b.hidden=!M.zones;
  // the winners-and-losers count restarts with a new economy, a policy change or a shock
  const pk=JSON.stringify(A.P),mk=(M.marks||[]).length;
  if(ECON.forM!==M){ECON.forM=M;ECON.u={};ECON.pKey=pk;ECON.marks=mk;ecRebase('the start');}
  else if(pk!==ECON.pKey){ECON.pKey=pk;ecRebase('your last policy change');}
  else if(mk!==ECON.marks){ECON.marks=mk;ecRebase('the last shock');}
  if(MODE&&MODE!=='explore'&&!document.body.classList.contains('show-econ'))return;
  try{if(!uiOff('real-card'))ecRealCard(M);else uiStale().add('econ');if(!uiOff('win-card'))ecWinCard();else uiStale().add('econ');if(!uiOff('flow-card'))ecFlowCard();else uiStale().add('econ');ecDiffStrip();}catch(e){console.error(e);}}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ec-grp],[data-ec-rebase],[data-ec-diff],[data-ec-dm]');if(!t)return;
    if(t.dataset.ecGrp)ECON.grp=t.dataset.ecGrp;else if(t.dataset.ecRebase!==undefined)ecRebase('the month you chose');else if(t.dataset.ecDiff!==undefined){ECON.diff=!ECON.diff;MAPM.baseKey=null;}else if(t.dataset.ecDm)ECON.dm=t.dataset.ecDm;
    ecWinCard();ecDiffStrip();});}
