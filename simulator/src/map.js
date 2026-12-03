// ===== Corridor map =====
function GEOS(){const n=A&&A.M&&A.M.net;return n==='ma'&&typeof GEO_MA!=='undefined'?GEO_MA:n==='gb'&&typeof GEO_GB!=='undefined'?GEO_GB:GEO;}
function ZDATA(){const n=A&&A.M&&A.M.net;return n==='ma'?MA_ZONES:n==='gb'?GB_ZONES:CORRIDOR;}
const CATNAME={rapid:'Rapid transit community',rail:'Commuter rail community',adjacent:'Adjacent community',small:'Adjacent small town'};
const VIEW={k:1,x:0,y:0};
const MAPM={metric:'unemp',sel:-1,hover:-1,dots:null,firmPts:null,proj:null,paths:null,seenMoves:0,trails:[],w:0,h:0,dprw:0,leaf:null,viewKey:null,extra:null};
const METRICS={
  unemp:{desc:"Share of each place’s workforce without a job.",label:'Unemployment',fmt:v=>v.toFixed(1)+'%'},
  income:{desc:'Median monthly income before tax.',label:'Income',fmt:v=>withScale(()=>fmt$(v))+'/mo'},
  rent:{desc:'Typical monthly rent.',label:'Rent',fmt:v=>withScale(()=>fmt$(v))+'/mo'},
  burden:{desc:'Share of renters paying more than 30% of income in rent.',label:'Rent burden',fmt:v=>Math.round(v)+'%'},
  moves:{desc:'People moving in minus people moving out since the start.',label:'Moving',fmt:v=>(v>0?'+':'')+Math.round(v)},
  commute:{desc:'Average one-way trip to work.',label:'Commute',fmt:v=>Math.round(v)+' min'},
  transit:{desc:'Share of workers who take transit to work.',label:'Transit riders',fmt:v=>Math.round(v)+'%'},
  flood:{desc:'Share of homes that would flood in a severe coastal storm.',label:'Flood risk',fmt:v=>Math.round(v)+'%'},
  svc:{desc:'Town schools and services compared with what the town could pay for at the start.',label:'Town services',fmt:v=>Math.round(v)+'%'},
  age:{desc:'Median age of heads of household.',label:'Median age',fmt:v=>Math.round(v)},
  office:{desc:'Share of office and lab space standing empty.',label:'Empty offices',fmt:v=>Math.round(v)+'%'},
  built:{desc:'New homes built since the start, as a share of the homes there then.',label:'New homes',fmt:v=>'+'+Math.round(v)+'%'},
  school:{desc:'A modeled index of school quality (0–100): it starts from town income and follows what the town can spend.',label:'Schools',fmt:v=>Math.round(v)+''},
  evict:{desc:'Evictions over the past year per 1,000 renting households.',label:'Evictions',fmt:v=>v.toFixed(1)},
  growth:{desc:'Change in the number of households since the start.',label:'Population change',fmt:v=>(v>0?'+':'')+Math.round(v)+'%'}};
const TCOL={'Green-B':'#00843D','Green-C':'#00843D','Green-D':'#00843D','CR-North':'#80276C','CR-South':'#80276C',SL1:'#7C878E',SL2:'#7C878E',SL4:'#7C878E',SL5:'#7C878E',SLW:'#7C878E',ferry:'#008EAA',Blue:'#003DA5','Green-E':'#00843D','111':'#FFC72C',SL3:'#7C878E',Red:'#DA291C',Orange:'#ED8B00',Green:'#00843D',Mattapan:'#DA291C',bus:'#FFC72C',CR:'#80276C'};
function lineState(M,l){const tr=M.transit;if(!tr)return null;const s=tr.status[l];if(s===undefined||s===1)return null;return{shuttle:s>=2,none:s===0,months:tr.out[l]||0};}
function stateText(st){return st.none?'no service':st.shuttle?'shuttle buses':'delays';}
// a group of lines is shown as disrupted when any of its lines is
function anyOf(M,test){const tr=M.transit;if(!tr)return null;for(const l in tr.status)if(test(l)){const st=lineState(M,l);if(st)return st;}return null;}
const isSL=l=>/^SL/.test(l);
function anyCR(M){const tr=M.transit;if(!tr)return null;for(const l in tr.status)if(/^CR-/.test(l)){const st=lineState(M,l);if(st)return st;}return null;}
function zoneStats(M){const Z=M.zones;if(!Z)return[];const c=MAPM.sc;if(c&&c.M===M&&c.t===M.t&&c.mv===M.moves.length)return c.v;const v=shrink(zoneStats0(M),M);MAPM.sc={M,t:M.t,mv:M.moves.length,v};return v;}
function zoneStats0(M){const Z=M.zones,n=Z.length;
  const A0=Z.map(()=>({ret:0,age:[],n:0,un:0,inc:[],rs:0,rsB:0,renters:0,sub:0,emp:0,com:0,tr:0,cars:0,jobs:0,firms:0,sec:SECTORS.map(()=>0)}));
  for(const h of M.hh){const a=A0[h.zone];if(!a)continue;a.n++;a.age.push(h.age||40);a.inc.push(h.gross||0);if(h.car)a.cars++;
    if(h.renter){a.renters++;if(h.sub)a.sub++;else{a.rs++;if(h.burden>0.3)a.rsB++;}}
    if(h.ret)a.ret++;else if(h.emp===null)a.un++;else{a.emp++;a.com+=commute_(M,h);if(h.rides||(!M.ttc&&h.firm&&h.firm.zone!==h.zone))a.tr++;}}
  let all=0;for(const f of M.firms){if(f.zone<0||!A0[f.zone])continue;const a=A0[f.zone];a.jobs+=f.workers.length;a.firms++;a.sec[f.sec||0]+=f.workers.length;all+=f.workers.length;}
  return Z.map((z,i)=>{const a=A0[i];a.inc.sort((x,y)=>x-y);let reach=0;if(M.tt)for(let j=0;j<n;j++){if(!A0[j].jobs)continue;const t=M.ttc?Math.min(M.tt[i][j],M.ttc[i][j]):M.tt[i][j];if(t<=45)reach+=A0[j].jobs;}
    a.age.sort((x,y)=>x-y);return{i,name:z.name,n:a.n,lf:a.n-a.ret,ret:a.ret,age:a.age[Math.floor(a.age.length/2)]||0,growth:z.n0?(a.n/z.n0-1)*100:0,units:z.units,lab:a.n-a.ret,unemp:a.n-a.ret?a.un/(a.n-a.ret)*100:0,income:a.inc[Math.floor(a.inc.length/2)]||0,rent:z.rentU,rentChg:(z.rentU/z.rent0-1)*100,
      burden:a.rs?a.rsB/a.rs*100:0,renters:a.renters,sub:a.sub,jobs:a.jobs,firms:a.firms,sec:a.sec,
      moves:z.movedIn-z.movedOut,movedIn:z.movedIn,movedOut:z.movedOut,displaced:z.displacedOut,vacancy:(z.vacancy||0)*100,commute:a.emp?a.com/a.emp:0,reach:all?reach/all*100:0,
      transit:a.emp?a.tr/a.emp*100:0,emp:a.emp,cars:a.cars,added:z.added||0,rs:a.rs,flood:typeof floodShare==='function'?floodShare(M,z)*100:0,svc:(z.svc===undefined?1:z.svc)*100,school:z.school===undefined?0:z.school,evict:a.renters?(z.evR||0)/a.renters*1000:0,evicted:z.evicted||0,
      office:z.ws0>=3?(z.wvac||0)*100:0,stud:z.stud||0,pipe:(z.pipe||[]).length,permits:(z.permits||[]).length,appealed:(z.permits||[]).filter(p=>p.ap===1).length,built:z.n0?(z.added||0)/z.n0*100:0,dmg:(z.dmg||[]).reduce((x,d)=>x+d.n,0)};});}
// with ~180 towns, small towns hold only a few simulated households; blend their rates toward the regional rate so one person doesn't paint a town red
function shrink(st,M){if(st.length<=30)return st;const k=10;{let num=0,den=0;for(const x of st){num+=x.age*x.n;den+=x.n;}const g=den?num/den:40;for(const x of st){x.ageRaw=x.age;x.age=(x.age*x.n+g*k)/(x.n+k);}}for(const key of ['unemp','burden','transit','evict']){const wkey=key==='unemp'?'lf':key==='burden'?'rs':key==='evict'?'renters':'emp';let num=0,den=0;for(const s of st){num+=s[key]*s[wkey];den+=s[wkey];}const g=den?num/den:0;for(const s of st){s[key+'Raw']=s[key];const kk=key==='evict'?40:k;s[key]=(s[key]*s[wkey]+g*kk)/(s[wkey]+kk);}}return st;}
function commute_(M,h){return typeof commute==='function'?Math.min(120,commute(M,h)):0;}
function projector(W,H){const pts=[];for(const z of GEOS())for(const p of z.polys)for(const q of p)pts.push(q);
  const lat0=42.36,k0=Math.cos(lat0*Math.PI/180);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[lo,la]of pts){const x=lo*k0,y=-la;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const pad=18,s=Math.min((W-2*pad)/(x1-x0),(H-2*pad)/(y1-y0)),ox=(W-(x1-x0)*s)/2,oy=(H-(y1-y0)*s)/2;
  return([lo,la])=>[ox+(lo*k0-x0)*s,oy+(-la-y0)*s];}
