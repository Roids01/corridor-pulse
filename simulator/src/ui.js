// ===== Dashboard =====
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const when=t=>t<=0?'Start':'Y'+(Math.floor((t-1)/12)+1)+' '+MON[(t-1)%12];
const whenLong=t=>t<=0?'the start':'Year '+(Math.floor((t-1)/12)+1)+', '+MON[(t-1)%12];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ---------- places (sourced figures) ----------
const PLACES={
 simple:{name:'A simple economy',sigma:0.45,median:null,money:5000,facts:null,mix:US_MIX},
 us:{name:'United States',sigma:0.5,median:83730,realHH:132e6,mix:US_MIX,facts:[['Median household income','$83,730 a year (2024)'],['Income inequality (Gini)','about 0.48']],
   src:[['Census Bureau, Income in the United States: 2024','https://www.census.gov/library/publications/2025/demo/p60-286.html']],
   note:'Dollar amounts start at the national median. The model’s skill spread is a modest stand-in for real inequality.'},
 boston:{name:'Boston',sigma:0.55,median:97344,realHH:283000,mix:BOS_MIX,facts:[['Median household income','$97,344 a year (2024)'],['Income inequality (Gini)','0.543, among the 10 highest of major US cities (2012–2017)'],['Poverty rate','16.6%'],['Homeownership','35.7%'],['Population','666,442']],
   src:[['Data USA: Boston, MA','https://datausa.io/profile/geo/boston-ma'],['Patch: Boston among top 10 cities for income inequality','https://patch.com/massachusetts/boston/boston-among-top-10-us-cities-income-inequality']],
   note:'Dollar amounts start at Boston’s median income, and Boston gets a wider skill spread than the US for its higher inequality. Housing and the regional economy are not modeled yet.'},
 corridor:{name:'Chelsea, its neighbors and central Boston',sigma:0.25,mwRef:81777,zones:true,median:null,facts:null,nh:3600,realHH:CORRIDOR.reduce((a,z)=>a+z.hh,0)},
 ma:{name:'Massachusetts: all 351 cities and towns',sigma:0.32,mwRef:76200,zones:'ma',median:null,facts:null,nh:6000,realHH:MA_ZONES.reduce((a,z)=>a+z.hh,0)},
 gb:{name:'Greater Boston: the 177 MBTA Communities',sigma:0.3,mwRef:74500,zones:'gb',median:null,facts:null,nh:4000,realHH:GB_ZONES.reduce((a,z)=>a+z.hh,0)},
 chelsea:{name:'Chelsea, MA',sigma:0.5,median:72179,realHH:13716,mix:CHELSEA_MIX,facts:[['Median household income','$72,179 a year (2020–2024)'],['Poverty rate','20.7%'],['Homeownership','26.0%'],['Median gross rent','$1,956 a month'],['Population','40,130 (2025 estimate)'],['Largest industries','Health care, construction, food service']],
   src:[['Census QuickFacts: Chelsea city, MA','https://census.gov/quickfacts/fact/table/chelseacitymassachusetts,US/PST045219'],['Data USA: Chelsea, MA','https://datausa.io/profile/geo/chelsea-ma/']],
   note:'Dollar amounts start at Chelsea’s median income. No published inequality figure for Chelsea turned up, so it uses the national skill spread. Rent and housing are not modeled yet: three in four Chelsea households rent, which is the obvious next step.'}
};
let place='simple',sizeMult=1,startMode='typical',nextLive=null;
// today's numbers: the snapshot built into the page, replaced by fresher ones from Corridor Pulse when they arrive
function liveNumbers(){const L=(window.__liveData&&window.__liveData())||LIVE_SNAPSHOT;return{unemp:L.unemp.v,infl:L.infl.v,rate:L.rate.v,mort:L.mort.v,energy:L.energy?L.energy.v:null,labels:{unemp:L.unemp.label,infl:L.infl.label,rate:L.rate.label,mort:L.mort.label,energy:L.energy?L.energy.label:null}};}
// ---------- state ----------
let A=null,B=null,editing='A',forkT=0,playing=false,/* nothing runs until you choose a role, or Explore */acc=0,hoverT=null,followHH=null,followFirm=null,dirty=true,checkpoints=[];
const cur=()=>editing==='B'&&B?B:A;
function median(a){const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]||1;}
function warm(){const W=warmStart();for(;W.i<W.n;W.i++)step(W.M,W.P);return warmFinish(W);}
// the warm-up in two halves, so a long one can run a month at a time without freezing the page (resetAsync)
function warmStart(){const pl=PLACES[place],P=Object.assign({},DEFAULTS);
  const seed=nextSeed!=null?nextSeed>>>0:(Math.random()*4294967296)>>>0;nextSeed=null;
  let opts={sigma:pl.sigma,skillExp:pl.skillExp,mwRef:pl.mwRef,place,money:pl.money||5000,nh:Math.round((pl.nh||NH)*sizeMult),mix:pl.mix,seed};
  if(pl.zones){const ZD=pl.zones==='ma'?MA_ZONES:pl.zones==='gb'?GB_ZONES:CORRIDOR;const tot=ZD.reduce((a,z)=>a+z.hh,0);opts.zones=ZD;opts.median=ZD.reduce((a,z)=>a+z.median*z.hh,0)/tot;if(pl.zones==='gb'||pl.zones==='ma'){opts.net=pl.zones;opts.renterSkew=true;}}
  const M=newModel(opts);
  // settle in before the clock starts: longer for the quick, map-less economies so they start from a normal year
  // how long the economy settles before the clock starts: 18 months gets the map places nearly as settled as 36 (first-year
  // inflation 2.4% against 2.1%) in half the wait on a phone, at every size; statewide, 16; the quick map-less economies, 72.
  // COLD_BOOT: the economy made at page load only sits behind the lobby, and every way out of the lobby builds a new one, so it skips the warm-up
  const warmN=COLD_BOOT?0:pl.zones==='ma'?16:pl.zones?18:72;
  return{M,P,pl,seed,i:0,n:warmN};}
function warmFinish(W){const{M,P,pl,seed}=W;
  // the clock restarts at zero: dates stamped during the warm-up shift with it (a job held two years still counts as two years)
  {const T0=M.t;for(const h of M.hh)if(h.hiredT!==undefined)h.hiredT-=T0;for(const mv of M.moves||[])mv.t-=T0;}
  for(const k in M.hist)M.hist[k]=[];M.events=[];M.marks=[];M.pmarks=[];M.recession=[];M.inRec=false;M.t=0;M.filedM=[];// eviction filings count from the start of play, not the settling-in years
  M.cpiHist=M.cpiHist.slice(-13);
  for(const h of M.hh)h.story=[];for(const f of M.firms)f.story=[];
  if(pl.median&&!pl.zones){const gross=M.hh.map(h=>(h.inc||0)/(1-P.incomeTax/100));M.money=pl.median/12/median(gross);}
  if(M.zones)for(const z of M.zones){z.movedIn=0;z.movedOut=0;z.displacedOut=0;z.yrDisplaced=0;z.rent0=z.rentU;z.away=null;z.awayNow=null;z.leftRegion=0;}M.moves=[];if(M.region){M.region.out=0;M.region.where={};}// moves out of the region count from the start of play too
  const live=startMode==='live'?(nextLive||liveNumbers()):null;nextLive=null;if(live)applyLive(M,live);
  return{M,P,seed0:seed,log:[],lastP:JSON.stringify(P),size:sizeMult,live};}
function resetPre(){if(typeof DUEL!=='undefined'){DUEL.run=null;DUEL.res=null;}fam=null;ghost=null;report=null;if($('report'))$('report').hidden=true;MAPM.sel=-1;MAPM.dots=null;}
function resetPost(){B=null;editing='A';checkpoints=[];logStart();step(A.M,A.P);checkpoint();followHH=null;followFirm=null;pickHH();pickFirm();updateCompareUI();renderRewind();dirty=true;renderAll();setTimeout(hideBuild,0);}
function reset(){resetPre();A=warm();resetPost();}
// the same, a month of warm-up at a time, with a progress bar; done() runs once the new economy is ready
function resetAsync(done){resetPre();WARMING=true;let W;try{W=warmStart();}catch(e){WARMING=false;hideBuild();throw e;}const nm=PLACES[place].name;
  const tick=()=>{const t0=performance.now();try{do{step(W.M,W.P);W.i++;}while(W.i<W.n&&performance.now()-t0<40);}catch(e){WARMING=false;hideBuild();throw e;}buildProgress(W.i/W.n,'Settling '+nm+' in: month '+W.i+' of '+W.n);
    if(W.i<W.n)setTimeout(tick,0);else setTimeout(()=>{try{A=warmFinish(W);}finally{WARMING=false;}resetPost();if(done)done();},0);};setTimeout(tick,30);}