function inPoly(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
// geo index -> zone index, built once per economy and map instead of a findIndex on every call
function buildGeoToZone(){const Z=A&&A.M&&A.M.zones,G=GEOS();if(!Z){MAPM.geoToZone=null;return null;}const ix=new Map();Z.forEach((z,i)=>{if(!ix.has(z.id))ix.set(z.id,i);});const a=new Int32Array(G.length);for(let gi=0;gi<G.length;gi++){const v=ix.get(G[gi].id);a[gi]=v===undefined?-1:v;}a.Z=Z;a.G=G;MAPM.geoToZone=a;return a;}
function zoneIndexOfGeo(gi){if(!A.M.zones)return-1;let a=MAPM.geoToZone;if(!a||a.Z!==A.M.zones||a.G!==GEOS())a=buildGeoToZone();const v=a[gi];return v===undefined?-1:v;}
function randomIn(zi,seed){const g=GEOS().find(x=>x.id===A.M.zones[zi].id);if(!g)return[0,0];const polys=g.polys;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of polys)for(const[x,y]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  let s=seed>>>0||1;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  for(let k=0;k<400;k++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(polys.some(p=>inPoly(x,y,p)))return[x,y];}return[(x0+x1)/2,(y0+y1)/2];}
function layoutMap(){const cv=$('map');const r=cv.getBoundingClientRect();if(!r.width)return false;
  let key=r.width+'x'+r.height+':'+VIEW.k.toFixed(3)+','+VIEW.x.toFixed(1)+','+VIEW.y.toFixed(1)+':'+GEOS().length;if(MAPM.leaf){const c=MAPM.leaf.getCenter();key+=':'+MAPM.leaf.getZoom()+':'+c.lat.toFixed(6)+','+c.lng.toFixed(6);}
  if(key===MAPM.viewKey&&MAPM.paths)return true;MAPM.viewKey=key;buildGeoToZone();
  MAPM.w=r.width;MAPM.h=r.height;
  if(MAPM.leaf){const L0=MAPM.leaf;MAPM.proj=([lo,la])=>{const p=L0.latLngToContainerPoint([la,lo]);return[p.x,p.y];};}else{const base=projector(r.width,r.height);MAPM.proj=q=>{const p=base(q);return[p[0]*VIEW.k+VIEW.x,p[1]*VIEW.k+VIEW.y];};}
  MAPM.paths=GEOS().map(z=>{const p=new Path2D();for(const poly of z.polys){poly.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();}return p;});
  MAPM.bw=GEOS().map(z=>{let x0=1e9,x1=-1e9;for(const poly of z.polys)for(const q of poly){const x=MAPM.proj(q)[0];x0=Math.min(x0,x);x1=Math.max(x1,x);}return x1-x0;});
  MAPM.cent=GEOS().map(z=>{let best=null,ba=0;for(const poly of z.polys){const P=poly.map(MAPM.proj);let a=0,cx=0,cy=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const f=P[j][0]*P[i][1]-P[i][0]*P[j][1];a+=f;cx+=(P[j][0]+P[i][0])*f;cy+=(P[j][1]+P[i][1])*f;}a/=2;if(Math.abs(a)>ba){ba=Math.abs(a);best=[cx/(6*a),cy/(6*a)];}}return best||[0,0];});
  return true;}
function dotFor(h){let d=MAPM.dots.get(h.uid);const di=typeof msDistFor==='function'?msDistFor(h):-1;if(!d||d.zone!==h.zone||(d.di===undefined?-1:d.di)!==di){const seed=h.uid*7919+h.zone*31+1;d={zone:h.zone,di,p:(di>=0&&typeof msRandomInDist==='function'?msRandomInDist(h.zone,di,seed):null)||randomIn(h.zone,seed)};MAPM.dots.set(h.uid,d);}return d;}
function placeDots(){const M=A.M;MAPM.dots=new Map();MAPM.dotsFor=M;for(const h of M.hh)dotFor(h);MAPM.firmPts={};MAPM.seenMoves=M.moves.length?M.moves[M.moves.length-1].t:0;MAPM.trails=[];}
// the smallest sample a place needs before it's ranked or sets the colors: towns statewide are small; in the corridor only Longwood is
function mapMinN(){try{return GEOS().length>30?8:30;}catch(e){return 8;}}
function metricRange(stats,m){const mn=mapMinN(),big=stats.filter(s=>!(s.n<mn)&&(m!=='unemp'||!(s.lab<mn)));if(big.length>=3)stats=big;// tiny places don't set the color scale
  const v=stats.map(s=>s[m]);if(m==='moves'){const a=Math.max(1,...v.map(Math.abs));return[-a,a];}let lo=Math.min(...v),hi=Math.max(...v);if(m==='unemp'||m==='burden'||m==='transit'||m==='flood'||m==='built'||m==='office')lo=0;if(m==='growth'){const a=Math.max(1,...v.map(Math.abs));return[-a,a];}if(hi-lo<1e-9)hi=lo+1;return[lo,hi];}
// ---- color: one blue ramp for amounts, blue/red around a gray midpoint for change (reference palette) ----
const SEQ_L=['#cde2fb','#9ec5f4','#6da7ec','#3987e5','#256abf','#184f95','#0d366b'],SEQ_D=['#0d366b','#104281','#184f95','#256abf','#3987e5','#6da7ec','#9ec5f4'];
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
function rampCol(t){const R=(TOK.isDark?SEQ_D:SEQ_L).map(hexRgb);t=clampv(t,0,1)*(R.length-1);const i=Math.min(R.length-2,Math.floor(t));return'rgb('+mix(R[i],R[i+1],t-i).join(',')+')';}
function divCol(t){const mid=hexRgb(TOK.isDark?'#383835':'#f0efec'),pos=hexRgb(TOK.isDark?'#3987e5':'#256abf'),neg=hexRgb(TOK.isDark?'#e66767':'#e34948');t=clampv(t,-1,1);return'rgb('+mix(mid,t>=0?pos:neg,Math.abs(t)).join(',')+')';}
const DIVERGING={moves:1,growth:1};
// ---- what to show: remembered per viewer ----
const LAYERS={dots:true,firms:true,buildings:true,d3:false,colleges:true,hospitals:true,transit:true,moves:true,labels:true,owners:false};
// who owns the roads between places: named where we're sure, otherwise the rule of thumb (roads between towns are mostly state routes)
const ROAD_NAMES={'chelsea|charlestown':['MassDOT','Route 1 and the Tobin Bridge'],'boston|chelsea':['MassDOT','Route 1 and the Tobin Bridge'],'chelsea|everett':['DCR','the Revere Beach Parkway (Route 16)'],
  'chelsea|revere':['MassDOT','Route 1'],'downtown|eastboston':['MassDOT','the harbor tunnels'],'eastboston|northend':['MassDOT','the harbor tunnels'],'charlestown|westend':['MassDOT','I-93 and the state bridges over the Charles'],'charlestown|northend':['MassDOT','I-93 and the state bridges over the Charles']};
const OWN_COL={MassDOT:'#c0561b',DCR:'#2e8b57',city:'#4a6fd1'};
function roadOwner(M,a,b){const k=[a,b].sort().join('|');if(ROAD_NAMES[k])return{o:ROAD_NAMES[k][0],what:ROAD_NAMES[k][1]};
  const muni=id=>M.net==='corridor'||!M.net?(id==='chelsea'?'Chelsea':'Boston'):id;
  if(muni(a)===muni(b))return{o:'city',what:'City of '+muni(a)+' streets'};
  const n=id=>{const z=M.zones.find(q=>q.id===id);return z?z.name:id;};return{o:'MassDOT',what:'mostly state routes between '+n(a)+' and '+n(b)+' (some stretches are town roads)'};}
function drawOwners(ctx,M){const N=netOf(M),G=GEOS(),gi={};G.forEach((g,i)=>gi[g.id]=i);MAPM.ownSegs=[];
  ctx.fillStyle=TOK['--surface'];ctx.globalAlpha=0.55;ctx.fillRect(0,0,MAPM.w,MAPM.h);ctx.globalAlpha=1;// wash out the rest so the roads read
  for(const[a,b]of N.road||[]){if(gi[a]===undefined||gi[b]===undefined)continue;const p=MAPM.cent[gi[a]],q=MAPM.cent[gi[b]];if(!p||!q)continue;const ow=roadOwner(M,a,b);
    ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=G.length>30?4:7;ctx.globalAlpha=0.9;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();
    ctx.strokeStyle=OWN_COL[ow.o]||OWN_COL.MassDOT;ctx.lineWidth=G.length>30?2.5:4.5;ctx.setLineDash(ow.o==='city'?[6,4]:[]);ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;MAPM.ownSegs.push({p,q,ow});}}
// click near a road on the owners layer: whose is it?
function ownerAt(x,y){if(!LAYERS.owners||!MAPM.ownSegs)return null;let best=null,bd=7;for(const s of MAPM.ownSegs){const[x1,y1]=s.p,[x2,y2]=s.q,dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy||1,u=clampv(((x-x1)*dx+(y-y1)*dy)/l,0,1),d=Math.hypot(x-x1-u*dx,y-y1-u*dy);if(d<bd){bd=d;best=s.ow;}}return best;}
// on a phone, campus and hospital names crowd the neighborhood names: start with them off (the boxes still turn them on)
if(typeof window!=='undefined'&&window.innerWidth<761){LAYERS.colleges=false;LAYERS.hospitals=false;}
try{Object.assign(LAYERS,JSON.parse(localStorage.getItem('ath-layers')||'{}'));}catch(e){}
function saveLayers(){try{localStorage.setItem('ath-layers',JSON.stringify(LAYERS));}catch(e){}MAPM.baseKey=null;}
function drawMap(now){const card=$('mapcard');if(card.hidden||!A.M.zones)return;if(!layoutMap())return;const cv=$('map');const dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(MAPM.w*dpr)||cv.height!==Math.round(MAPM.h*dpr)){cv.width=Math.round(MAPM.w*dpr);cv.height=Math.round(MAPM.h*dpr);MAPM.baseKey=null;}
  const ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;
  const M=A.M;if(!MAPM.dots||MAPM.dotsFor!==M)placeDots();
  // new moves become trails
  for(const mv of M.moves){if(mv.t>MAPM.seenMoves){const old=MAPM.dots.get(mv.h);if(!old)continue;
    if(mv.to<0){// left the map for a cheaper town: an arc heading off toward it, then the dot is gone
      const a=old.p,c=mv.dc||a,dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy)||1,s=Math.min(1,0.035/L);MAPM.trails.push({a,b:[a[0]+dx*s,a[1]+dy*s],t0:now,displaced:true});MAPM.dots.delete(mv.h);continue;}const from=old.p,to=randomIn(mv.to,mv.h*104729+mv.t);MAPM.dots.set(mv.h,{zone:mv.to,p:to});MAPM.trails.push({a:from,b:to,t0:now,displaced:mv.displaced});MAPM.baseKey=null;}}
  if(M.moves.length)MAPM.seenMoves=Math.max(MAPM.seenMoves,M.moves[M.moves.length-1].t);
  if(MAPM.dots.size>M.hh.length*1.5){const live=new Set(M.hh.map(h=>h.uid));for(const k of MAPM.dots.keys())if(!live.has(k))MAPM.dots.delete(k);}
  const stats=zoneStats(M),m=MAPM.metric,[lo,hi]=metricRange(stats,m);MAPM.stats=stats;
  // the base layer (shading, borders, lines, firms, households) only changes once a month or when the view moves, so draw it once and reuse it
  const key=MAPM.viewKey+'|'+M.t+'|'+m+'|'+(TOK.isDark?1:0)+'|'+JSON.stringify(LAYERS)+'|'+(MAPM.streets!==false)+'|'+(MAPM.extra&&MAPM.extra.key?MAPM.extra.key():'')+'|'+M.hh.length+'|'+(typeof msKey==='function'?msKey():'');
  if(MAPM.baseKey!==key||!MAPM.base){MAPM.baseKey=key;const b=MAPM.base||(MAPM.base=document.createElement('canvas'));if(b.width!==cv.width||b.height!==cv.height){b.width=cv.width;b.height=cv.height;}
    const bx=b.getContext('2d');bx.setTransform(dpr,0,0,dpr,0,0);bx.clearRect(0,0,MAPM.w,MAPM.h);drawBase(bx,M,stats,m,lo,hi,now);}
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(MAPM.base,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);
  // things that move every frame
  if(MAPM.sel>=0||MAPM.hover>=0){for(const zi of [MAPM.hover,MAPM.sel]){if(zi<0)continue;const gi=GEOS().findIndex(g=>g.id===M.zones[zi].id);ctx.strokeStyle=TOK['--ink'];ctx.lineWidth=zi===MAPM.sel?2.5:1.5;ctx.stroke(MAPM.paths[gi]);}}
  MAPM.trails=MAPM.trails.filter(tr=>now-tr.t0<2600);
  if(LAYERS.moves)for(const tr of MAPM.trails){const k=(now-tr.t0)/2600;const[ax,ay]=MAPM.proj(tr.a),[bx,by]=MAPM.proj(tr.b);const mx=(ax+bx)/2,my=(ay+by)/2-Math.hypot(bx-ax,by-ay)*0.25;
    ctx.strokeStyle=tr.displaced?TOK['--red']:TOK['--mark'];ctx.globalAlpha=(1-k)*(GEOS().length>30?0.45:0.9);ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(mx,my,bx,by);ctx.stroke();
    const e=Math.min(1,k*1.6),px=(1-e)*(1-e)*ax+2*(1-e)*e*mx+e*e*bx,py=(1-e)*(1-e)*ay+2*(1-e)*e*my+e*e*by;ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(px,py,2.6,0,7);ctx.fill();ctx.globalAlpha=1;}
  cityShade(ctx);MAPM.hits=[];MAPM.lbl=[];MAPM.lplan=LAYERS.labels?labelPlan(ctx,M):null;if(LAYERS.buildings){drawBuildings(ctx,M,now);drawPermits(ctx,M);}if(LAYERS.colleges)drawCampuses(ctx,M,bldScale());if(LAYERS.hospitals)drawHospitals(ctx,M);drawCity(ctx,M);
  if(LAYERS.owners)drawOwners(ctx,M);
  if(LAYERS.labels)drawLabels(ctx,M);
  if(typeof msOver==='function')msOver(ctx,M,now);
  if(typeof econOver==='function')econOver(ctx,M,now);
  if(MAPM.extra&&MAPM.extra.over)MAPM.extra.over(ctx,now);
  renderMapLegend(lo,hi);}
function drawBase(ctx,M,stats,m,lo,hi,now){
  GEOS().forEach((g,gi)=>{const zi=zoneIndexOfGeo(gi);const s=stats[zi];
    const col=DIVERGING[m]?divCol(s[m]/Math.max(1e-9,hi)):rampCol((s[m]-lo)/(hi-lo));
    ctx.fillStyle=col;ctx.globalAlpha=MAPM.leaf&&MAPM.streets!==false?0.55:1;ctx.fill(MAPM.paths[gi]);ctx.globalAlpha=1;ctx.strokeStyle=MAPM.leaf?TOK['--ink']:TOK['--surface'];ctx.lineWidth=MAPM.leaf?1:1.2;ctx.globalAlpha=MAPM.leaf?0.45:0.9;ctx.stroke(MAPM.paths[gi]);ctx.globalAlpha=1;});
  if(typeof msUnder==='function')msUnder(ctx,M);
  if(LAYERS.transit){if(MAPM.extra&&MAPM.extra.under)MAPM.extra.under(ctx,now);else drawSchematic(ctx,M);}
  if(LAYERS.firms){ctx.fillStyle=TOK['--ink'];ctx.globalAlpha=0.7;
    for(const f of M.firms){if(f.zone<0)continue;let g=MAPM.firmPts[f.id];if(!g)g=MAPM.firmPts[f.id]=randomIn(f.zone,f.id*2654435761+3);const p=MAPM.proj(g);const sz=2+Math.min(7,Math.sqrt(f.workers.length));ctx.fillRect(p[0]-sz/2,p[1]-sz/2,sz,sz);}
    ctx.globalAlpha=1;}
  if(LAYERS.dots){const dz=MAPM.leaf?Math.max(GEOS().length>30?0.7:1,Math.min(2.2,(MAPM.leaf.getZoom()-12)*0.5+1)):(GEOS().length>30?0.8:1)*Math.min(2,Math.sqrt(VIEW.k));
    // working households first, faint; people out of work on top, in red
    const quiet=typeof msOffice==='function'&&!!msOffice();// in an office the map is about places and people, so the dots step back
    ctx.fillStyle=TOK['--ink'];ctx.globalAlpha=(MAPM.leaf?0.45:0.3)*(quiet?0.5:1);
    for(const h of M.hh){if(h.emp===null&&!h.ret)continue;const[x,y]=MAPM.proj(dotFor(h).p);ctx.fillRect(x-0.9*dz,y-0.9*dz,1.8*dz,1.8*dz);}
    ctx.globalAlpha=quiet?0.55:1;ctx.fillStyle=TOK['--red'];
    for(const h of M.hh){if(h.emp!==null||h.ret)continue;const[x,y]=MAPM.proj(dotFor(h).p);ctx.beginPath();ctx.arc(x,y,(quiet?1.5:2.1)*dz,0,7);ctx.fill();}ctx.globalAlpha=1;}
  if(typeof msFade==='function')msFade(ctx,M);}
// place names: biggest places first, skipping any that would collide with one already placed
function labelPlan(ctx,M){if(MAPM.leaf&&MAPM.streets!==false){MAPM.lbl=[];return[];}const many=GEOS().length>30;ctx.font='600 '+(many?10:11)+'px "IBM Plex Sans", sans-serif';
  const order=GEOS().map((g,gi)=>gi).sort((a,b)=>{const za=zoneIndexOfGeo(a),zb=zoneIndexOfGeo(b);const pa=(za===MAPM.sel||za===MAPM.hover)?1e9:(M.zones[za].n0||0),pb=(zb===MAPM.sel||zb===MAPM.hover)?1e9:(M.zones[zb].n0||0);return pb-pa;});
  const placed=[],out=[],skipZ=typeof msDistLabelsOn==='function'?msDistLabelsOn():-1;
  for(const gi of order){const zi=zoneIndexOfGeo(gi);if(zi===skipZ)continue;/* the districts are labeled instead */const[cx,cy]=MAPM.cent[gi];if(cx<-40||cy<-20||cx>MAPM.w+40||cy>MAPM.h+20)continue;const name=M.zones[zi].name,w=ctx.measureText(name).width+6,h=14;
    const box=[cx-w/2,cy-h/2,cx+w/2,cy+h/2],force=zi===MAPM.sel||zi===MAPM.hover;
    if(!force&&many&&(MAPM.bw[gi]||0)<w*0.9)continue;
    if(!force&&placed.some(p=>!(box[2]<p[0]||box[0]>p[2]||box[3]<p[1]||box[1]>p[3])))continue;placed.push(box);out.push([name,cx,cy]);}
  MAPM.lbl=placed.slice();return out;}