function logStart(){const L=A.live;A.M.events.unshift({t:0,txt:PLACES[place].name+': a new economy opens for business'+(L?', starting from today’s numbers: unemployment '+L.unemp.toFixed(1)+'% ('+L.labels.unemp+'), prices '+L.infl.toFixed(1)+'% higher than a year earlier ('+L.labels.infl+'), interest rate '+L.rate.toFixed(2)+'% and 30-year mortgages at '+L.mort.toFixed(2)+'% ('+L.labels.mort+')'+(L.energy!=null&&L.energy>=10?', and oil up '+Math.round(L.energy)+'% ('+L.labels.energy+'), so energy costs start high':''):''),kind:'good'});}
function checkpoint(){const M=A.M;if(checkpoints.length&&checkpoints[checkpoints.length-1].t===M.t)return;checkpoints.push({t:M.t,data:serialize(M,true),P:Object.assign({},A.P)});if(checkpoints.length>(M.nh>2000?25:45))checkpoints.splice(1,1);renderRewind();}
// ---------- charts ----------
const CH=[
 {k:'gdp',t:'Output',fmt:v=>v.toFixed(0),sub:M=>{const H=M.hist.gdp;if(H.length<13)return'Real goods and services, first month = 100';const g=(H.at(-1)/H.at(-13)-1)*100;return(g>=0?'+':'')+g.toFixed(1)+'% over the past year';}},
 {k:'infl',t:'Inflation',fmt:v=>v.toFixed(1)+'%',ref:2,refLabel:'2% target',bad:v=>v>5||v<-1,sub:()=>'Prices compared with a year ago'},
 {k:'unemp',t:'Unemployment',fmt:v=>v.toFixed(1)+'%',bad:v=>v>8,min0:true,sub:M=>Math.round(M.hist.unemp.at(-1)*M.nh/100).toLocaleString('en-US')+' of '+M.nh.toLocaleString('en-US')+' households out of work'},
 {k:'rate',t:'Interest rate',fmt:v=>v.toFixed(2)+'%',min0:true,sub:()=>A.P.auto?'Set by the central bank':'Set by you'},
 {k:'gini',t:'Wealth inequality',fmt:v=>v.toFixed(2),min0:true,sub:M=>{const s=wealthAll(M).sort((a,b)=>b-a);const tot=s.reduce((a,b)=>a+b,0)||1;return'Gini index. Top 10% hold '+Math.round(s.slice(0,Math.round(s.length/10)).reduce((a,b)=>a+b,0)/tot*100)+'% of wealth: savings, home equity and businesses';}},
 {k:'rent',t:'Typical rent',zones:true,get:M=>M.hist.rent.map(v=>v*M.money),fmt:v=>'$'+Math.round(v).toLocaleString('en-US'),sub:M=>{const H=M.hist.rent;const c=(H.at(-1)/H[0]-1)*100;return'A month, averaged over the region. '+(c>=0?'+':'')+c.toFixed(0)+'% since the start';}},
 {k:'hprice',t:'Home prices',zones:true,get:M=>M.hist.hprice.map(v=>v*M.money/1000),fmt:v=>'$'+Math.round(v).toLocaleString('en-US')+'k',sub:M=>'Typical home. Mortgage rate '+M.hist.mort.at(-1).toFixed(1)+'%; '+Math.round(M.hist.own.at(-1))+'% own their home'},
 {k:'pop',t:'Households',get:M=>{const sc=popScale(M),k=sc>1?1000:1;return M.hist.pop.map(v=>v*sc/k);},fmt:v=>popScale(A.M)>1?(v>=1e4?(v/1000).toFixed(1)+'M':Math.round(v).toLocaleString('en-US')+'k'):Math.round(v).toLocaleString('en-US'),sub:M=>{const sc=popScale(M),a=Math.round((M.arrivals||0)*sc),d=Math.round((M.departures||0)*sc);const f=Math.round((M.formed||0)*sc);return(sc>1?'In thousands. ':'')+(a||d?'Since the start: '+fmtN(a)+' moved in, '+fmtN(f)+' new households formed, '+fmtN(d)+' moved away or ended':'');}},
 {k:'debt',t:'Government debt',fmt:v=>v.toFixed(0)+'%',sub:M=>'Share of a year’s output'+(M.hist.debt.at(-1)<0?' (a surplus held as savings)':'')}
];
const chartEls=[];
function buildCharts(){const box=$('charts');box.innerHTML='';
  CH.forEach(c=>{const d=document.createElement('div');d.className='chart';d.id='ch-'+c.k;d.innerHTML='<div class="hd"><span class="t">'+c.t+' <button type="button" class="why-b" data-ewhy="'+c.k+'" aria-label="Why did '+c.t.toLowerCase()+' move?">Why?</button></span><span class="v" id="v-'+c.k+'"></span></div><div class="s" id="s-'+c.k+'"></div><canvas id="cv-'+c.k+'" aria-label="'+c.t+' over time"></canvas>';box.appendChild(d);
    const cv=d.querySelector('canvas');chartEls.push({c,cv});
    const move=e=>{const r=cv.getBoundingClientRect();const v=view();const idx=Math.round((e.clientX-r.left-v.pad)/(r.width-v.pad-14)*(v.n-1));hoverT=Math.max(v.start,Math.min(v.start+v.n-1,v.start+idx));showTip(e,c);drawCharts();};
    cv.addEventListener('pointermove',move);cv.addEventListener('pointerdown',move);
    cv.addEventListener('pointerleave',()=>{hoverT=null;$('tip').hidden=true;drawCharts();});});}
function view(){const n=A.M.hist.gdp.length,w=240,start=Math.max(0,n-w);return{start,n:Math.max(2,n-start),pad:34};}
function popScale(M){const pl=PLACES[place]||{};return pl.realHH?pl.realHH/(M.nh0||M.nh):1;}
const fmtN=n=>n>=1e4?Math.round(n/1000).toLocaleString('en-US')+'k':Math.round(n).toLocaleString('en-US');
function series(c,M){if(c.get){const raw=M.hist[c.k];if(!raw||!raw.length)return[];let S=c.get(M);const n=M.hist.gdp.length;if(S.length<n)S=Array(n-S.length).fill(S[0]).concat(S);return S;}
  const H=M.hist[c.k];if(c.k==='gdp'){const b=A.M.hist.gdp[0]||1;return H.map(v=>v/b*100);}return H;}
let TOK={};function readTok(){const cs=getComputedStyle(document.documentElement);['--ink','--muted','--line','--grid','--accent','--red','--band','--mark','--surface','--serA','--serB'].forEach(k=>TOK[k]=cs.getPropertyValue(k).trim());const m=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(TOK['--surface']||'');TOK.isDark=m?(parseInt(m[1],16)+parseInt(m[2],16)+parseInt(m[3],16))<300:false;MAPM.dots=MAPM.dots;dirty=true;}
function niceTicks(lo,hi){const span=hi-lo||1,step0=span/3,mag=Math.pow(10,Math.floor(Math.log10(step0))),n=step0/mag,st=(n<1.5?1:n<3.5?2:n<7.5?5:10)*mag;const out=[];for(let v=Math.ceil(lo/st)*st;v<=hi+1e-9;v+=st)out.push(+v.toFixed(6));return out;}
function drawChart({c,cv}){const dpr=Math.min(2,window.devicePixelRatio||1),r=cv.getBoundingClientRect();if(!r.width)return;
  if(cv.width!==Math.round(r.width*dpr)||cv.height!==Math.round(r.height*dpr)){cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);}
  const ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);const W=r.width,H=r.height;ctx.clearRect(0,0,W,H);
  const v=view(),SA=series(c,A.M).slice(v.start),SB=B?series(c,B.M).slice(v.start):null;if(!SA.length)return;
  const all=SB?SA.concat(SB.slice(Math.max(0,forkT-1-v.start))):SA;
  let lo=Math.min(...all),hi=Math.max(...all);if(c.ref!==undefined){lo=Math.min(lo,c.ref);hi=Math.max(hi,c.ref);}if(c.min0)lo=Math.min(0,lo);if(hi-lo<1e-6){hi+=1;lo-=c.min0?0:1;}const pv=(hi-lo)*0.1;hi+=pv;if(!c.min0||lo<0)lo-=pv;
  const pad=v.pad,right=B?14:8,x=i=>pad+i/(Math.max(1,v.n-1))*(W-pad-right),y=val=>6+(1-(val-lo)/(hi-lo))*(H-26);
  ctx.fillStyle=TOK['--band'];for(const[a,b]of A.M.recession){const ia=a-1-v.start,ib=b-1-v.start;if(ib<0)continue;ctx.fillRect(x(Math.max(0,ia)),6,Math.max(2,x(ib)-x(Math.max(0,ia))),H-26);}
  ctx.font='10px "IBM Plex Mono", monospace';ctx.fillStyle=TOK['--muted'];ctx.textAlign='right';ctx.textBaseline='middle';
  for(const tv of niceTicks(lo,hi)){const yy=Math.round(y(tv))+.5;ctx.strokeStyle=TOK['--grid'];ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(pad,yy);ctx.lineTo(W-right,yy);ctx.stroke();ctx.fillText(c.k==='gini'?tv.toFixed(2):(Math.abs(tv)>=100?tv.toFixed(0):+tv.toFixed(2))+'',pad-5,yy);}
  if(lo<0&&hi>0){ctx.strokeStyle=TOK['--muted'];ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(pad,Math.round(y(0))+.5);ctx.lineTo(W-right,Math.round(y(0))+.5);ctx.stroke();ctx.globalAlpha=1;}
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  for(let t=v.start+1;t<=v.start+v.n;t++){if((t-1)%12===0){const yr=Math.floor((t-1)/12)+1;if(v.n>120&&yr%2===0&&yr!==1)continue;ctx.fillText('Y'+yr,x(t-1-v.start),H-4);}}
  if(c.ref!==undefined){ctx.strokeStyle=TOK['--muted'];ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(pad,y(c.ref));ctx.lineTo(W-right,y(c.ref));ctx.stroke();ctx.setLineDash([]);ctx.textAlign='left';ctx.fillText(c.refLabel,pad+4,y(c.ref)-5);}
  ctx.strokeStyle=TOK['--accent'];ctx.fillStyle=TOK['--accent'];ctx.lineWidth=1.5;for(const m of A.M.pmarks||[]){const i=m.t-1-v.start;if(i<0)continue;const xx=Math.round(x(i))+.5;ctx.beginPath();ctx.moveTo(xx,6);ctx.lineTo(xx,H-20);ctx.stroke();ctx.beginPath();ctx.moveTo(xx,6);ctx.lineTo(xx+8,10);ctx.lineTo(xx,14);ctx.closePath();ctx.fill();}ctx.lineWidth=1;
  ctx.strokeStyle=TOK['--mark'];ctx.setLineDash([3,3]);for(const m of A.M.marks){const i=m.t-1-v.start;if(i<0)continue;ctx.beginPath();ctx.moveTo(x(i),6);ctx.lineTo(x(i),H-20);ctx.stroke();}ctx.setLineDash([]);
  if(B){const i=forkT-1-v.start;if(i>=0){ctx.strokeStyle=TOK['--muted'];ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(x(i),6);ctx.lineTo(x(i),H-20);ctx.stroke();ctx.globalAlpha=1;}}
  const line=(S,from,col)=>{ctx.strokeStyle=col;ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();let started=false;for(let i=Math.max(0,from);i<S.length;i++){started?ctx.lineTo(x(i),y(S[i])):ctx.moveTo(x(i),y(S[i]));started=true;}ctx.stroke();const li=S.length-1;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x(li),y(S[li]),3.5,0,7);ctx.fill();};
  // one economy on the chart: a soft wash under its line, fading toward the axis (two economies keep clean lines)
  if(!B&&SA.length>1){const m=/^#([0-9a-f]{6})$/i.exec(String(TOK['--accent']||'').trim());if(m){const n=parseInt(m[1],16),rgb=(n>>16)+','+((n>>8)&255)+','+(n&255),g=ctx.createLinearGradient(0,6,0,H-20);g.addColorStop(0,'rgba('+rgb+',.20)');g.addColorStop(1,'rgba('+rgb+',.02)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x(0),H-20);for(let i=0;i<SA.length;i++)ctx.lineTo(x(i),y(SA[i]));ctx.lineTo(x(SA.length-1),H-20);ctx.closePath();ctx.fill();}}
  line(SA,0,B?TOK['--serA']:TOK['--accent']);
  if(SB){line(SB,forkT-1-v.start,TOK['--serB']);ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.fillStyle=TOK['--ink'];ctx.textAlign='left';ctx.textBaseline='middle';
    let ya=y(SA.at(-1)),yb=y(SB.at(-1));if(Math.abs(ya-yb)<11){const m=(ya+yb)/2;if(ya<=yb){ya=m-6;yb=m+6;}else{ya=m+6;yb=m-6;}}ctx.fillText('A',x(SA.length-1)+5,ya);ctx.fillText('B',x(SB.length-1)+5,yb);}
  if(hoverT!==null){const i=hoverT-v.start;if(i>=0&&i<SA.length){ctx.strokeStyle=TOK['--ink'];ctx.globalAlpha=.4;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x(i),6);ctx.lineTo(x(i),H-20);ctx.stroke();ctx.globalAlpha=1;
    const dot=(S,col)=>{ctx.fillStyle=TOK['--surface'];ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x(i),y(S[i]),4.5,0,7);ctx.fill();ctx.stroke();};dot(SA,B?TOK['--serA']:TOK['--accent']);if(SB&&i>=forkT-1-v.start&&i<SB.length)dot(SB,TOK['--serB']);}}}
function showTip(e,c){const i=hoverT;const SA=series(c,A.M);if(i==null||i>=SA.length)return;const tip=$('tip');tip.hidden=false;
  let txt=when(i+1)+' · '+c.t+' '+(B?'A ':'')+c.fmt(SA[i]);if(B&&i>=forkT-1){const SB=series(c,B.M);if(i<SB.length)txt+='  B '+c.fmt(SB[i]);}const pf=(A.M.pmarks||[]).filter(m=>m.t===i+1);if(pf.length)txt+='  ⚑ You changed: '+pf.map(m=>m.txt).join('; ');tip.textContent=txt;
  const w=tip.offsetWidth;tip.style.left=Math.min(window.innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY-36)+'px';}