// a smaller label (a hospital, a campus) only goes where nothing else is written
function lblOk(x0,y0,x1,y1){const L=MAPM.lbl||(MAPM.lbl=[]);if(L.some(p=>!(x1<p[0]||x0>p[2]||y1<p[1]||y0>p[3])))return false;L.push([x0,y0,x1,y1]);return true;}
function drawLabels(ctx,M){if(MAPM.leaf&&MAPM.streets!==false)return;/* OpenStreetMap already names the towns */const many=GEOS().length>30,plan=MAPM.lplan||labelPlan(ctx,M);ctx.font='600 '+(many?10:11)+'px "IBM Plex Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const[name,cx,cy]of plan){ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.globalAlpha=.9;ctx.strokeText(name,cx,cy);ctx.globalAlpha=1;ctx.fillStyle=TOK['--ink'];ctx.fillText(name,cx,cy);}}
// schematic transit lines between neighborhood centers (used when there is no street map)
// every MBTA route along its real path, from the MBTA's schedule: buses underneath, then ferries, commuter rail and the subway on top
function drawRoutes(ctx,M){if(typeof TRANSIT_ROUTES==='undefined')return;const near=GEOS().length<30,N=netOf(M);ctx.lineCap='round';ctx.lineJoin='round';
  const layer=r=>r.mode==='bus'?(r.kind==='key'||r.kind==='sl'?1:0):r.mode==='ferry'?2:r.mode==='rail'?3:4;
  for(let pass=0;pass<5;pass++)for(const r of TRANSIT_ROUTES){if(layer(r)!==pass)continue;const st=N.lines[r.id]?lineState(M,r.id):null;
    let col=r.mode==='bus'?(r.kind==='sl'?TCOL.SL3:TCOL.bus):r.mode==='ferry'?TCOL.ferry:r.mode==='rail'?TCOL.CR:r.color,a,w;
    if(pass===0){a=near?0.28:0.3;w=1;}else if(pass===1){a=near?0.75:0.7;w=1.8;}else if(pass===2){a=0.85;w=2;}else if(pass===3){a=0.7;w=1.6;}else{a=0.92;w=2.6;}
    ctx.strokeStyle=st?TOK['--red']:col;ctx.globalAlpha=st?0.95:a;ctx.lineWidth=w*(near?1.3:1);ctx.setLineDash(st?[5,4]:pass===2?[2,5]:[]);
    for(const poly of r.pts){ctx.beginPath();poly.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}}
  ctx.setLineDash([]);ctx.globalAlpha=1;}
function drawSchematic(ctx,M){drawRoutes(ctx,M);}
function transitLegend(){const M=A.M;if(!M.transit)return'';const full=l=>{const x=M.loads&&M.loads[l];return x>0.95?' · '+Math.round(x*100)+'% full':'';};const N=netOf(M),ls=Object.keys(N.lines),kind=l=>N.lines[l].kind;
  const nBus=ls.filter(l=>isBus(M,l)&&!isSL(l)).length,nSL=ls.filter(isSL).length,nCR=ls.filter(l=>/^CR-/.test(l)).length,nF=ls.filter(l=>kind(l)==='ferry').length;
  const items=[['Red',lineState(M,'Red')||lineState(M,'Mattapan'),'Red Line'+full('Red')],['Orange',lineState(M,'Orange'),'Orange Line'+full('Orange')],['Blue',lineState(M,'Blue'),'Blue Line'+full('Blue')],['Green',anyOf(M,l=>/^Green/.test(l)),'Green Line'],
    ['SL3',anyOf(M,isSL),'Silver Line'+(nSL>1?' ('+nSL+' routes)':'')],['CR',anyCR(M),'Commuter rail'+(nCR>1?' ('+nCR+' lines)':'')],['bus',anyOf(M,l=>isBus(M,l)&&!isSL(l)&&l!=='local'),'MBTA buses ('+nBus+' routes)'],['ferry',anyOf(M,l=>N.lines[l]&&kind(l)==='ferry'),'Ferries'+(nF>1?' ('+nF+' routes)':'')]]
    .filter(([l])=>l==='ferry'?nF:l==='CR'?nCR:l==='SL3'?nSL:l==='bus'?nBus:l==='Green'?ls.some(x=>/^Green/.test(x)):ls.includes(l));
  return items.map(([l,st,nm])=>'<span class="k"><b class="tl" style="background:'+(st?'var(--red)':TCOL[l])+'"></b>'+esc(nm)+(st?' · '+stateText(st)+(st.months?', '+st.months+' mo left':''):'')+'</span>').join('')+
    (typeof TRANSIT_FEED!=='undefined'?'<span class="k" style="color:var(--muted)">MBTA '+esc(TRANSIT_FEED.label)+'</span>':'');}
// ---- new buildings: a crane and a rising frame while under construction, then a finished building ----
function bldPos(zi,id){const k=zi+':'+id;let p=MAPM.bpos&&MAPM.bpos.get(k);if(!p){if(!MAPM.bpos)MAPM.bpos=new Map();p=randomIn(zi,id*2654435761+zi*97+5);MAPM.bpos.set(k,p);}return p;}
function bldScale(){const base=GEOS().length>30?0.75:1;if(MAPM.leaf)return clampv(base*(0.7+(MAPM.leaf.getZoom()-11)*0.45),0.6,2.6);return clampv(base*Math.sqrt(VIEW.k),0.7,2.8);}
const OFFICE_C='#5a7fa8',LAB_C='#3f8f86',LIT='#ffd86b',DARK='#2b3442',CAMPUS_C={research:'#7a4fc9',college:null,cc:null};
function hitAdd(x0,y0,x1,y1,txt){(MAPM.hits=MAPM.hits||[]).push([x0,y0,x1,y1,txt]);}
function windows(ctx,x,y,S,H,rows,lit,seed){const cols=S>=12?3:2,w=Math.max(1,S*0.14),hgap=H/(rows+0.6);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const k=Math.abs(Math.sin(seed*12.9898+r*78.233+c*37.719))%1;ctx.fillStyle=k<lit?LIT:DARK;ctx.fillRect(x-S/2+S*(0.18+c*(0.64/(cols-1||1))),y-H+hgap*(r+0.55),w,w);}}
function crane(ctx,x,y,S,H,now,id,col,sc){ctx.strokeStyle=col;ctx.lineWidth=Math.max(1.2,sc*0.9);const mx=x+S/2+S*0.35,top=y-H*1.15-S*0.4;
  ctx.beginPath();ctx.moveTo(mx,y);ctx.lineTo(mx,top);ctx.moveTo(mx+S*0.4,top);ctx.lineTo(mx-S*1.3,top);ctx.stroke();
  const hook=mx-S*0.9,sway=Math.sin(now/700+id)*S*0.08,drop=top+Math.min(H*0.6,S*2)*(0.4+0.3*Math.sin(now/1100+id*1.7));ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hook,top);ctx.lineTo(hook+sway,drop);ctx.stroke();ctx.fillStyle=col;ctx.fillRect(hook+sway-1.5,drop,3,3);}
const tallH=(S,fl)=>S*clampv(0.55+0.2*(fl||4),1,7.5);
// ---- 3D-style buildings: boxes rising from the ground, lit at night where people are home or offices are in use ----
const B3={home:[['#ddd3c4','#bfb3a2','#efe8dc'],['#585d66','#464a52','#6b717b']],stockhome:[['#d6cdbf','#b9ae9f','#e9e3d8'],['#4f545c','#3f434a','#61666f']],
  office:[['#6f8fb4','#56769a','#93add0'],['#4d6788','#3d536f','#6380a3']],stock:[['#7f9bbd','#6683a6','#a3bad6'],['#56708f','#455b75','#6c88a9']],lab:[['#4f9c93','#3d8077','#78bdb4'],['#3d7a73','#2f615b','#559c94']],conv:[['#7f9bbd','#6683a6','#a3bad6'],['#56708f','#455b75','#6c88a9']]};
function drawBuildings3D(ctx,M,now){if(!M.zones)return;const sc=bldScale(),S=6.5*sc,many=GEOS().length>30,showStock=!many||sc>=1.1,dk=TOK.isDark?1:0,night=CITY.on?darkness(CITY.clock):0;
  const items=collectBuildings(M,showStock,showStock);for(const it of items){const q=MAPM.proj(it.g);it.x=q[0];it.y=q[1];}items.sort((a,b)=>a.y-b.y);
  ctx.save();ctx.lineJoin='miter';
  for(const it of items){const{x,y}=it,w=(it.kind==='stock'?1.15:it.kind==='lab'?1.6:it.kind==='office'?1.1:it.kind==='stockhome'?1.25:1)*S,H=it.kind==='lab'?S*clampv(0.6+0.25*it.fl,1,3):tallH(S,it.fl)*(it.kind==='stockhome'?0.8:1);
    if(x<-60||y<-60||x>MAPM.w+60||y>MAPM.h+H+60)continue;const dx=w*0.45,dy=-w*0.3,cols=(B3[it.kind]||B3.home)[dk];
    const h=it.p!==undefined?H*it.p:H;
    if(it.p!==undefined){ctx.strokeStyle=TOK['--ink'];ctx.globalAlpha=0.3;ctx.setLineDash([2,2]);ctx.lineWidth=1;ctx.strokeRect(x-w/2,y-H,w,H);ctx.setLineDash([]);ctx.globalAlpha=1;}
    // side, top, front
    ctx.fillStyle=cols[1];ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w/2+dx,y+dy);ctx.lineTo(x+w/2+dx,y-h+dy);ctx.lineTo(x+w/2,y-h);ctx.closePath();ctx.fill();
    ctx.fillStyle=cols[2];ctx.beginPath();ctx.moveTo(x-w/2,y-h);ctx.lineTo(x+w/2,y-h);ctx.lineTo(x+w/2+dx,y-h+dy);ctx.lineTo(x-w/2+dx,y-h+dy);ctx.closePath();ctx.fill();
    ctx.fillStyle=cols[0];ctx.fillRect(x-w/2,y-h,w,h);ctx.strokeStyle=dk?'#1c2026':'#8c8273';ctx.globalAlpha=0.35;ctx.lineWidth=0.6;ctx.strokeRect(x-w/2,y-h,w,h);ctx.globalAlpha=1;
    // windows: lit at night where people are home; offices and labs only where they're in use, and only some after hours
    if(S>=6&&h>S*0.8){const rows=Math.max(1,Math.min(14,Math.round(h/(S*0.5)))),cols2=w>=S*1.2?3:2,isHome=it.kind==='home'||it.kind==='stockhome'||it.kind==='conv',occ=it.occ===undefined?0.95:it.occ;
      const litP=night>0.2?(isHome?0.55*occ:0.18*occ):isHome?0:0.35*occ*(CITY.on&&CITY.clock>8*60&&CITY.clock<18*60?1:0.6),day=night<=0.2;
      for(let r=0;r<rows;r++)for(let c=0;c<cols2;c++){const k=Math.abs(Math.sin(it.id*12.9898+r*78.233+c*37.719))%1,on=k<litP;
        ctx.fillStyle=on?'#ffd86b':day?(dk?'#2b3442':'#c9d6e4'):(dk?'#1a1f27':'#2b3442');ctx.globalAlpha=on?1:day?0.7:0.85;
        ctx.fillRect(x-w/2+w*(0.16+c*(0.68/(cols2-1||1)))-w*0.06,y-h+(r+0.35)*(h/(rows+0.3)),Math.max(1,w*0.13),Math.max(1,h/(rows+0.3)*0.45));}ctx.globalAlpha=1;}
    if(it.kind==='lab'){ctx.fillStyle=cols[2];ctx.fillRect(x-w*0.3,y-h-S*0.3,S*0.35,S*0.3);}
    if(it.kind==='conv'){ctx.fillStyle=TOK['--accent'];ctx.beginPath();ctx.moveTo(x-w/2-1,y-h);ctx.lineTo(x,y-h-S*0.6);ctx.lineTo(x+w/2+1,y-h);ctx.fill();}
    if(it.p!==undefined){crane(ctx,x,y,w,H,now,it.id,TOK['--mark'],sc);hitAdd(x-w/2,y-H,x+w/2,y,(it.kind==='home'?'New homes':it.kind==='lab'?'New lab building':'New office tower')+' going up in '+it.zone.name+', '+it.fl+' floors, '+Math.round(it.p*100)+'% built');}
    else if(it.kind!=='stockhome')hitAdd(x-w/2,y-h,x+w/2+dx,y,(it.kind==='home'?'New homes':it.kind==='conv'?'Offices turned into homes':it.kind==='lab'?'Lab building':'Office tower')+' in '+it.zone.name+', '+it.fl+' floors'+(it.kind==='office'||it.kind==='lab'||it.kind==='stock'?' · '+Math.round((1-(it.zone.wvac||0))*100)+'% of office space in use here':''));}
  ctx.restore();}
// hospitals: a red cross where each named hospital stands, sized by beds
function drawHospitals(ctx,M){if(!M.zones)return;const many=GEOS().length>30,sc=bldScale(),gap=Math.round((M.nurseGap||0)*100);
  for(const f of M.firms){if(!f.name||f.zone<0)continue;const H=typeof HOSPITALS!=='undefined'?HOSPITALS.find(x=>x.n===f.name):null;
    let g=H&&H.p?H.p:MAPM.firmPts&&MAPM.firmPts[f.id];if(!g){g=randomIn(f.zone,f.id*2654435761+3);if(MAPM.firmPts)MAPM.firmPts[f.id]=g;}
    const[x,y]=MAPM.proj(g);if(x<-20||y<-20||x>MAPM.w+20||y>MAPM.h+20)continue;const s=clampv((many?3.5:5)+Math.sqrt(f.beds||100)/(many?9:6),4,12)*Math.min(1.6,sc);
    ctx.fillStyle='#fff';ctx.strokeStyle='#c62828';ctx.lineWidth=1.2;ctx.beginPath();ctx.rect(x-s,y-s,2*s,2*s);ctx.fill();ctx.stroke();ctx.fillStyle='#c62828';ctx.fillRect(x-s*0.22,y-s*0.7,s*0.44,s*1.4);ctx.fillRect(x-s*0.7,y-s*0.22,s*1.4,s*0.44);
    if((!many||sc>=1.3)&&(()=>{ctx.font='600 10px "IBM Plex Sans", sans-serif';const w=ctx.measureText(f.short||f.name).width;return lblOk(x+s+3,y-3,x+s+5+w,y+9);})()){ctx.font='600 10px "IBM Plex Sans", sans-serif';ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(f.short||f.name,x+s+3,y+3);ctx.fillStyle='#b71c1c';ctx.fillText(f.short||f.name,x+s+3,y+3);}
    hitAdd(x-s,y-s,x+s,y+s,f.name+' · about '+(f.beds||0).toLocaleString('en-US')+' beds · '+f.workers.length+' simulated staff, '+f.workers.filter(h=>h.rn).length+' of them nurses · '+gap+'% of the region’s hospital nursing posts unfilled');}}
// everything standing or going up: the office district, new offices and labs, new homes and conversions (and, for the 3D view, the existing homes)
function collectBuildings(M,showStock,homes){  const items=[];
  M.zones.forEach((z,zi)=>{const occ=1-(z.wvac||0);
    // the existing office district: a few towers, lit where offices are in use
    if(showStock&&z.ws0){const per=(M.nh0||M.nh)/40,n=Math.min(9,Math.round(z.ws0/per));const core=CORE_POINT[z.id];
      for(let k=0;k<n;k++){let g;if(core){const r=0.0022*(1+k*0.35),a=k*2.4;g=[core[0]+Math.cos(a)*r*1.3,core[1]+Math.sin(a)*r];}else g=bldPos(zi,90000+k);
        const big=core||z.cat==='rapid'||TALL[z.id],fl=big?20+((k*7+zi*3)%5)*5:z.cat==='rail'?4+(k+zi)%4:3+(k+zi)%3;items.push({g,kind:'stock',fl,occ,id:zi*100+k,zone:z});}}
    for(const b of z.wblds||[])items.push({g:bldPos(zi,b.id),kind:b.kind,fl:b.fl,occ,id:b.id,t:b.t,zone:z,done:true});
    for(const b of z.wpipe||[])items.push({g:bldPos(zi,b.id),kind:b.kind,fl:b.fl,id:b.id,p:clampv(1-b.m/WS_MONTHS,0.05,1),zone:z});
    for(const b of z.blds||[])items.push({g:bldPos(zi,b.id),kind:b.conv?'conv':'home',fl:b.fl||4,id:b.id,t:b.t,zone:z,done:true});
    for(const b of z.pipe||[])if(typeof b==='object')items.push({g:bldPos(zi,b.id),kind:'home',fl:b.fl||4,id:b.id,p:clampv(1-b.m/BUILD_MONTHS,0.05,1),zone:z});});
  if(homes)M.zones.forEach((z,zi)=>{const per=(M.nh0||M.nh)/(GEOS().length>30?220:70),n=Math.min(16,Math.max(1,Math.round((z.n0||0)/per))),dense=TALL[z.id]||CORE_POINT[z.id]||z.cat==='rapid';
    for(let k=0;k<n;k++){const fl=GEOS().length>30?(dense?4+(k*5+zi)%5:z.cat==='rail'?2+(k+zi)%3:2+(k+zi)%2):(dense?5+(k*7+zi*3)%8:3+(k*3+zi)%4);items.push({g:bldPos(zi,50000+k),kind:'stockhome',fl,occ:z.occ&&z.units?z.occ/z.units:0.95,id:zi*1000+k+7,zone:z});}});
  return items;}