function drawCharts(){for(const ce of chartEls)drawChart(ce);}
// ---------- headline tiles: the state of the economy at a glance ----------
function kpiData(M){const H=M.hist,last=k=>H[k]&&H[k].length?H[k].at(-1):null,ago=(k,n)=>H[k]&&H[k].length>n?H[k].at(-1-n):null;
  const pl=PLACES[place]||{},sc=pl.realHH?pl.realHH/(M.nh0||M.nh):0,big=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e4?Math.round(n/1e3)+'k':Math.round(n).toLocaleString('en-US');
  const u=last('unemp'),u12=ago('unemp',12),inf=last('infl'),out=[];
  out.push({t:'Unemployment',v:u==null?'–':u.toFixed(1)+'%',d:u12==null?'':(u-u12>=0?'▲ ':'▼ ')+Math.abs(u-u12).toFixed(1)+' pts in a year',bad:u>8,s:H.unemp,good:-1});
  out.push({t:'Inflation',v:inf==null?'–':inf.toFixed(1)+'%',d:'Target 2%',bad:inf!=null&&(inf>5||inf<-1),s:H.infl,good:0,ref:2});
  if(M.zones){let r=0,r0=0,n=0,units=0,n0=0,ws=0,wv=0;for(const z of M.zones){const w=z.n0||1;r+=z.rentU*w;r0+=z.rent0*w;n+=w;units+=z.units||0;n0+=z.n0||0;if(z.ws0>=20){ws+=z.ws;wv+=z.wvac*z.ws;}}
    const rc=(r/r0-1)*100;out.push({t:'Typical rent',v:withScale(()=>fmt$(r/n)),d:(rc>=0?'▲ ':'▼ ')+Math.abs(rc).toFixed(0)+'% since the start',bad:rc>25,s:H.rent,good:-1});
    const hc=(M.hh.length/(M.nh0||M.nh)-1)*100;out.push({t:'Households',v:sc?big(M.hh.length*sc):M.hh.length.toLocaleString('en-US'),d:(Math.abs(hc)<0.05?'No change':(hc>0?'+':'')+hc.toFixed(1)+'%')+' since the start',s:H.pop,good:0});
    const b=M.builtAll||0;out.push({t:'New homes',v:sc?'≈'+big(b*sc):String(b),d:(M.zones.reduce((a,z)=>a+(z.pipe?z.pipe.length:0),0))+' buildings going up, '+M.zones.reduce((a,z)=>a+(z.permits?z.permits.length:0),0)+' waiting on permits'});
    if(M.nursesNeeded)out.push({t:'Nurse vacancy',v:Math.round((M.nurseGap||0)*100)+'%',d:'of hospital nursing posts unfilled',bad:(M.nurseGap||0)>0.12,s:H.ngap,good:-1});
    if(ws)out.push({t:'Empty offices',v:(wv/ws*100).toFixed(0)+'%',d:'of office and lab space',bad:wv/ws>0.3});}
  else{const g=H.gdp.length>12?(H.gdp.at(-1)/H.gdp.at(-13)-1)*100:null;out.push({t:'Output growth',v:g==null?'–':(g>=0?'+':'')+g.toFixed(1)+'%',d:'over the past year'});out.push({t:'Interest rate',v:(M.r*100).toFixed(2)+'%',d:A.P.auto?'Set by the central bank':'Set by you'});}
  return out;}
// a tiny line of the last two years under each headline number; the arrow is green when the change is good news, red when it isn't
function kpiSpark(k){const S=(k.s||[]).slice(-24);if(S.length<3)return'';let lo=Math.min(...S),hi=Math.max(...S);if(k.ref!==undefined){lo=Math.min(lo,k.ref);hi=Math.max(hi,k.ref);}if(hi-lo<1e-9){hi+=1;lo-=1;}
  const X=i=>(i/(S.length-1)*96+2).toFixed(1),Y=v=>(20-(v-lo)/(hi-lo)*16).toFixed(1),pts=S.map((v,i)=>X(i)+','+Y(v)).join(' ');
  const d=S.at(-1)-S[Math.max(0,S.length-13)],tone=k.good===0?(k.ref!==undefined?(Math.abs(S.at(-1)-k.ref)<Math.abs(S[Math.max(0,S.length-13)]-k.ref)?'g':'b'):'n'):Math.abs(d)<1e-9?'n':(d*k.good>0?'g':'b');
  return'<svg class="kspark k'+tone+'" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">'+(k.ref!==undefined?'<line x1="2" x2="98" y1="'+Y(k.ref)+'" y2="'+Y(k.ref)+'" class="kref"/>':'')+'<polygon class="kfill" points="2,22 '+pts+' 98,22"/><polyline points="'+pts+'"/><circle cx="'+X(S.length-1)+'" cy="'+Y(S.at(-1))+'" r="1.8"/></svg>';}
function kpiTone(k){const S=k.s||[];if(S.length<2||!k.good)return'';const d=S.at(-1)-S[Math.max(0,S.length-13)];return Math.abs(d)<1e-9?'':d*k.good>0?' kgood':' kbad';}
function renderKPI(){const el=$('kpis');if(!el)return;const d=kpiData(A.M);const html=d.map(k=>'<div class="kpi'+(k.bad?' bad':'')+kpiTone(k)+'"><div class="kt">'+esc(k.t)+'</div><div class="kv">'+esc(k.v)+'</div>'+kpiSpark(k)+'<div class="kd">'+esc(k.d)+'</div></div>').join('');if(el.innerHTML!==html)el.innerHTML=html;}
function renderValues(){renderKPI();for(const c of CH){const S=series(c,A.M);const box=$('ch-'+c.k);if(box)box.hidden=!S.length||(c.zones&&!A.M.zones);if(!S.length)continue;const v=S.at(-1);const el=$('v-'+c.k);
    if(B){const vb=series(c,B.M).at(-1);el.innerHTML='<small>A</small> '+esc(c.fmt(v))+' <small>B</small> <span class="b">'+esc(c.fmt(vb))+'</span>';el.classList.remove('bad');}
    else{el.textContent=c.fmt(v);el.classList.toggle('bad',!!(c.bad&&c.bad(v)));}
    $('s-'+c.k).textContent=c.sub(A.M);}
  $('clock').textContent='Year '+(Math.floor((A.M.t-1)/12)+1)+' · '+MON[(A.M.t-1)%12];}
// ---------- people ----------
const pct=(M,h)=>{const s=M.hh.map(x=>x.skill).sort((a,b)=>a-b);return Math.round(s.indexOf(h.skill)/s.length*100);};
function pickHH(kind){const M=A.M;let pool=M.hh;if(kind==='jobless')pool=M.hh.filter(h=>h.emp===null&&!h.ret);if(kind==='retired')pool=M.hh.filter(h=>h.ret&&!h.dis);if(kind==='newcomer')pool=M.hh.filter(h=>h.story.some(s=>/^Arrived|^Moved here/.test(s.txt)));if(kind==='owner')pool=M.hh.filter(h=>h.owner);if(!pool.length)pool=M.hh;followHH=pool[Math.floor(Math.random()*pool.length)];renderHH();}
function pickFirm(){const M=A.M;followFirm=M.firms[Math.floor(Math.random()*M.firms.length)];renderFirm();}
const withScale=fn=>{const prev=CUR;CUR=A.M;try{return fn();}finally{CUR=prev;}};
function renderHH(){const M=A.M;let h=followHH;if(!h||!M.hh.includes(h))h=followHH=M.hh[Math.floor(Math.random()*M.hh.length)];const f=h.firm;
  withScale(()=>{$('hh-card').innerHTML='<h2>Household '+(h.id+1)+(B?' <small style="font-family:var(--f-body);font-size:13px;color:var(--muted)">in A</small>':'')+'</h2><dl class="facts"><dt>Who</dt><dd>Head of household aged '+Math.floor(h.age||0)+(h.kids&&h.kids.length?', '+h.kids.length+' child'+(h.kids.length===1?'':'ren')+' at home':'')+(h.ret?(h.dis?', out of the workforce (disability or caregiving)':', retired'):'')+(M.zones&&h.zone>=0?', in '+esc(M.zones[h.zone].name):'')+'</dd><dt>Skill</dt><dd>'+pct(M,h)+'th percentile'+(h.owner?' · owns shares':'')+'</dd><dt>Work</dt><dd>'+(f?firmLabel(f)+' ('+SECTORS[f.sec||0].name.toLowerCase()+')'+(M.zones&&f.zone>=0?' in '+M.zones[f.zone].name:'')+', '+fmt$(h.wage)+'/mo'+(M.zones&&h.zone>=0?' · '+Math.round(commute(M,h))+' min '+(byTransit(M,h)?'by transit':h.car&&M.ttc&&f.zone!==h.zone?'by car':'commute'):''):(h.ret?'Retired, living on Social Security and savings':'Unemployed '+h.unemp+' month'+(h.unemp===1?'':'s')))+'</dd><dt>Savings</dt><dd>'+fmt$(Math.max(0,h.savings))+'</dd><dt>Takes home</dt><dd>'+fmt$(h.inc||0)+'/mo</dd></dl>'+
   '<ol class="timeline">'+(h.story.length?h.story.slice().reverse().map(s=>'<li><time>'+when(s.t)+'</time><span>'+esc(s.txt)+'</span></li>').join(''):'<li><time>'+when(M.t)+'</time><span>Nothing has changed for this household yet.</span></li>')+'</ol>'+
   '<div class="row"><button data-hh="any">Another household</button><button data-hh="jobless">Someone out of work</button><button data-hh="owner">A shareholder</button><button data-hh="retired">A retiree</button><button data-hh="newcomer">A newcomer</button></div>';});}
function renderFirm(){const M=A.M;let f=followFirm;if(!f||(!M.firms.includes(f)&&!(M.dead||[]).includes(f)))f=followFirm=M.firms[0];const alive=M.firms.includes(f);
  withScale(()=>{$('firm-card').innerHTML='<h2>'+firmLabel(f)+(alive?'':' <small style="font-family:var(--f-body);font-size:14px;color:var(--red)">bankrupt</small>')+'</h2><dl class="facts"><dt>Industry</dt><dd>'+esc(SECTORS[f.sec||0].name)+(A.M.zones&&f.zone>=0?' · '+esc(A.M.zones[f.zone].name):'')+'</dd><dt>Workers</dt><dd>'+f.workers.length+'</dd><dt>Price</dt><dd>'+(f.p/M.cpi*100).toFixed(0)+' (market = 100)</dd><dt>Sales</dt><dd>'+fmt$(f.rev||0)+'/mo</dd><dt>Cash · debt</dt><dd>'+fmt$(f.cash)+' · '+fmt$(f.debt)+'</dd></dl>'+
   '<ol class="timeline">'+(f.story.length?f.story.slice().reverse().map(s=>'<li><time>'+when(s.t)+'</time><span>'+esc(s.txt)+'</span></li>').join(''):'<li><time>'+when(M.t)+'</time><span>Business as usual.</span></li>')+'</ol>'+
   '<div class="row"><button data-firm="any">Another firm</button>'+(M.dead&&M.dead.length?'<button data-firm="dead">A firm that failed</button>':'')+'</div>';});}
function renderLog(){let ev=A.M.events.slice(0,40).map(e=>Object.assign({b:false},e));
  if(B)ev=ev.concat(B.M.events.filter(e=>e.t>=forkT).slice(0,25).map(e=>Object.assign({b:true},e))).sort((a,b)=>b.t-a.t||(a.b-b.b));
  $('log').innerHTML=ev.slice(0,50).map(e=>'<div><time>'+when(e.t)+'</time><span class="'+e.kind+'">'+(B?'<b>'+(e.b?'B':'A')+'</b> · ':'')+esc(e.txt)+'</span></div>').join('');}
function renderTable(){const det=$('table').closest('details');if(!det.open)return;const H=A.M.hist,rows=[];for(let t=12;t<=H.gdp.length;t+=12){const i=t-1;rows.push('<tr><td>Year '+(t/12)+'</td><td>'+(H.gdp[i]/(H.gdp[0]||1)*100).toFixed(0)+'</td><td>'+H.infl[i].toFixed(1)+'%</td><td>'+H.unemp[i].toFixed(1)+'%</td><td>'+H.rate[i].toFixed(2)+'%</td><td>'+H.gini[i].toFixed(2)+'</td><td>'+H.debt[i].toFixed(0)+'%</td></tr>');}
  $('table').innerHTML='<table><thead><tr><th>End of</th><th>Output</th><th>Inflation</th><th>Unemployment</th><th>Rate</th><th>Gini</th><th>Debt</th></tr></thead><tbody>'+(rows.join('')||'<tr><td colspan="7">The first full year is still under way.</td></tr>')+'</tbody></table>';}
function renderPlace(){const pl=PLACES[place],M=A.M;let h='<h2>'+esc(pl.name)+'</h2>';
  const popLine=M.nh0&&M.t>0?'<p class="note"><b style="color:var(--ink)">People now:</b> '+M.hh.length.toLocaleString('en-US')+' households ('+(M.hh.length>=M.nh0?'+':'−')+Math.abs((M.hh.length/M.nh0-1)*100).toFixed(1)+'% since the start), '+Math.round(M.hh.filter(h=>h.ret).length/M.hh.length*100)+'% retired, '+(M.arrivals||0).toLocaleString('en-US')+' newcomers so far. '+(M.zones?'New buildings: '+M.zones.reduce((a,z)=>a+(z.blds||[]).length,0)+' finished, '+M.zones.reduce((a,z)=>a+(z.pipe||[]).length,0)+' under construction.':'')+'</p>':'';
  if(pl.zones==='ma'){const nE=MA_ZONES.filter(z=>z.src==='est').length;h+=popLine+(window.__liveHTML?window.__liveHTML():'');
    h+='<p class="note">Every city and town in Massachusetts, from Provincetown to Pittsfield. The 6,000 households are spread in proportion to real households, so Boston gets about 630, Springfield about 135, and the smallest hill towns none or one. Firms sit where each industry’s real jobs are, and the state’s hospitals and colleges are named. Inside the MBTA’s area, every subway, commuter rail, bus and ferry route comes from its schedule; elsewhere, regional buses (the state’s 15 regional transit authorities) and rides connect neighboring towns, and most people drive. Nobody takes a job much more than 80 minutes away. Proposition 2½, town budgets and schools work as in Greater Boston; the MBTA Communities law applies only to the 177 towns it covers.</p>'+
      '<p class="note"><b style="color:var(--ink)">Data:</b> boundaries from MassGIS; population, renter share, rent burden and home values from the Census ACS and the state, via <a href="https://github.com/reframe-biker/mahousing" target="_blank" rel="noopener">mahousing</a>; jobs by town and industry from 2017 state ES-202 counts via <a href="https://github.com/MAPC/datacommon" target="_blank" rel="noopener">MAPC DataCommon</a>. Median incomes are 2023 ACS figures for '+(MA_ZONES.length-nE)+' towns; for the other '+nE+' they are estimated from home values and renter shares (off by about 7% for a typical town when tested on towns with published figures; lowered for the Cape, the islands and college towns, where second homes and students skew the fit). Regional bus routes are not modeled one by one. Starting rents and car ownership are estimates.</p>';}
  else if(pl.zones==='gb'){const nE=GB_ZONES.filter(z=>z.src==='est').length;h+=popLine;
    h+='<p class="note"><button data-history="1">Check the model against 2019–2024</button></p>'+(window.__liveHTML?window.__liveHTML():'');
    h+='<p class="note">Boston plus the 177 cities and towns covered by the MBTA Communities law, from Rockport to Fall River and out to Fitchburg and Worcester. The 4,000 households are spread in proportion to real households, so Boston gets about 530 and a small town gets a handful. Firms belong to nine industries and sit where those industries’ real jobs are. Firms sit where the real jobs are. Most people have a car; people without one depend on the subway, commuter rail and buses. Nobody takes a job much more than 80 minutes away.</p>'+
      '<p class="note">Turn on <b style="color:var(--ink)">Build under the MBTA Communities law</b> in the panel, or use <b style="color:var(--ink)">Compare a policy</b>, to see what new multifamily homes near transit do to rents and moves. Small towns hold so few simulated households that their rates on the map are blended toward the regional average.</p>'+
      '<p class="note"><b style="color:var(--ink)">Data:</b> the list of MBTA Communities and town boundaries come from MassGIS via <a href="https://github.com/xixierin/mbta-typologies" target="_blank" rel="noopener">mbta-typologies</a>, and the rail lines from MassGIS. Population, renter share, rent burden, home values and zoning compliance come from the Census ACS 5-year estimates and the state, as compiled by <a href="https://github.com/reframe-biker/mahousing" target="_blank" rel="noopener">mahousing</a>. Median household incomes and household counts are 2023 ACS figures from <a href="https://en.wikipedia.org/wiki/List_of_Massachusetts_locations_by_per_capita_income" target="_blank" rel="noopener">this table</a>; for '+nE+' towns where the published row looked wrong, income is estimated from home values. Boston’s median income of about $95,000 is from the <a href="https://www.bostonglobe.com/2024/12/30/metro/massachusetts-median-household-income-data" target="_blank" rel="noopener">Boston Globe</a> (2019–2023 ACS). Jobs per town, by industry, are 2017 state ES-202 counts from <a href="https://github.com/MAPC/datacommon" target="_blank" rel="noopener">MAPC DataCommon</a>; maritime jobs are estimated from fishing, seafood processing and port-related transport in coastal towns. Starting rents and car ownership are estimates. Travel times are modeled, not timetabled. Community types follow the <a href="https://www.mass.gov/info-details/new-multi-family-zoning-requirement-for-mbta-communities" target="_blank" rel="noopener">state’s categories</a>.</p>';
    $('place-card').innerHTML=h;return;}
  if(pl.zones){h+=popLine+'<p class="note">Thirteen neighborhoods from Chelsea and East Boston through downtown to Mission Hill and Roxbury. Households start where real households live, with each neighborhood\u2019s real median income and share of renters. Renters pay their neighborhood\u2019s rent; when rent takes more than half their income for months, they move somewhere cheaper. About a quarter of renters, the lowest-paid, are in subsidized housing.</p>'+
    '<p class="note"><b style="color:var(--ink)">Data:</b> incomes, households and renter shares from the BPDA\u2019s <a href="https://www.bostonplans.org/getattachment/e8629081-b656-4c43-b38a-b0cb5e7e3b4b" target="_blank" rel="noopener">Boston in Context: Neighborhoods</a> (2017\u20132021 ACS) and <a href="https://census.gov/quickfacts/fact/table/chelseacitymassachusetts/PST045223" target="_blank" rel="noopener">Census QuickFacts for Chelsea</a> (2020\u20132024). Starting rents for Boston neighborhoods are one-bedroom asking rents from <a href="https://www.boston.com/renting/2020/01/23/median-rent-every-boston-neighborhood/" target="_blank" rel="noopener">Zumper via Boston.com</a> (winter 2020); Chelsea uses its census median rent. Where jobs are, and which industries they belong to, is an estimate, except for Chelsea’s industry mix (2017 state ES-202 data). Boundaries: City of Boston neighborhoods via Code for Germany\u2019s Click That \u2018Hood, and Chelsea\u2019s ZIP code 02150.</p>';
    h+='<p class="note"><button data-goto="gb">Zoom out to all 177 MBTA Communities</button></p>';h+=(window.__liveHTML?window.__liveHTML():'');$('place-card').innerHTML=h;return;}
  if(!pl.facts){h+='<p class="note">A textbook economy with a modest spread of skills. One unit of money is shown as $5,000. Pick the United States, Boston or Chelsea above to start from real census figures instead.</p>';}
  else{h+='<dl class="facts">'+pl.facts.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>';
    const takeHome=median(M.hh.map(h=>h.inc||0));
    if(place==='chelsea'||place==='boston')h+='<p class="note"><button data-goto="corridor">See Chelsea and Boston on the map</button> <button data-goto="gb">See all of Greater Boston</button></p>';
    h+='<p class="note"><b style="color:var(--ink)">In the simulation now:</b> median take-home pay '+withScale(()=>fmt$(takeHome))+' a month, unemployment '+M.hist.unemp.at(-1).toFixed(1)+'%.</p><p class="note">'+esc(pl.note)+'</p><p class="note">Sources: '+pl.src.map(([t,u])=>'<a href="'+u+'" target="_blank" rel="noopener">'+esc(t)+'</a>').join(' · ')+'</p>';}
  $('place-card').innerHTML=h;}