function drawBuildings(ctx,M,now){if(LAYERS.d3){drawBuildings3D(ctx,M,now);return;}if(!M.zones)return;const sc=bldScale(),S=6.5*sc,tNow=M.t;const seen=MAPM.bseen||(MAPM.bseen=new Map());
  const ink=TOK['--ink'],mark=TOK['--mark'],acc=TOK['--accent'],surf=TOK['--surface'],many=GEOS().length>30,showStock=!many||sc>=1.1;
  ctx.save();ctx.lineJoin='miter';
  const items=collectBuildings(M,showStock,false);
  // draw back to front so nearer (lower) buildings overlap farther ones
  for(const it of items){const q=MAPM.proj(it.g);it.x=q[0];it.y=q[1];}
  items.sort((a,b)=>a.y-b.y);
  for(const it of items){const{x,y}=it,wS=it.kind==='stock'?S*1.15:it.kind==='lab'?S*1.6:it.kind==='office'?S*1.1:S,H=it.kind==='lab'?S*clampv(0.6+0.25*it.fl,1,3):tallH(S,it.fl);
    if(x<-50||y<-50||x>MAPM.w+50||y>MAPM.h+H+50)continue;
    const col=it.kind==='office'||it.kind==='stock'?OFFICE_C:it.kind==='lab'?LAB_C:ink;
    if(it.p!==undefined){// under construction: a frame rising toward its final height, with a crane
      ctx.strokeStyle=ink;ctx.globalAlpha=0.35;ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.strokeRect(x-wS/2,y-H,wS,H);ctx.setLineDash([]);
      ctx.fillStyle=it.kind==='home'?mark:col;ctx.globalAlpha=0.55;ctx.fillRect(x-wS/2,y-H*it.p,wS,H*it.p);ctx.globalAlpha=1;crane(ctx,x,y,wS,H,now,it.id,mark,sc);
      hitAdd(x-wS/2,y-H,x+wS/2,y,(it.kind==='home'?'New homes':it.kind==='lab'?'New lab building':'New office tower')+' going up in '+it.zone.name+', '+it.fl+' floors, '+Math.round(it.p*100)+'% built');continue;}
    const age=it.t!==undefined?tNow-it.t:99;
    if(it.done&&it.kind!=='stock'){if(!seen.has(it.id))seen.set(it.id,age<=1?now:0);const t0=seen.get(it.id);
      if(t0&&now-t0<2600){const k=(now-t0)/2600;ctx.strokeStyle=acc;ctx.globalAlpha=(1-k)*0.9;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-H/2,S*(1+3*k),0,7);ctx.stroke();ctx.globalAlpha=1;}}
    ctx.fillStyle=it.kind==='conv'?OFFICE_C:col;ctx.globalAlpha=it.kind==='stock'?0.8:age<12?0.9:0.7;ctx.fillRect(x-wS/2,y-H,wS,H);ctx.globalAlpha=1;
    if(it.kind==='lab'){ctx.fillStyle=surf;ctx.globalAlpha=0.7;ctx.fillRect(x-wS*0.3,y-H-S*0.3,S*0.35,S*0.3);ctx.fillRect(x+wS*0.05,y-H-S*0.25,S*0.3,S*0.25);ctx.globalAlpha=1;}
    if(it.kind==='conv'){ctx.fillStyle=acc;ctx.beginPath();ctx.moveTo(x-wS/2-1,y-H);ctx.lineTo(x,y-H-S*0.6);ctx.lineTo(x+wS/2+1,y-H);ctx.fill();}
    if(S>=7){const rows=Math.min(it.kind==='lab'?3:10,Math.max(1,Math.round(H/(S*0.55))));const lit=it.kind==='home'||it.kind==='conv'?0.8:it.occ;windows(ctx,x,y,wS,H,rows,lit,it.id);}
    if(age<12&&it.kind!=='stock'){ctx.strokeStyle=acc;ctx.lineWidth=1.5;ctx.strokeRect(x-wS/2-1.5,y-H-1.5,wS+3,H+3);}
    const name=it.kind==='home'?'New homes':it.kind==='conv'?'Offices turned into homes':it.kind==='lab'?'Lab building':it.kind==='stock'?'Office tower':'New office tower';
    hitAdd(x-wS/2,y-H,x+wS/2,y,name+' in '+it.zone.name+', '+it.fl+' floors'+(it.kind==='office'||it.kind==='stock'||it.kind==='lab'?' · '+Math.round((it.zone.wvac||0)*100)+'% of workspace here is empty':'')+(it.t!==undefined?' · opened '+when(it.t):''));}
  ctx.restore();}
// projects filed but not yet building: a dashed outline where they would go, with a flag; red when neighbors have appealed the permit
function drawPermits(ctx,M){if(!M.zones)return;const sc=bldScale(),many=GEOS().length>30;if(many&&sc<1.1)return;const S=6.5*sc,t=M.t;ctx.save();
  M.zones.forEach((z,zi)=>{for(const b of z.permits||[]){const[x,y]=MAPM.proj(bldPos(zi,b.id));if(x<-30||y<-30||x>MAPM.w+30||y>MAPM.h+30)continue;
    const ap=!!b.ap,col=ap?TOK['--red']:TOK['--mark'],H=tallH(S,b.fl)*0.9;
    ctx.strokeStyle=col;ctx.globalAlpha=0.8;ctx.lineWidth=1.2;ctx.setLineDash([2,2]);ctx.strokeRect(x-S/2,y-H,S,H);ctx.setLineDash([]);
    ctx.globalAlpha=1;ctx.beginPath();ctx.moveTo(x+S/2,y);ctx.lineTo(x+S/2,y-H-S*0.9);ctx.stroke();ctx.fillStyle=col;ctx.fillRect(x+S/2,y-H-S*0.9,S*0.9,S*0.6);
    if(ap&&S>=6){ctx.fillStyle=TOK['--surface'];ctx.font='700 '+Math.round(S*0.55)+'px "IBM Plex Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',x+S*0.95,y-H-S*0.6);}
    const wait=Math.max(0,t-(b.t0||t));hitAdd(x-S/2,y-H-S,x+S*1.4,y,'Planned in '+z.name+': '+b.fl+'-floor building. '+(ap?'Neighbors appealed the permit, so it is held up in the courts':'Waiting on permits and hearings')+(wait?', '+wait+' month'+(wait>1?'s':'')+' so far':'')+'.');}});
  ctx.restore();}
function drawCampuses(ctx,M,sc){const C=M.campuses||[];if(!C.length)return;const zoomed=(MAPM.leaf?MAPM.leaf.getZoom()>=13:VIEW.k>=2.5)||GEOS().length<=30&&VIEW.k>=1.6;
  ctx.font='600 10px "IBM Plex Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
  for(const c of C){const d=COLLEGES[c.i],[x,y]=MAPM.proj([d.lon,d.lat]);const r=clampv(3+Math.sqrt(c.s/1000)*1.6,4,14)*Math.min(1.6,sc);
    const col=c.t==='research'?CAMPUS_C.research:c.t==='cc'?TOK['--mark']:TOK['--ink'];
    // a little temple: pediment, columns, base
    ctx.fillStyle=TOK['--surface'];ctx.globalAlpha=0.9;ctx.fillRect(x-r-1,y-r-1,2*r+2,2*r+2);ctx.globalAlpha=1;
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-r,y-r*0.35);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y-r*0.35);ctx.closePath();ctx.fill();
    for(let k=0;k<3;k++)ctx.fillRect(x-r*0.8+k*r*0.65,y-r*0.25,Math.max(1.2,r*0.22),r*0.95);ctx.fillRect(x-r,y+r*0.75,2*r,Math.max(1.5,r*0.22));
    const stu=Math.round(c.s/100)*100,txt=d.n+' · '+(c.t==='research'?'research university':c.t==='cc'?'community college':'college')+' · about '+stu.toLocaleString('en-US')+' students'+(c.t!=='cc'?', '+Math.round(c.dorm*100)+'% in dorms':'')+(c.enr?' · '+c.enr+' people from the simulation studying here':'');
    hitAdd(x-r-2,y-r-2,x+r+2,y+r+2,txt);
    if(zoomed&&(c.s>=5000||(MAPM.leaf?MAPM.leaf.getZoom()>=15:VIEW.k>=5)||GEOS().length<=30)&&(()=>{const w=ctx.measureText(d.n).width;return lblOk(x-w/2,y+r+3,x+w/2,y+r+15);})()){ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(d.n,x,y+r+3);ctx.fillStyle=col;ctx.fillText(d.n,x,y+r+3);}}}