function renderAll(){if(typeof renderEcon==="function")renderEcon();renderChal();renderHall();renderGov();renderRep();applyMode();if(typeof renderRoleCharts==="function")renderRoleCharts();renderColleges();renderFam();if(typeof renderDuel==='function')renderDuel();renderInd();renderReportBar();renderValues();drawCharts();renderLog();renderHH();renderFirm();renderTable();renderPlace();$('mapcard').hidden=!A.M.zones;if(A.M.zones)syncMapPlace();$('transit-shocks').hidden=!A.M.zones;$('transit-policy').hidden=!A.M.zones;$('town-policy').hidden=!A.M.zones;$('p-dorms').hidden=!A.M.zones;$('p-housing').hidden=!A.M.zones;$('p-convert').hidden=!A.M.zones;$('p-override').hidden=!(A.M.net==='gb'||A.M.net==='ma');document.querySelectorAll('.gbonly').forEach(e=>e.hidden=!(A.M.net==='gb'||A.M.net==='ma'));if(!(A.M.net==='gb'||A.M.net==='ma')&&(MAPM.metric==='svc'||MAPM.metric==='school'))MAPM.metric='unemp';$('s-metric').value=MAPM.metric;renderTransitShocks();MAPM.viewKey=null;renderZoneCard();if(window.__onMapShown)window.__onMapShown();}
// ---------- controls ----------
const SL=[['incomeTax','%'],['corpTax','%'],['gov','%'],['benefit','%'],['ubi','%'],['minWage','%']];
function syncControls(){const br=cur(),P=br.P;for(const[k,u]of SL){$('c-'+k).value=P[k];$('o-'+k).textContent=P[k]+u;}
  $('c-rate').value=P.auto?br.M.r*100:P.rate;$('o-rate').textContent=(P.auto?(br.M.r*100).toFixed(2):(+P.rate).toFixed(2))+'%';$('c-rate').disabled=P.auto;
  $('cb-auto').setAttribute('aria-pressed',String(P.auto));$('cb-man').setAttribute('aria-pressed',String(!P.auto));
  $('cb-note').textContent=P.auto?'Automatic follows a Taylor rule: it raises rates when inflation runs above 2% and cuts them when unemployment rises.':'You hold the rate where you set it, whatever happens.';
  $('c-remote').checked=!!P.remote;document.querySelectorAll('[data-arr]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.arr===(P.arrivals===undefined?1:P.arrivals))));$('o-arrivals').textContent=['Few','Typical','Many'][P.arrivals===undefined?1:P.arrivals];
  $('c-freeFares').checked=!!P.freeFares;$('c-busLanes').checked=!!P.busLanes;$('c-mbta3a').checked=!!P.mbta3a;for(const k of ['training','override','seas','seawall','freecc','dorms','convert','rentcap','counsel','childcare','cordon','nursing','ratios','eitc','snap','vouchers'])$('c-'+k).checked=!!P[k];
  $('br-a').setAttribute('aria-pressed',String(editing==='A'));$('br-b').setAttribute('aria-pressed',String(editing==='B'));}
for(const[k,u]of SL)$('c-'+k).addEventListener('input',e=>{cur().P[k]=+e.target.value;$('o-'+k).textContent=cur().P[k]+u;updateCompareUI();});
document.querySelectorAll('[data-arr]').forEach(b=>b.onclick=()=>{cur().P.arrivals=+b.dataset.arr;syncControls();updateCompareUI();dirty=true;});
for(const k of ['freeFares','busLanes','mbta3a','training','override','seas','seawall','remote','freecc','dorms','convert','rentcap','counsel','childcare','cordon','nursing','ratios','eitc','snap','vouchers'])$('c-'+k).addEventListener('change',e=>{cur().P[k]=e.target.checked;updateCompareUI();dirty=true;});
$('c-rate').addEventListener('input',e=>{cur().P.rate=+e.target.value;$('o-rate').textContent=(+e.target.value).toFixed(2)+'%';updateCompareUI();});
$('cb-auto').onclick=()=>{cur().P.auto=true;syncControls();updateCompareUI();};
$('cb-man').onclick=()=>{const br=cur();br.P.auto=false;br.P.rate=Math.round(br.M.r*400)/4;syncControls();updateCompareUI();};
$('b-defaults').onclick=()=>{cur().P=Object.assign({},DEFAULTS);syncControls();updateCompareUI();};
$('br-a').onclick=()=>{editing='A';syncControls();};$('br-b').onclick=()=>{editing='B';syncControls();};
document.addEventListener('click',e=>{const b=e.target.closest('[data-shock]');if(!b)return;const kind=b.dataset.shock,label=(b.childNodes[0]&&b.childNodes[0].textContent||kind).trim();
  logShock(kind);if(!B)startShockShadow(kind,label);else shadowShock(kind);
  applyShock(A.M,kind);if(B)applyShock(B.M,kind);dirty=true;renderAll();renderReportBar();});
$('b-play').onclick=()=>{playing=!playing;$('b-play').textContent=playing?'Pause':'Play';if(typeof renderOfficeBar==='function')renderOfficeBar();};
$('b-step').onclick=()=>{advance();};
$('b-reset').onclick=()=>{say('Building a new economy for '+PLACES[place].name+'…');resetAsync(()=>{syncControls();say('A new economy for '+PLACES[place].name+'.');});};
$('s-place').onchange=e=>{place=e.target.value;say(place==='ma'?'Building all 351 cities and towns…':'Building '+PLACES[place].name+'…');
  resetAsync(()=>{syncControls();say('A new economy for '+PLACES[place].name+', starting from its census figures.');});};
document.addEventListener('click',e=>{const b=e.target.closest('[data-hh],[data-firm]');if(!b)return;if(b.dataset.hh)pickHH(b.dataset.hh);else if(b.dataset.firm==='dead'){followFirm=A.M.dead[Math.floor(Math.random()*A.M.dead.length)];renderFirm();}else pickFirm();});
$('table').closest('details').addEventListener('toggle',renderTable);
document.addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea'))return;if(e.key===' '){e.preventDefault();$('b-play').click();}});
// transit shock buttons depend on the network
const SEASHOCKS=[['flood','100-year coastal storm','Floods homes along the coast'],['storm','Nor’easter','Harbor and ferries shut'],['fish','Fishing collapse','Catch cut by two thirds'],['wind','Offshore wind port','New port and building work']];
const TSHOCKS={corridor:[['orange','Orange Line shutdown','Shuttle buses for 3 months, as in 2022'],['blue','Blue Line shutdown','Shuttle buses for 3 months'],['greene','Green Line E shutdown','Shuttle buses for 3 months'],['red','Red Line shutdown','Shuttle buses for 3 months'],['rail','Commuter rail strike','No trains for 2 months'],['buses','Bus cuts','Fewer MBTA buses for 3 months']],
  gb:[['red','Red Line shutdown','Shuttle buses for 3 months'],['orange','Orange Line shutdown','Shuttle buses for 3 months'],['blue','Blue Line shutdown','Shuttle buses for 3 months'],['greene','Green Line shutdown','Shuttle buses for 3 months'],['rail','Commuter rail strike','No trains for 2 months'],['buses','Bus cuts','Fewer MBTA buses for 3 months']]};
function renderTransitShocks(){const el=$('transit-shocks'),net=A.M.net||'corridor';if(el.dataset.net===net)return;el.dataset.net=net;
  el.innerHTML=(TSHOCKS[net]||(net==='ma'?TSHOCKS.gb:[])).concat(SEASHOCKS).map(([k,t,d])=>'<button data-shock="'+k+'">'+esc(t)+'<span>'+esc(d)+'</span></button>').join('');
  const towns=net==='gb'||net==='ma';$('p3a').hidden=!towns;$('lanes-label').textContent=towns?'Bus lanes on MBTA bus routes':'Bus lanes on Route 111 and SL3';$('cordon-label').textContent=towns?'Congestion charge for driving into Boston':'Congestion charge downtown';$('cordon-note').textContent=towns?'Drivers pay $12 each weekday to drive into Boston from another town. Fewer drive, traffic eases, and the money goes to the state.':'Drivers pay $12 each weekday to drive into downtown, the North End, the West End, Beacon Hill and Back Bay. Fewer drive, traffic eases, and the money goes to the state.';$('lanes-note').textContent=towns?'MBTA buses and the Silver Line run 30% faster.':'Buses between Chelsea, East Boston and downtown run 30% faster.';}
// while a big economy builds, a card says what's happening (the bar's animation runs even while the page is busy)
function showBuild(t){let el=document.getElementById('build-note');if(!el){el=document.createElement('div');el.id='build-note';el.className='build-note';el.setAttribute('role','status');el.innerHTML='<div><b></b><span>This takes a few seconds; the page will wait.</span><i><i></i></i></div>';document.body.appendChild(el);}el.querySelector('b').textContent=t.replace(/: this takes a few seconds…$/,'…');el.querySelector('span').textContent=/351/.test(t)?'Placing households in every town, then hiring workers, setting rents and running the buses. The page will wait.':'Placing households, hiring workers and setting rents. The page will wait.';el.classList.remove('det');const bi=el.querySelector('i>i');if(bi)bi.style.width='';el.hidden=false;}
// a real progress bar once the work is split into months (resetAsync)
function buildProgress(f,txt){const el=document.getElementById('build-note');if(!el||el.hidden)return;const bar=el.querySelector('i>i');if(bar){el.classList.add('det');bar.style.width=Math.round(f*100)+'%';}const sp=el.querySelector('span');if(sp&&txt)sp.textContent=txt;}
function hideBuild(){const el=document.getElementById('build-note');if(el)el.hidden=true;}
let sayT=null;function say(t){if(/^Building/.test(t))showBuild(t);$('scen-msg').textContent=t;clearTimeout(sayT);sayT=setTimeout(()=>{if($('scen-msg').textContent===t)$('scen-msg').textContent='';},6000);}
// ---------- compare ----------
const POL_BOOL=[['eitc','a bigger state earned income credit'],['snap','SNAP outreach'],['vouchers','more rental vouchers'],['freeFares','fare-free transit'],['busLanes','bus lanes'],['mbta3a','MBTA Communities building'],['training','job training'],['override','Proposition 2½ overrides'],['seas','rising seas'],['seawall','a seawall'],['remote','remote and hybrid work'],['freecc','free community college'],['dorms','more dorms'],['convert','office-to-home conversions'],['rentcap','a rent cap'],['counsel','eviction protections'],['childcare','affordable childcare'],['cordon','a congestion charge'],['nursing','more nurses trained'],['ratios','safe-staffing ratios']];
const LABEL={incomeTax:'income tax',corpTax:'corporate tax',gov:'government spending',benefit:'unemployment benefit',ubi:'basic income',minWage:'minimum wage'};
function policyDiff(){if(!B)return[];const out=[];for(const k in LABEL)if(A.P[k]!==B.P[k])out.push(LABEL[k]+' '+B.P[k]+'% (A: '+A.P[k]+'%)');
  for(const[k,n]of POL_BOOL)if(!!A.P[k]!==!!B.P[k])out.push(n+' '+(B.P[k]?'on':'off')+' (A: '+(A.P[k]?'on':'off')+')');
  if((A.P.arrivals??1)!==(B.P.arrivals??1))out.push('newcomers from abroad '+['few','typical','many'][B.P.arrivals??1]+' (A: '+['few','typical','many'][A.P.arrivals??1]+')');
  if(A.P.auto!==B.P.auto||(!A.P.auto&&A.P.rate!==B.P.rate))out.push('interest rate '+(B.P.auto?'automatic':B.P.rate+'%')+' (A: '+(A.P.auto?'automatic':A.P.rate+'%')+')');return out;}
function updateCompareUI(){const on=!!B;renderReportBar();$('compare').hidden=!on;$('branch').hidden=!on;$('b-compare').disabled=on;$('s-rewind').disabled=on;
  $('b-save').textContent=on?'Save '+editing:'Save this economy';
  if(on){const d=policyDiff();$('cmp-text').innerHTML='<span class="chip a"><i></i>A</span> and <span class="chip b"><i></i>B</span> split at '+whenLong(forkT)+' with the same people and the same luck. '+(d.length?'In B: '+esc(d.join('; '))+'.':'Change B’s policy in the panel to see where the two futures part ways.')+' Shocks hit both.';}}
$('b-compare').onclick=()=>{startPolicyShadow();B={M:cloneModel(A.M),P:Object.assign({},A.P),seed0:A.seed0,log:A.log?A.log.slice():null,lastP:A.lastP};forkT=A.M.t;editing='B';updateCompareUI();syncControls();dirty=true;renderAll();say('Now editing B. Change a policy and watch the lines split.');};
function keep(which){if(!B)return;ghost=null;report=null;$('report').hidden=true;if(which==='B'){A=B;checkpoints=checkpoints.filter(c=>c.t<=forkT);}B=null;editing='A';followHH=null;followFirm=null;updateCompareUI();syncControls();renderRewind();dirty=true;renderAll();say('Kept '+which+'. The other future is gone.');}
$('b-keepA').onclick=()=>keep('A');$('b-keepB').onclick=()=>keep('B');
// ---------- rewind ----------
function renderRewind(){const s=$('s-rewind');s.innerHTML='<option value="">Go back to…</option>'+checkpoints.slice(0,-0||undefined).filter(c=>c.t<A.M.t).map(c=>'<option value="'+c.t+'">'+whenLong(c.t)+'</option>').join('');}
$('s-rewind').onchange=e=>{const t=+e.target.value;if(!e.target.value)return;const cp=checkpoints.find(c=>c.t===t);if(!cp)return;
  ghost=null;report=null;$('report').hidden=true;
  const M=deserialize(cp.data);M.dead=[];const old=A;A={M,P:Object.assign({},cp.P),seed0:old.seed0,log:old.log?old.log.filter(e=>e[0]<t).concat([[t,'P',pDiff(cp.P)]]):null,lastP:JSON.stringify(cp.P)};fam=null;checkpoints=checkpoints.filter(c=>c.t<=t);followHH=null;followFirm=null;syncControls();renderRewind();dirty=true;renderAll();say('Back to '+whenLong(t)+'. Policy restored to what it was then. Personal stories start fresh from here.');};
// ---------- saved economies ----------
// big economies are compressed and split across several documents (each document holds at most 256 KB)
const PART=180000;
async function packBody(body){try{if(typeof CompressionStream==='undefined')return body;const cs=new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'));const buf=new Uint8Array(await new Response(cs).arrayBuffer());
  let bin='';for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));return'gz:'+btoa(bin);}catch(e){return body;}}
async function unpackBody(s){if(!s||s.slice(0,3)!=='gz:')return s;const bin=atob(s.slice(3)),buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
  const ds=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));return await new Response(ds).text();}
const Store={mode:'pending',db:null,uid:null,
  async init(){try{if(window.claude&&typeof window.claude.use==='function'){const[db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);if(db&&user){const id=await user.id();if(id){this.db=db;this.uid=id;this.mode='db';return;}}}}catch(e){}
    try{localStorage.setItem('ath-test','1');localStorage.removeItem('ath-test');this.mode='local';}catch(e){this.mode='none';}},
  idx(){return this.db.doc('data/users/'+this.uid+'/scenarios');},
  item(id){return this.db.doc('data/users/'+this.uid+'/scenarios/items/'+id);},
  part(id,k){return this.db.doc('data/users/'+this.uid+'/scenarios/items/'+id+'/parts/'+k);},
  async list(){if(this.mode==='db'){const s=await this.idx().get();return s.exists?((s.data()||{}).list||[]):[];}
    if(this.mode==='local'){try{return JSON.parse(localStorage.getItem('ath-index')||'[]');}catch(e){return[];}}return[];},
  async save(meta,body){const packed=body.length>PART?await packBody(body):body;
    if(this.mode==='db'){if(packed.length<=PART)await this.item(meta.id).set({body:packed});
      else{const n=Math.ceil(packed.length/PART);for(let k=0;k<n;k++)await this.part(meta.id,k).set({d:packed.slice(k*PART,(k+1)*PART)});await this.item(meta.id).set({parts:n});}
      const l=await this.list();l.unshift(meta);await this.idx().set({list:l.slice(0,40)});return;}
    if(this.mode==='local'){localStorage.setItem('ath-sc-'+meta.id,packed);const l=await this.list();l.unshift(meta);localStorage.setItem('ath-index',JSON.stringify(l.slice(0,40)));return;}throw{code:'none'};},
  async load(id){if(this.mode==='db'){const s=await this.item(id).get();if(!s.exists)return null;const d=s.data();if(d.body)return unpackBody(d.body);
      let out='';for(let k=0;k<(d.parts||0);k++){const p=await this.part(id,k).get();out+=p.exists?p.data().d:'';}return unpackBody(out);}
    return unpackBody(localStorage.getItem('ath-sc-'+id));},
  async remove(id){if(this.mode==='db'){const s=await this.item(id).get();const n=s.exists?(s.data().parts||0):0;for(let k=0;k<n;k++)await this.part(id,k).delete();await this.item(id).delete();const l=(await this.list()).filter(m=>m.id!==id);await this.idx().set({list:l});return;}
    localStorage.removeItem('ath-sc-'+id);const l=(await this.list()).filter(m=>m.id!==id);localStorage.setItem('ath-index',JSON.stringify(l));}};
// ---------- the running term: saved automatically, so a closed tab doesn't end it ----------
// one autosave slot per viewer: in their claude.ai storage when available, otherwise this browser
const AUTO_ID='auto-term';
Object.assign(Store,{
  async saveAuto(meta,body){const packed=await packBody(body);
    if(this.mode==='db'){const n=Math.ceil(packed.length/PART);for(let k=0;k<n;k++)await this.part(AUTO_ID,k).set({d:packed.slice(k*PART,(k+1)*PART)});await this.item(AUTO_ID).set({parts:n,meta});return true;}
    if(this.mode==='local'){try{localStorage.setItem('ath-auto',packed);localStorage.setItem('ath-auto-meta',JSON.stringify(meta));return true;}catch(e){return false;}}return false;},
  async autoMeta(){try{if(this.mode==='db'){const s=await this.item(AUTO_ID).get();return s.exists?(s.data()||{}).meta||null:null;}if(this.mode==='local')return JSON.parse(localStorage.getItem('ath-auto-meta')||'null');}catch(e){}return null;},
  async loadAuto(){if(this.mode==='db')return this.load(AUTO_ID);try{return unpackBody(localStorage.getItem('ath-auto'));}catch(e){return null;}},
  async clearAuto(){try{if(this.mode==='db'){const s=await this.item(AUTO_ID).get();if(s.exists)await this.item(AUTO_ID).set({parts:0,meta:null});return;}if(this.mode==='local'){localStorage.removeItem('ath-auto');localStorage.removeItem('ath-auto-meta');}}catch(e){}}});
var AUTO={meta:null,last:0,busy:false,t:-1};
function officeRole(M){return M.hall?'city':M.gov2&&!M.gov2.ai?'gov':M.rep?'rep':null;}
async function autoSave(force){const M=A&&A.M;if(!M||AUTO.busy||Store.mode==='none'||Store.mode==='pending'||B)return;const role=officeRole(M);if(!role)return;
  const now=Date.now();if(!force&&(now-AUTO.last<60000||M.t===AUTO.t))return;AUTO.busy=true;AUTO.last=now;AUTO.t=M.t;
  const s=typeof officeState==='function'?officeState():null;
  const meta={role,label:s?s.role:role,date:s?s.date:whenLong(M.t),place,t:M.t,at:now};
  try{const body=JSON.stringify({place,P:A.P,data:serialize(M,true)});if(await Store.saveAuto(meta,body))AUTO.meta=meta;}catch(e){}AUTO.busy=false;}
async function autoClear(){AUTO.meta=null;AUTO.t=-1;await Store.clearAuto();if(typeof renderLobby==='function')renderLobby();}
async function autoResume(){say('Opening your saved term…');try{const body=await Store.loadAuto();if(!body){say('That saved term couldn’t be found.');await autoClear();return;}
    const o=JSON.parse(body);place=o.place in PLACES?o.place:'simple';$('s-place').value=place;ghost=null;report=null;$('report').hidden=true;const M=deserialize(o.data);M.dead=[];
    A={M,P:Object.assign({},DEFAULTS,o.P),seed0:null,log:null,lastP:JSON.stringify(Object.assign({},DEFAULTS,o.P))};B=null;fam=null;editing='A';checkpoints=[];checkpoint();followHH=null;followFirm=null;
    MODE=officeRole(M)||'explore';LOBBY=false;if(playing)$('b-play').click();
    updateCompareUI();syncControls();renderRewind();dirty=true;renderAll();say('Welcome back. Your term picks up where you left it; press Play when you’re ready.');}
  catch(err){say('Couldn’t open the saved term just now.');}}
// save at every decision, every minute or so while playing, and when the page is hidden
setInterval(()=>{if(A&&officeRole(A.M))autoSave(false);},20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')autoSave(true);});
let savedList=[],confirmDel=null,busySave=false;
async function refreshSaved(){try{savedList=await Store.list();}catch(e){savedList=[];}renderSaved();}
function renderSaved(){const b=$('saved-body');if(Store.mode==='pending'){b.innerHTML='<p class="note">Loading…</p>';return;}
  if(Store.mode==='none'){b.innerHTML='<p class="note">Saving isn’t available in this browser. Private browsing, or a setting that blocks site storage, can stop it.</p>';return;}
  const where=Store.mode==='db'?'They are private to you and follow you to any device where you’re signed in to claude.ai.':'They are kept in this browser only.';
  b.innerHTML=(savedList.length?'<ul class="saved">'+savedList.map(m=>'<li><div><b>'+esc(m.name)+'</b><small>'+esc(PLACES[m.place]?PLACES[m.place].name:'')+' · '+esc(whenLong(m.t))+' · saved '+new Date(m.at).toLocaleDateString()+'</small></div><div class="acts">'+
      (confirmDel===m.id?'<button data-del-yes="'+m.id+'">Delete</button><button data-del-no="1">Keep</button>':'<button data-load="'+m.id+'">Load</button><button data-del="'+m.id+'" aria-label="Delete '+esc(m.name)+'">✕</button>')+'</div></li>').join('')+'</ul>':'<p class="note">Nothing saved yet. Save an economy to come back to it later, or to try a different policy from the same moment.</p>')+
    '<p class="note">'+where+'</p>';}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-load],[data-del],[data-del-yes],[data-del-no],#b-save,#nb-save,#nb-cancel');if(!t)return;
  if(t.id==='b-save'){if(Store.mode==='none'||Store.mode==='pending'){say('Saving isn’t ready in this view yet.');return;}const br=cur();const d=policyDiff();
    const def=PLACES[place].name+', '+whenLong(br.M.t)+(B?' ('+editing+(editing==='B'&&d.length?': '+d[0]:'')+')':'');
    $('scen-msg').innerHTML='<span class="namebox"><input id="nb-name" aria-label="Name for this economy" maxlength="80" value="'+esc(def)+'"><button id="nb-save" class="primary">Save</button><button id="nb-cancel">Cancel</button></span>';clearTimeout(sayT);const inp=$('nb-name');inp.focus();inp.select();
    inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')$('nb-save').click();if(ev.key==='Escape')$('nb-cancel').click();});return;}
  if(t.id==='nb-cancel'){$('scen-msg').textContent='';return;}
  if(t.id==='nb-save'){if(busySave)return;busySave=true;const br=cur();const name=($('nb-name').value||'Untitled economy').trim().slice(0,80);
    logBranch(br);const body=JSON.stringify({place,P:br.P,data:serialize(br.M,true),rec:br.log?{s:br.seed0,e:br.log}:null});
    const meta={id:'s'+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36),name,place,t:br.M.t,at:Date.now()};
    $('scen-msg').textContent='Saving…';
    try{await Store.save(meta,body);say('Saved “'+name+'”.');await refreshSaved();}
    catch(err){say(err&&err.code==='quota_exceeded'?'Your saved space is full. Delete an old economy and try again.':'Couldn’t save just now. Check your connection and try again.');}
    busySave=false;return;}
  if(t.dataset.load){const id=t.dataset.load;say('Loading…');try{const body=await Store.load(id);if(!body){say('That economy couldn’t be found.');return;}
      const o=JSON.parse(body);place=o.place in PLACES?o.place:'simple';$('s-place').value=place;ghost=null;report=null;$('report').hidden=true;const M=deserialize(o.data);M.dead=[];A={M,P:Object.assign({},DEFAULTS,o.P),seed0:o.rec?o.rec.s:null,log:o.rec?o.rec.e.slice():null,lastP:JSON.stringify(Object.assign({},DEFAULTS,o.P))};B=null;fam=null;editing='A';checkpoints=[];checkpoint();followHH=null;followFirm=null;
      updateCompareUI();syncControls();renderRewind();dirty=true;renderAll();const m=savedList.find(x=>x.id===id);say('Loaded “'+(m?m.name:'economy')+'”. Personal stories start fresh from here.');}
    catch(err){say('Couldn’t load that economy just now.');}return;}
  if(t.dataset.del){confirmDel=t.dataset.del;renderSaved();return;}
  if(t.dataset.delNo){confirmDel=null;renderSaved();return;}
  if(t.dataset.delYes){const id=t.dataset.delYes;confirmDel=null;try{await Store.remove(id);say('Deleted.');}catch(err){say('Couldn’t delete that just now.');}await refreshSaved();}});