// the symbol key folds away (closed on a phone); a viewer's own open or close sticks
let LGKEY=null;if(typeof document!=='undefined')document.addEventListener('click',e=>{const sm=e.target.closest&&e.target.closest('.lg-key>summary');if(sm){const d=sm.parentElement;setTimeout(()=>{LGKEY=d.open;},0);}});
function renderMapLegend(lo,hi){const m=MAPM.metric,mt=METRICS[m],f=mt.fmt;const el=$('maplegend');const tl=MAPM.extra?'':(LAYERS.transit?transitLegend():'');
  const fo=typeof msFeelOn==='function'?msFeelOn():null,fl=$('s-metric-l');if(fl)fl.textContent=fo?'Color the rest by':'Color by';
  const key=(fo?msPlaceName(fo):'')+(typeof msOffice==='function'&&msOffice()?msOffice().role:'')+m+lo.toFixed(2)+hi.toFixed(2)+(TOK.isDark?1:0)+tl+JSON.stringify(LAYERS)+(A.M.campuses||[]).length;if(el.dataset.key===key)return;el.dataset.key=key;
  const dv=DIVERGING[m];const grad='linear-gradient(90deg,'+(dv?[-1,-0.5,0,0.5,1].map(divCol):[0,0.17,0.33,0.5,0.67,0.83,1].map(rampCol)).join(',')+')';
  const realHomes=PLACES[place]&&PLACES[place].realHH?Math.round(PLACES[place].realHH/(A.M.nh0||A.M.nh)/10)*10:0;
  const sym=[];
  if(LAYERS.dots)sym.push('<span class="k"><b class="dot u"></b>Out of work</span><span class="k"><b class="dot e"></b>Working or retired</span>');
  if(LAYERS.firms)sym.push('<span class="k"><b class="sq"></b>Firm</span>');
  if(LAYERS.buildings)sym.push('<span class="k"><b class="bld"></b>New homes'+(realHomes?' (≈'+realHomes+' each)':'')+'</span><span class="k"><b class="crane"></b>Being built</span><span class="k"><b class="off"></b>Offices</span><span class="k"><b class="lab"></b>Labs</span>');
  if(LAYERS.buildings&&A.M.zones&&A.M.zones.some(z=>z.permits&&z.permits.length))sym.push('<span class="k"><b class="permit"></b>Waiting on permits</span><span class="k"><b class="permit ap"></b>Held up by an appeal</span>');
  if(LAYERS.colleges&&A.M.campuses&&A.M.campuses.length)sym.push('<span class="k"><b class="campus"></b>Colleges</span>');
  if(LAYERS.moves)sym.push('<span class="k"><b class="ln"></b>Priced out, moving</span>'+(typeof msOffice==='function'&&msOffice()&&msOffice().role==='hall'?'<span class="k"><b class="away"></b>Where priced-out families went, last three months</span>':''));
  if(LAYERS.owners)sym.push('<span class="k"><b class="own" style="background:'+OWN_COL.MassDOT+'"></b>State highway department (MassDOT)</span><span class="k"><b class="own" style="background:'+OWN_COL.DCR+'"></b>State parkways (DCR)</span><span class="k"><b class="own dash"></b>City streets</span><span class="k">Click a road to see whose it is</span>');
  el.innerHTML=(fo?'<div class="lg-scale"><b>'+esc(msPlaceName(fo)+': how people feel about you')+'</b><span>Colder</span><i style="background:linear-gradient(90deg,'+[-1,-0.5,0,0.5,1].map(divCol).join(',')+')"></i><span>Warmer</span></div>':'')+'<div class="lg-scale"><b>'+esc((fo?'Everywhere else: ':'')+mt.label)+'</b><span>'+(m==='moves'?'More leaving':m==='growth'?'Shrinking':esc(f(lo)))+'</span><i style="background:'+grad+'"></i><span>'+(m==='moves'?'More arriving':m==='growth'?'Growing':esc(f(hi)))+'</span></div>'+
    '<div class="lg-note">'+esc(mt.desc||'')+'</div>'+((sym.length||tl)?'<details class="lg-key"'+((LGKEY!==null?LGKEY:window.innerWidth>=761)?' open':'')+'><summary>Key: what the dots, buildings and lines mean</summary>'+(sym.length?'<div class="lg-sym">'+sym.join('')+'</div>':'')+(tl?'<div class="lg-sym">'+tl+'</div>':'')+'</details>':'');
  renderRank();}
// the places at the top and bottom on the chosen measure, as a readable list beside the map
function renderRank(){const el=$('maprank');if(!el||!MAPM.stats)return;const m=MAPM.metric,mt=METRICS[m],mn=mapMinN(),st=MAPM.stats.filter(s=>s.n>=mn&&(m!=='unemp'||!(s.lab<mn)));// a place with only a few simulated households (Longwood is mostly hospitals) swings wildly, so it isn't ranked
  const sorted=st.slice().sort((a,b)=>b[m]-a[m]),top=sorted.slice(0,5),bot=sorted.slice(-5).reverse();
  const row=s=>'<li><button class="linkish" data-zone="'+s.i+'">'+esc(s.name)+'</button><span>'+esc(mt.fmt(s[m]))+'</span></li>';
  const key=m+top.concat(bot).map(s=>s.i+':'+Math.round(s[m]*10)).join(',');if(el.dataset.key===key)return;el.dataset.key=key;
  el.innerHTML='<div><h3>Highest '+esc(mt.label.toLowerCase())+'</h3><ol>'+top.map(row).join('')+'</ol></div><div><h3>Lowest</h3><ol>'+bot.map(row).join('')+'</ol></div>';}
function zoneAt(e){const cv=$('map'),r=cv.getBoundingClientRect();return zoneAtXY(e.clientX-r.left,e.clientY-r.top);}
function zoneAtXY(x,y){const cv=$('map');const ctx=cv.getContext&&cv.getContext('2d');if(!ctx||!MAPM.paths)return-1;const dpr=cv.width/Math.max(1,MAPM.w);ctx.setTransform(dpr,0,0,dpr,0,0);
  for(let gi=0;gi<GEOS().length;gi++){if(ctx.isPointInPath(MAPM.paths[gi],x*dpr,y*dpr))return zoneIndexOfGeo(gi);}return-1;}
function hitAt(e){const cv=$('map'),r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const H=MAPM.hits||[];for(let i=H.length-1;i>=0;i--){const h=H[i];if(x>=h[0]&&x<=h[2]&&y>=h[1]&&y<=h[3])return h[4];}return null;}
function mapTip(e,zi){const tip=$('tip');const hit=hitAt(e);if(hit){tip.hidden=false;tip.textContent=hit;const w=tip.offsetWidth;tip.style.left=Math.min(window.innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY-36)+'px';return;}if(zi<0){tip.hidden=true;return;}const s=(MAPM.stats||zoneStats(A.M))[zi];tip.hidden=false;
  tip.textContent=s.name+' · '+METRICS.unemp.fmt(s.unemp)+' out of work · rent '+METRICS.rent.fmt(s.rent)+' · '+Math.round(s.burden)+'% burdened · '+Math.round(s.commute)+' min commute · median age '+Math.round(s.age)+(A.M.net==='gb'?' · '+s.n+' simulated household'+(s.n===1?'':'s'):'');
  const w=tip.offsetWidth;tip.style.left=Math.min(window.innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY-36)+'px';}
function zoneLines(M,zi){const N=netOf(M),id=M.zones[zi].id,ls=new Set();for(const[a,b,,l]of N.edges)if(a===id||b===id)ls.add(l);
  const rail=[...ls].filter(l=>{const L=N.lines[l];return L&&(L.kind==='rapid'||L.kind==='rail'||L.kind==='ferry');}).map(l=>lineName(M,l)),bus=[...ls].filter(l=>isBus(M,l));
  const key=bus.filter(l=>{const L=N.lines[l];return L.bus==='key'||L.bus==='sl'||l==='SL3';}),other=bus.length-key.length;
  const parts=[...new Set(rail)],sl=key.filter(l=>/^SL/.test(l)),kb=key.filter(l=>!/^SL/.test(l));if(sl.length)parts.push('Silver Line '+sl.join(', '));
  if(kb.length)parts.push((kb.length>1?'routes ':'route ')+kb.join(', ')+(other?' and '+other+' more bus routes':''));else if(other)parts.push(other+' bus route'+(other>1?'s':''));
  // the stations and piers in this place
  if(typeof TRANSIT_STATIONS!=='undefined'&&typeof zoneAtLL==='function'){const nm=[];for(const st of TRANSIT_STATIONS){if(nm.length>=8)break;const g=GEOS().find(x=>x.id===id);if(g&&g.polys.some(p=>inPoly(st.x,st.y,p))&&!nm.includes(st.n))nm.push(st.n);}if(nm.length)parts.push('stations: '+nm.join(', '));}
  const crowded=[...ls].filter(l=>(M.loads&&M.loads[l]||0)>0.95).map(l=>lineName(M,l)+' '+Math.round(M.loads[l]*100)+'% full');if(crowded.length)parts.push('crowded in the rush: '+crowded.join(', '));
  return parts.join('; ');}