// ---------- loop ----------
// policy flags on the charts: when a lever moves, the month gets a flag saying what changed
function polFlag(br){if(!br)return;const key=JSON.stringify(br.P);if(br.pkLast!==undefined&&key!==br.pkLast){const was=JSON.parse(br.pkLast),P=br.P,ch=[];
    for(const k in LABEL)if(P[k]!==was[k])ch.push(LABEL[k]+' '+was[k]+'% → '+P[k]+'%');for(const[k,n]of POL_BOOL)if(!!P[k]!==!!was[k])ch.push(n+(P[k]?' on':' off'));
    if((P.arrivals??1)!==(was.arrivals??1))ch.push('newcomers '+['few','typical','many'][P.arrivals??1]);if(P.auto!==was.auto||(!P.auto&&P.rate!==was.rate))ch.push('interest rate '+(P.auto?'automatic':P.rate+'%'));
    if(ch.length)(br.M.pmarks=br.M.pmarks||[]).push({t:br.M.t+1,txt:ch.join('; ')});}br.pkLast=key;}
// ---- cards in a hidden tab or a folded section skip the slow refresh; they catch up the moment they show
var UI_STALE;function uiStale(){return UI_STALE||(UI_STALE=new Set());}// var + lazy: renderEcon can run before this line does
function uiOff(id){const el=$(id);return!!(el&&el.closest&&el.closest('.etab-off,.folded'));}
var UI_CARDS=[['ind','ind-card',()=>renderInd()],['col','col-card',()=>renderColleges()],['hh','hh-card',()=>renderHH()],['firm','firm-card',()=>renderFirm()],['place','place-card',()=>renderPlace()],['zone','zone-card',()=>renderZoneCard()],['hall','hall-card',()=>renderHall()],['gov','gov-card',()=>renderGov()],['rep','rep-card',()=>renderRep()],['rc','role-charts',()=>{if(typeof renderRoleCharts==='function')renderRoleCharts();}]];
function uiCards(){const S=uiStale();for(const[k,id,fn]of UI_CARDS){if(uiOff(id))S.add(k);else{S.delete(k);fn();}}}
function uiCatchUp(){const S=uiStale();if(!S.size||!UI_CARDS||!A||!A.M)return;for(const[k,id,fn]of UI_CARDS)if(S.has(k)&&!uiOff(id)){S.delete(k);try{fn();}catch(e){console.error(e);}}
  if(S.has('econ')&&!(uiOff('real-card')&&uiOff('win-card')&&uiOff('flow-card'))){S.delete('econ');try{renderEcon();}catch(e){console.error(e);}}}
// ---- the map redraws only when something changed, or while something on it is moving
var mapDirty=true,mapHot=0,mapSigLast='',mapSigM=null;// var: advance() may run before this line
function mapPoke(){mapDirty=true;mapHot=performance.now()+600;}
['pointerdown','pointermove','pointerup','wheel','touchmove','keydown','click','input','change'].forEach(t=>document.addEventListener(t,mapPoke,{capture:true,passive:true}));
window.addEventListener('resize',mapPoke);
function mapSig(){const M=A.M,c=$('mapcard');let k=(c&&c.hidden?'h':'v')+M.t+'|'+M.moves.length+'|'+MAPM.metric+'|'+MAPM.sel+'|'+MAPM.hover+'|'+VIEW.k+','+VIEW.x+','+VIEW.y+'|'+MS.feel+MS.focus+'|'+(MS.ba?MS.ba.x+MS.ba.metric:'')+'|'+(MS.replay?MS.replay.i+MS.replay.metric:'')+'|'+ECON.diff+ECON.dm+'|'+(B?B.M.t:'')+'|'+MAPM.baseKey;
  if(MAPM.leaf){try{const z=MAPM.leaf.getCenter();k+='|'+MAPM.leaf.getZoom()+','+z.lat+','+z.lng;}catch(e){}}return k;}
function mapAnimating(now){return(CITY.on)||MAPM.trails.length>0||!!(MS.replay&&MS.replay.playing)||(MS.flash>=0&&now-MS.flashT0<2400)||(MS.ev&&MS.ev.length>0&&now-MS.evT0<6000)||now<mapHot;}
function advance(){mapDirty=true;if(replaying)return;polFlag(A);polFlag(B);logBranch(A);logBranch(B);step(A.M,A.P);if(B)step(B.M,B.P);famRecord();stepShadow();chalTick();hallTick();govTick();repTick();if(typeof msRecord==='function')msRecord(A.M);{const M=A.M,pd=(M.school&&M.school.pending)||(M.hall&&!M.school&&M.hall.pending)||(M.gov2&&!M.gov2.ai&&M.gov2.pending)||(M.rep&&M.rep.pending);if(pd)autoSave(true);}if(ghost||B)renderReportBar();if(A.M.t%12===0)checkpoint();dirty=true;}
let last=performance.now(),uiAcc=0,slow=0,restUntil=0;
let obKey='';let WARMING=false,COLD_BOOT=false;// true while resetAsync runs: the page waits instead of drawing an economy that is being replaced
function frame(now){if(WARMING){last=now;requestAnimationFrame(frame);return;}const dt=Math.min(0.25,(now-last)/1000);last=now;
  if(CITY.on&&A.M.zones)cityTick(dt,playing);
  else if(playing&&now>=restUntil){acc+=dt*(+$('s-speed').value);let n=0;const t0=performance.now();
    // big maps take longer per month: stop after ~40 ms and rest as long as the work took, so the page keeps drawing between months
    while(acc>=1&&n<10){advance();acc-=1;n++;if(performance.now()-t0>40){acc=Math.min(acc,1);restUntil=performance.now()+(performance.now()-t0);break;}}}
  uiAcc+=dt;if(dirty&&uiAcc>0.12){uiAcc=0;dirty=false;renderValues();drawCharts();renderLog();const br=cur();if(br.P.auto){$('o-rate').textContent=(br.M.r*100).toFixed(2)+'%';$('c-rate').value=br.M.r*100;}
    if(typeof polPanelRender==='function')polPanelRender();
    {const k=A.M.t+'|'+(A.M.hall?Math.round((A.M.hall.approval||0)*1000):'');if(k!==obKey){obKey=k;renderOfficeBar();}}// the sticky bar's date and approval change with the month, not every eighth refresh
    slow+=1;if(slow%8===0){if(typeof renderEcon==='function')renderEcon();renderReportBar();if(fam&&fam.events.length!==fam.shown){fam.shown=fam.events.length;renderFam(fam.expanded);}else{drawSpark();famMonth();}renderTable();if(typeof ldFinalize==='function')ldFinalize();uiCards();renderOfficeBar();if(!B)renderRewind();}}
  if(A.M.zones){if(mapSigM!==A.M){mapSigM=A.M;mapDirty=true;}const sg=mapSig();if(sg!==mapSigLast){mapSigLast=sg;mapDirty=true;}
    if(mapDirty||mapAnimating(now)){mapDirty=false;drawMap(now);}}
  requestAnimationFrame(frame);}
if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',readTok);
new MutationObserver(readTok).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
new MutationObserver(()=>mapPoke()).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>mapPoke());
// (switching views also sends a resize: a chart drawn while its card was hidden has no size, so the family's chart is drawn again right away
// instead of waiting for the slow redraw, which never comes while the economy is paused)
window.addEventListener('resize',()=>{dirty=true;requestAnimationFrame(()=>{try{drawSpark();}catch(e){}});});
// policy sections fold away; which ones are folded is remembered in this browser
(()=>{let shut={};try{shut=JSON.parse(localStorage.getItem('ath-folds')||'{}');}catch(e){}
  document.querySelectorAll('aside .ctl>.lbl:first-child').forEach(l=>{const c=l.parentElement,name=l.textContent.trim();if(c.children.length<2)return;
    const b=document.createElement('button');b.type='button';b.className='fold';b.textContent=name;b.dataset.fold=name;l.replaceWith(b);
    // a one-line preview of what's inside, shown while the section is folded
    {const names=[...c.querySelectorAll('label')].map(x=>x.textContent.replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim()).filter(x=>x&&x.length<60);if(names.length){const pv=document.createElement('small');pv.className='fold-pre';pv.textContent=names.slice(0,4).join(' · ')+(names.length>4?' · and '+(names.length-4)+' more':'');b.insertAdjacentElement('afterend',pv);}}
    const set=on=>{c.classList.toggle('folded',on);b.setAttribute('aria-expanded',String(!on));};set(shut[name]!==undefined?!!shut[name]:name!=='Central bank');
    b.onclick=()=>{const on=!c.classList.contains('folded');set(on);shut[name]=on;try{localStorage.setItem('ath-folds',JSON.stringify(shut));}catch(e){}uiCatchUp();};});})();