function renderZoneCard(){const el=$('zone-card');const M=A.M;if(!M.zones||MAPM.sel<0){el.hidden=true;return;}el.hidden=false;const s=zoneStats(M)[MAPM.sel],z=M.zones[MAPM.sel],src=ZDATA()[MAPM.sel],gb=M.net==='gb'||M.net==='ma';
  const recent=M.hh.filter(h=>h.zone===MAPM.sel||M.moves.some(mv=>mv.h===h.uid&&mv.from===MAPM.sel)).flatMap(h=>h.story.filter(st=>/Moved|Priced/.test(st.txt)&&st.txt.includes(z.name)).map(st=>({t:st.t,txt:st.txt}))).sort((a,b)=>b.t-a.t).slice(0,4);
  el.innerHTML='<h2>'+esc(z.name)+'</h2><dl class="facts">'+(function(){const tl=M.transit?zoneLines(M,MAPM.sel):'';return tl?'<dt>Transit</dt><dd>'+esc(tl)+'</dd>':'';})()+'<dt>Households</dt><dd>'+s.n+' of '+s.units+' homes filled</dd><dt>Out of work</dt><dd>'+(gb?s.unempRaw.toFixed(0)+'% of '+s.lf+' simulated households in the labor force':s.unemp.toFixed(1)+'% of the labor force')+'</dd><dt>People</dt><dd>Median age '+Math.round(s.age)+' · '+s.ret+' retired or on disability · '+(s.growth>=0?'+':'')+Math.round(s.growth)+'% households since the start</dd><dt>Median income</dt><dd>'+withScale(()=>fmt$(s.income))+'/mo before tax</dd><dt>Typical rent</dt><dd>'+withScale(()=>fmt$(s.rent))+'/mo ('+(s.rentChg>=0?'+':'')+s.rentChg.toFixed(0)+'% since start)</dd><dt>Rent-burdened</dt><dd>'+Math.round(s.burden)+'% of market renters pay over 30%</dd><dt>Subsidized</dt><dd>'+s.sub+' households</dd><dt>Average commute</dt><dd>'+Math.round(s.commute)+' minutes each way</dd><dt>Get to work by transit</dt><dd>'+Math.round(s.transitRaw!==undefined?s.transitRaw:s.transit)+'% of workers'+(gb?' · '+Math.round(s.cars/Math.max(1,s.n)*100)+'% have a car':'')+'</dd>'+(s.flood>=1?'<dt>Flood risk</dt><dd>'+Math.round(s.flood)+'% of homes in a severe coastal storm'+(s.dmg?' · '+s.dmg+' homes under repair':'')+'</dd>':'')+(z.school!==undefined?'<dt>Schools</dt><dd>'+Math.round(s.school)+' out of 100 (modeled)</dd>':'')+(s.evicted?'<dt>Evictions</dt><dd>'+s.evicted+' since the start</dd>':'')+(z.levy!==undefined?'<dt>Town services</dt><dd>'+Math.round(s.svc)+'% of what the town could pay for at the start'+(s.svc<92?', after cuts':'')+'</dd>':'')+(s.pipe||s.permits||(z.blds&&z.blds.length)?'<dt>New buildings</dt><dd>'+(z.blds?z.blds.length:0)+' finished'+(s.pipe?', '+s.pipe+' under construction':'')+(s.permits?', '+s.permits+' waiting on permits'+(s.appealed?' ('+s.appealed+' appealed by neighbors)':''):'')+'</dd>':'')+(byRight(M,z,A.P||{})?'<dt>Zoning</dt><dd>Apartments allowed by right: quick reviews, rarely appealed</dd>':'')+(z.ws0>=3?'<dt>Offices and labs</dt><dd>'+Math.round((z.wvac||0)*100)+'% empty'+((z.wblds||[]).length?' · '+z.wblds.length+' new building'+(z.wblds.length===1?'':'s'):'')+((z.wpipe||[]).length?' · '+z.wpipe.length+' going up':'')+'</dd>':'')+(()=>{const cs=(M.campuses||[]).filter(c=>c.zone===MAPM.sel);return cs.length?'<dt>Colleges</dt><dd>'+cs.map(c=>esc(COLLEGES[c.i].n)).join(', ')+'</dd>':'';})()+'<dt>Jobs within 45 min</dt><dd>'+Math.round(s.reach)+'% of the '+(gb?'region’s jobs'+' (by car or transit)':'map’s jobs')+'</dd><dt>Jobs here</dt><dd>'+s.jobs+' at '+s.firms+' firm'+(s.firms===1?'':'s')+(s.jobs?': '+s.sec.map((v,k)=>[v,k]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>esc(SECTORS[x[1]].name.split(/[,:]/)[0].toLowerCase())+' '+Math.round(x[0]/s.jobs*100)+'%').join(', '):'')+'</dd><dt>Moves</dt><dd>'+s.movedIn+' in · '+s.movedOut+' out · '+s.displaced+' priced out</dd></dl>'+
    (gb?'<p class="note"><b style="color:var(--ink)">'+esc(CATNAME[src.cat]||'Boston')+'</b>'+(src.id==='boston'?' · Boston isn’t covered by the MBTA Communities law':' under the MBTA Communities law · zoning '+esc(src.mbta==='compliant'?'compliant':src.mbta==='noncompliant'?'not compliant':src.mbta==='interim'?'interim compliance':(src.mbta||'status unknown')))+(s.added?' · '+s.added+' new multifamily buildings in the simulation':'')+'</p>':'')+
    '<p class="note"><b style="color:var(--ink)">Real starting point:</b> median household income $'+src.median.toLocaleString('en-US')+' a year'+(gb&&src.src==='est'?' (estimated from home values)':'')+', '+Math.round(src.renter*100)+'% renters, '+src.hh.toLocaleString('en-US')+' households'+(gb?', '+src.jobsN.toLocaleString('en-US')+' jobs, '+Math.round(src.burden0)+'% of renters cost-burdened':'')+'.</p>'+
    (recent.length?'<ol class="timeline">'+recent.map(r=>'<li><time>'+when(r.t)+'</time><span>'+esc(r.txt)+'</span></li>').join('')+'</ol>':'')+(function(){const G=typeof govDescribe==='function'?govDescribe(z.id):null;if(!G)return'';const H=M.hall;
      const F=typeof MA_FIN!=='undefined'?MA_FIN[z.id]:null,V=typeof MA_VOTES!=='undefined'?MA_VOTES[z.id]:null,L=typeof MA_LEVY!=='undefined'?MA_LEVY[z.id]:null;
      return(L?'<p class="note"><b style="color:var(--ink)">Property tax (DLS, FY'+L.fy+'):</b> levy '+fmtM(L.levy)+' against a limit of '+fmtM(L.limit)+' ('+L.excess.toFixed(1)+'% unused) · '+L.pct.toFixed(2)+'% of $'+L.value.toFixed(1)+' billion of assessed value'+(L.levy10?' · '+fmtM(L.levy10)+' ten years earlier':'')+'.</p>'+(typeof levyMeter==='function'?levyMeter({levy:L.levy,limit:L.limit,ceiling:L.ceiling}):''):'')+(F?'<p class="note"><b style="color:var(--ink)">Schools (DESE, FY2026):</b> '+F.enr.toLocaleString('en-US')+' students · Chapter 70 aid $'+F.ch70.toFixed(1)+'M · required school spending $'+F.nss.toFixed(1)+'M, of which the town raises $'+F.req.toFixed(1)+'M.</p>':'')+(V&&V.n?'<p class="note"><b style="color:var(--ink)">Prop 2½ votes (DLS):</b> '+V.n+' debt-exclusion votes since 1988, '+Math.round(V.yes/V.n*100)+'% passed'+(V.last?', last in '+V.last:'')+'.</p>':'')+'<p class="note"><b style="color:var(--ink)">'+esc(G.kind)+' · '+esc(G.form)+'</b>: '+esc(G.exec)+'; '+esc(G.board)+(G.leg?'; '+esc(G.leg):'')+'. '+esc(G.county)+'</p>'+(H&&H.z===MAPM.sel?'<p class="note"><b style="color:var(--accent)">You run '+esc(z.name)+'.</b></p>':'');})()+
    '<div class="row">'+(typeof hallCanRun==='function'&&hallCanRun(M,MAPM.sel)?'<button class="primary" data-hall-run="'+MAPM.sel+'">Run this '+(MA_GOV[z.id].city?'city':'town')+'</button>':'')+'<button data-zone-close="1">Close</button></div>';}

// zoom and pan for the stand-alone map (the site uses Leaflet instead)
function setupZoom(){if(typeof L!=='undefined')return;const cv=$('map');const box=document.createElement('div');box.className='mapbox';cv.parentNode.insertBefore(box,cv);box.appendChild(cv);
  const zc=document.createElement('div');zc.className='zoomctl';zc.innerHTML='<button type="button" data-z="in" aria-label="Zoom in">+</button><button type="button" data-z="out" aria-label="Zoom out">−</button><button type="button" data-z="reset" aria-label="Reset view">⟲</button>';box.appendChild(zc);
  const zoomAt=(f,cx,cy)=>{const k=Math.max(1,Math.min(14,VIEW.k*f));f=k/VIEW.k;VIEW.x=cx-(cx-VIEW.x)*f;VIEW.y=cy-(cy-VIEW.y)*f;VIEW.k=k;if(k===1){VIEW.x=0;VIEW.y=0;}MAPM.viewKey=null;};
  zc.addEventListener('click',e=>{const b=e.target.closest('[data-z]');if(!b)return;const z=b.dataset.z;if(z==='reset'){VIEW.k=1;VIEW.x=0;VIEW.y=0;MAPM.viewKey=null;}else zoomAt(z==='in'?1.8:1/1.8,MAPM.w/2,MAPM.h/2);});
  let drag=null;cv.addEventListener('pointerdown',e=>{if(VIEW.k<=1)return;drag={x:e.clientX,y:e.clientY,vx:VIEW.x,vy:VIEW.y,moved:false};});
  window.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;if(drag.moved){VIEW.x=drag.vx+dx;VIEW.y=drag.vy+dy;MAPM.viewKey=null;}});
  window.addEventListener('pointerup',()=>{if(drag&&drag.moved){MAPM.dragged=true;setTimeout(()=>MAPM.dragged=false,0);}drag=null;});
  cv.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(e.deltaY<0?1.25:0.8,e.clientX-r.left,e.clientY-r.top);},{passive:false});
  cv.addEventListener('dblclick',e=>{const r=cv.getBoundingClientRect();zoomAt(2,e.clientX-r.left,e.clientY-r.top);});
  MAPM.zoomBox=box;MAPM.zoomCtl=zc;}
function syncMapPlace(){buildGeoToZone();const gb=A.M.net==='gb'||A.M.net==='ma';$('map-title').textContent=A.M.net==='ma'?'Massachusetts':gb?'Greater Boston':'Chelsea and its neighbors';const pl=PLACES[place];if(pl&&pl.realHH){const v=pl.realHH/A.M.nh;document.querySelectorAll('.dotscale').forEach(e=>e.textContent=String(Math.round(v/10)*10));}document.querySelectorAll('.zoomhint').forEach(e=>e.hidden=!MAPM.zoomBox);
  if(MAPM.zoomBox){MAPM.zoomBox.classList.toggle('gb',gb);MAPM.zoomBox.classList.toggle('ma',A.M.net==='ma');MAPM.zoomCtl.hidden=false;}
  if(MAPM.lastNet!==A.M.net){MAPM.lastNet=A.M.net;VIEW.k=1;VIEW.x=0;VIEW.y=0;MAPM.viewKey=null;MAPM.sel=-1;}}