$('s-place').addEventListener('change',()=>{if(CHAL&&!CHAL.done){CHAL=null;renderChal();}});
$('s-size').addEventListener('change',e=>{sizeMult=+e.target.value;if(sizeMult>1)say('Building a larger economy: this takes a few seconds…');setTimeout(reset,40);});
$('s-start').addEventListener('change',e=>{startMode=e.target.value;reset();});
$('s-metric').addEventListener('change',e=>{MAPM.metric=e.target.value;MAPM.baseKey=null;});
document.querySelectorAll('[data-layer]').forEach(c=>{c.checked=LAYERS[c.dataset.layer]!==false;c.addEventListener('change',()=>{LAYERS[c.dataset.layer]=c.checked;saveLayers();});});
// layer presets: one click sets a sensible group of checkboxes
const LY_PRE={simple:['dots','labels','transit'],economy:['dots','firms','buildings','labels','colleges','hospitals'],travel:['dots','transit','owners','moves','labels'],all:Object.keys(LAYERS).filter(k=>k!=='d3')};
document.querySelectorAll('[data-ly-pre]').forEach(b=>b.addEventListener('click',()=>{const on=LY_PRE[b.dataset.lyPre]||[];Object.keys(LAYERS).forEach(k=>{if(k==='d3')return;LAYERS[k]=on.includes(k);});document.querySelectorAll('[data-layer]').forEach(c=>{c.checked=LAYERS[c.dataset.layer]!==false;});saveLayers();}));
document.addEventListener('click',e=>{document.querySelectorAll('details.layers[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('details.layers[open]').forEach(d=>{d.open=false;const s=d.querySelector('summary');if(s)s.focus();});});
document.addEventListener('click',e=>{const z=e.target.closest&&e.target.closest('[data-zone]');if(z){MAPM.sel=+z.dataset.zone;renderZoneCard();$('zone-card').scrollIntoView({behavior:'smooth',block:'nearest'});}});
$('b-city').onclick=()=>setCity(!CITY.on);
$('b-full').onclick=()=>{const c=$('mapcard');const on=!c.classList.contains('full');c.classList.toggle('full',on);$('b-full').textContent=on?'✕':'⤢';$('b-full').setAttribute('aria-label',on?'Close full-screen map':'Full-screen map');MAPM.viewKey=null;MAPM.baseKey=null;if(window.__onMapShown)window.__onMapShown();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('mapcard').classList.contains('full'))$('b-full').click();});
$('map').addEventListener('pointermove',e=>{const zi=zoneAt(e);MAPM.hover=zi;mapTip(e,zi);});
$('map').addEventListener('pointerleave',()=>{MAPM.hover=-1;$('tip').hidden=true;});
$('map').addEventListener('click',e=>{if(MAPM.dragged)return;const r=$('map').getBoundingClientRect();mapClickAt(e.clientX-r.left,e.clientY-r.top,zoneAt(e));});
// a tap on the map, at (x,y) in map pixels: a followed resident's pin, then a city building, then a road's owner, then the place under it. The street map (site.js) sends its taps here too
function mapClickAt(x,y,zi){{if(typeof msPick==='function'&&msPick(x,y))return;if(cityPick(x,y))return;const ow=ownerAt(x,y);if(ow){say((ow.o==='city'?'':ow.o==='DCR'?'DCR, the state parks department, owns ':'MassDOT, the state highway department, owns ')+ow.what+(ow.o==='city'?': the city maintains these.':'. The city can’t repave or repaint them; it can only ask.'));return;}}MAPM.sel=zi===MAPM.sel?-1:zi;renderZoneCard();}
document.addEventListener('click',e=>{if(e.target.closest('[data-zone-close]')){MAPM.sel=-1;renderZoneCard();}});
document.addEventListener('click',e=>{const g=e.target.closest('[data-goto]');if(!g)return;place=g.dataset.goto;$('s-place').value=place;say('Building '+PLACES[place].name+'…');resetAsync(()=>{syncControls();say('A new economy for '+PLACES[place].name+', with the map.');$('mapcard').scrollIntoView({behavior:'smooth',block:'start'});});});
window.addEventListener('resize',()=>{MAPM.viewKey=null;});
setupZoom();readTok();buildCharts();COLD_BOOT=!/^#s=/.test(location.hash||'');try{reset();}finally{COLD_BOOT=false;}syncControls();renderSaved();requestAnimationFrame(frame);
if(/^#s=/.test(location.hash||''))openCode(location.hash);
Store.init().then(async()=>{refreshSaved();AUTO.meta=await Store.autoMeta();if(typeof renderLobby==='function')renderLobby();});
window.__eco={get A(){return A;},sel:id=>{MAPM.sel=A.M.zones.findIndex(z=>z.id===id);renderZoneCard();renderHall();},get B(){return B;},step:()=>advance(),Store,get checkpoints(){return checkpoints;},get MAPM(){return MAPM;},get MS(){return typeof MS!=='undefined'?MS:null;},distLabels:()=>typeof msDistLabelsOn==='function'?msDistLabelsOn():-1};// MAPM, MS and distLabels: read-only hooks for the screen tests

// ---- why did it move: the economist's charts explain themselves from the last twelve months ----
function econWhy(k){const M=A.M,H=M.hist,P=A.P,n=H.gdp.length;if(n<13)return['Give it a year: there isn’t enough history yet to explain a change.'];
  const ago=(a,m)=>a[Math.max(0,a.length-1-m)],d12=a=>a.at(-1)-ago(a,12),pts=v=>(v>=0?'up ':'down ')+Math.abs(v).toFixed(1)+' points';
  const L=[],why=[];const du=d12(H.unemp),di=d12(H.infl),dr=d12(H.rate),g=(H.gdp.at(-1)/ago(H.gdp,12)-1)*100;
  const bk=H.bankr.slice(-12).reduce((a,b)=>a+b,0),wg=(H.wage.at(-1)/ago(H.wage,12)-1)*100;
  const shocks=[];if(M.shock){if(M.shock.energy>0)shocks.push('an energy price shock');if(M.shock.pandemic>0)shocks.push('the pandemic');if(M.shock.boom>0)shocks.push('a technology boom');}
  for(const x of (M.sshock||[]))if(x.what)shocks.push(x.what.replace(/^./,c=>c.toLowerCase()));
  const sec=SECTORS.map((s,i)=>{const h=H['s_'+s.id]||[];const now=h.at(-1)||0,then=ago(h,12)||0;return{n:s.name,d:now-then,p:then?(now/then-1)*100:0};}).filter(x=>Math.abs(x.p)>=5).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,2);
  const pol=[];for(const[key,lab,u]of [['incomeTax','income tax','%'],['gov','government spending','% of output'],['benefit','the unemployment benefit','% of wages'],['minWage','the minimum wage','% of the average wage'],['ubi','a basic income','% of the average wage']])if((P[key]||0)!==(DEFAULTS[key]||0))pol.push(lab+' at '+P[key]+u+' (default '+DEFAULTS[key]+')');
  const rateTxt=P.auto?'The central bank '+(dr>0.25?'raised rates '+dr.toFixed(2)+' points':dr<-0.25?'cut rates '+(-dr).toFixed(2)+' points':'held rates about steady')+' this year':'You held the rate at '+(+P.rate).toFixed(2)+'%';
  if(k==='unemp'){L.push('Unemployment is '+pts(du)+' over the past year, at '+H.unemp.at(-1).toFixed(1)+'%.');
    if(sec.length)why.push('Jobs moved most in '+sec.map(x=>x.n.toLowerCase()+' ('+(x.p>0?'+':'')+x.p.toFixed(0)+'%)').join(' and ')+'.');
    if(bk)why.push(bk+' firm'+(bk>1?'s':'')+' went bankrupt this year, and their workers had to look elsewhere.');
    why.push(rateTxt+(dr>0.25?'; dearer credit slows hiring.':dr<-0.25?'; cheaper credit helps firms hire.':'.'));}
  else if(k==='infl'){L.push('Inflation is '+H.infl.at(-1).toFixed(1)+'%, '+pts(di)+' from a year ago.');
    why.push('Wages after inflation are '+(wg>=0?'up ':'down ')+Math.abs(wg).toFixed(1)+'%. '+(H.unemp.at(-1)<4?'With few people out of work, firms bid up pay and pass it on in prices.':H.unemp.at(-1)>7?'With many people out of work, pay and prices rise slowly.':'The job market is neither tight nor slack.'));
    why.push(rateTxt+(dr>0.25?', which cools spending with a lag of several months.':'.'));}
  else if(k==='gdp'){L.push('Output is '+(g>=0?'up ':'down ')+Math.abs(g).toFixed(1)+'% over the past year.');
    if(sec.length)why.push('The biggest moves were in '+sec.map(x=>x.n.toLowerCase()+' ('+(x.p>0?'+':'')+x.p.toFixed(0)+'% jobs)').join(' and ')+'.');
    why.push(rateTxt+'.');}
  else if(k==='rate'){L.push(P.auto?'The central bank follows a rule: it raises rates when inflation runs above 2% and cuts them when unemployment rises.':'You set the rate yourself; it won’t react to anything.');
    if(P.auto)why.push('Right now inflation is '+H.infl.at(-1).toFixed(1)+'% (target 2%) and unemployment '+H.unemp.at(-1).toFixed(1)+'%, so the rule '+(dr>0.25?'has been raising':dr<-0.25?'has been cutting':'is holding')+' rates.');}
  else if(k==='gini'){L.push('Wealth inequality is '+(d12(H.gini)>=0?'up':'down')+' '+Math.abs(d12(H.gini)).toFixed(2)+' over the year.');
    why.push(H.rate.at(-1)>4?'High interest rates pay savers more, and the biggest savers gain most.':'Low interest rates pay savers little.');why.push('Home prices move homeowners’ wealth; business profits move the owners’.');
    why.push(du>0.5?'People who lost jobs spent their savings down.':du<-0.5?'People who found work started saving again.':'The job market changed little.');}
  else if(k==='debt'){L.push('Government debt is '+H.debt.at(-1).toFixed(0)+'% of a year’s output, '+pts(d12(H.debt))+'.');
    why.push(g<0?'Output fell, so tax revenue fell while benefits rose.':'Revenue grows with output; spending follows your settings.');}
  else if(k==='rent'){const r=(H.rent.at(-1)/ago(H.rent,12)-1)*100;L.push('Rents are '+(r>=0?'up ':'down ')+Math.abs(r).toFixed(1)+'% over the year.');why.push('Rents follow incomes and prices, plus pressure where homes are full. Where new buildings open, they ease.');}
  else if(k==='hprice'){why.push('Home prices move with rents and with mortgage rates: '+H.mort.at(-1).toFixed(1)+'% now.');}
  else if(k==='pop'){why.push('Households arrive for jobs and empty homes, form when young people move out, and leave when they’re priced out or move on.');}
  if(shocks.length)why.push('Still working through the economy: '+shocks.slice(0,3).join(', ')+'.');
  if(pol.length)why.push('Your policy differs from the default: '+pol.slice(0,3).join('; ')+'.');
  const ev=(M.events||[]).filter(e=>M.t-e.t<12&&!/^Policy: /.test(e.txt)).slice(0,3).map(e=>e.txt.replace(/\.$/,''));
  if(ev.length)why.push('Also this year: '+ev.join('; ')+'.');
  return L.concat(why);}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ewhy]');if(!b)return;const k=b.dataset.ewhy,c=CH.find(x=>x.k===k);let el=$('econ-why');
  if(!el){el=document.createElement('section');el.id='econ-why';el.className='card econ-why';el.setAttribute('aria-live','polite');}
  {const ch=$('ch-'+k);if(ch)ch.insertAdjacentElement('afterend',el);else $('charts').insertAdjacentElement('beforebegin',el);}// right under the chart you asked about
  if(el.dataset.k===k&&!el.hidden){el.hidden=true;return;}el.dataset.k=k;el.hidden=false;
  el.innerHTML='<div class="rhead"><h2>Why '+esc(c.t.toLowerCase())+' moved</h2><button type="button" class="linkish" data-ewhy-close>Close</button></div>'+econWhy(k).map((x,i)=>'<p'+(i===0?' class="ew-lead"':'')+'>'+esc(x)+'</p>').join('')+'<p class="note">As of '+esc(whenLong(A.M.t))+'. The explanation looks at the past twelve months.</p>';
  el.scrollIntoView({behavior:'smooth',block:'nearest'});});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-ewhy-close]')){const el=$('econ-why');if(el)el.hidden=true;}});
// your own policy changes go in the chronicle too
(function(){const ap=document.querySelector('aside.panel');if(!ap)return;ap.addEventListener('change',e=>{const el=e.target,M=cur().M;if(!M||!M.events)return;
  if(el.type==='range'){const lab=(document.querySelector('label[for="'+el.id+'"]')||{}).textContent||'A lever';const o=$('o-'+el.id.replace(/^c-/,''));logEv(M,'Policy: '+lab.trim()+' set to '+(o?o.textContent:el.value),'');}
  else if(el.type==='checkbox'){const lab=(el.closest('label')||{}).textContent||'';if(lab)logEv(M,'Policy: '+lab.trim()+(el.checked?', on':', off'),'');}});})();
