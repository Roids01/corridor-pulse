// ===== Corridor map =====
function GEOS(){return A&&A.M&&A.M.net==='gb'&&typeof GEO_GB!=='undefined'?GEO_GB:GEO;}
function ZDATA(){return A&&A.M&&A.M.net==='gb'?GB_ZONES:CORRIDOR;}
const CATNAME={rapid:'Rapid transit community',rail:'Commuter rail community',adjacent:'Adjacent community',small:'Adjacent small town'};
const VIEW={k:1,x:0,y:0};
const MAPM={metric:'unemp',sel:-1,hover:-1,dots:null,firmPts:null,proj:null,paths:null,seenMoves:0,trails:[],w:0,h:0,dprw:0,leaf:null,viewKey:null,extra:null};
const METRICS={
  unemp:{label:'Unemployment',fmt:v=>v.toFixed(1)+'%'},
  income:{label:'Income',fmt:v=>withScale(()=>fmt$(v))+'/mo'},
  rent:{label:'Rent',fmt:v=>withScale(()=>fmt$(v))+'/mo'},
  burden:{label:'Rent burden',fmt:v=>Math.round(v)+'%'},
  moves:{label:'Moving',fmt:v=>(v>0?'+':'')+Math.round(v)},
  commute:{label:'Commute',fmt:v=>Math.round(v)+' min'},
  transit:{label:'Transit riders',fmt:v=>Math.round(v)+'%'},
  flood:{label:'Flood risk',fmt:v=>Math.round(v)+'%'},
  svc:{label:'Town services',fmt:v=>Math.round(v)+'%'},
  age:{label:'Median age',fmt:v=>Math.round(v)},
  built:{label:'New homes',fmt:v=>'+'+Math.round(v)+'%'},
  growth:{label:'Population change',fmt:v=>(v>0?'+':'')+Math.round(v)+'%'}};
const TCOL={ferry:'#008EAA',Blue:'#003DA5','Green-E':'#00843D','111':'#FFC72C',SL3:'#7C878E',Red:'#DA291C',Orange:'#ED8B00',Green:'#00843D',Mattapan:'#DA291C',bus:'#FFC72C',CR:'#80276C'};
function lineState(M,l){const tr=M.transit;if(!tr)return null;const s=tr.status[l];if(s===undefined||s===1)return null;return{shuttle:s>=2,none:s===0,months:tr.out[l]||0};}
function stateText(st){return st.none?'no service':st.shuttle?'shuttle buses':'delays';}
function anyCR(M){const tr=M.transit;if(!tr)return null;for(const l in tr.status)if(/^CR-/.test(l)){const st=lineState(M,l);if(st)return st;}return null;}
function zoneStats(M){const Z=M.zones;if(!Z)return[];const c=MAPM.sc;if(c&&c.M===M&&c.t===M.t&&c.mv===M.moves.length)return c.v;const v=shrink(zoneStats0(M),M);MAPM.sc={M,t:M.t,mv:M.moves.length,v};return v;}
function zoneStats0(M){const Z=M.zones,n=Z.length;
  const A0=Z.map(()=>({ret:0,age:[],n:0,un:0,inc:[],rs:0,rsB:0,renters:0,sub:0,emp:0,com:0,tr:0,cars:0,jobs:0,firms:0,sec:SECTORS.map(()=>0)}));
  for(const h of M.hh){const a=A0[h.zone];if(!a)continue;a.n++;a.age.push(h.age||40);a.inc.push(h.gross||0);if(h.car)a.cars++;
    if(h.renter){a.renters++;if(h.sub)a.sub++;else{a.rs++;if(h.burden>0.3)a.rsB++;}}
    if(h.ret)a.ret++;else if(h.emp===null)a.un++;else{a.emp++;a.com+=commute_(M,h);if(h.rides||(!M.ttc&&h.firm&&h.firm.zone!==h.zone))a.tr++;}}
  let all=0;for(const f of M.firms){if(f.zone<0||!A0[f.zone])continue;const a=A0[f.zone];a.jobs+=f.workers.length;a.firms++;a.sec[f.sec||0]+=f.workers.length;all+=f.workers.length;}
  return Z.map((z,i)=>{const a=A0[i];a.inc.sort((x,y)=>x-y);let reach=0;if(M.tt)for(let j=0;j<n;j++){if(!A0[j].jobs)continue;const t=M.ttc?Math.min(M.tt[i][j],M.ttc[i][j]):M.tt[i][j];if(t<=45)reach+=A0[j].jobs;}
    a.age.sort((x,y)=>x-y);return{i,name:z.name,n:a.n,lf:a.n-a.ret,ret:a.ret,age:a.age[Math.floor(a.age.length/2)]||0,growth:z.n0?(a.n/z.n0-1)*100:0,units:z.units,unemp:a.n-a.ret?a.un/(a.n-a.ret)*100:0,income:a.inc[Math.floor(a.inc.length/2)]||0,rent:z.rentU,rentChg:(z.rentU/z.rent0-1)*100,
      burden:a.rs?a.rsB/a.rs*100:0,renters:a.renters,sub:a.sub,jobs:a.jobs,firms:a.firms,sec:a.sec,
      moves:z.movedIn-z.movedOut,movedIn:z.movedIn,movedOut:z.movedOut,displaced:z.displacedOut,vacancy:(z.vacancy||0)*100,commute:a.emp?a.com/a.emp:0,reach:all?reach/all*100:0,
      transit:a.emp?a.tr/a.emp*100:0,emp:a.emp,cars:a.cars,added:z.added||0,rs:a.rs,flood:typeof floodShare==='function'?floodShare(M,z)*100:0,svc:(z.svc===undefined?1:z.svc)*100,
      pipe:(z.pipe||[]).length,built:z.n0?(z.added||0)/z.n0*100:0,dmg:(z.dmg||[]).reduce((x,d)=>x+d.n,0)};});}
// with ~180 towns, small towns hold only a few simulated households; blend their rates toward the regional rate so one person doesn't paint a town red
function shrink(st,M){if(st.length<=30)return st;const k=10;{let num=0,den=0;for(const x of st){num+=x.age*x.n;den+=x.n;}const g=den?num/den:40;for(const x of st){x.ageRaw=x.age;x.age=(x.age*x.n+g*k)/(x.n+k);}}for(const key of ['unemp','burden','transit']){const wkey=key==='unemp'?'lf':key==='burden'?'rs':'emp';let num=0,den=0;for(const s of st){num+=s[key]*s[wkey];den+=s[wkey];}const g=den?num/den:0;for(const s of st){s[key+'Raw']=s[key];s[key]=(s[key]*s[wkey]+g*k)/(s[wkey]+k);}}return st;}
function commute_(M,h){return typeof commute==='function'?Math.min(120,commute(M,h)):0;}
function projector(W,H){const pts=[];for(const z of GEOS())for(const p of z.polys)for(const q of p)pts.push(q);
  const lat0=42.36,k0=Math.cos(lat0*Math.PI/180);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[lo,la]of pts){const x=lo*k0,y=-la;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const pad=18,s=Math.min((W-2*pad)/(x1-x0),(H-2*pad)/(y1-y0)),ox=(W-(x1-x0)*s)/2,oy=(H-(y1-y0)*s)/2;
  return([lo,la])=>[ox+(lo*k0-x0)*s,oy+(-la-y0)*s];}
function inPoly(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
function zoneIndexOfGeo(gi){return A.M.zones?A.M.zones.findIndex(z=>z.id===GEOS()[gi].id):-1;}
function randomIn(zi,seed){const g=GEOS().find(x=>x.id===A.M.zones[zi].id);if(!g)return[0,0];const polys=g.polys;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of polys)for(const[x,y]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  let s=seed>>>0||1;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  for(let k=0;k<400;k++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(polys.some(p=>inPoly(x,y,p)))return[x,y];}return[(x0+x1)/2,(y0+y1)/2];}
function layoutMap(){const cv=$('map');const r=cv.getBoundingClientRect();if(!r.width)return false;
  let key=r.width+'x'+r.height+':'+VIEW.k.toFixed(3)+','+VIEW.x.toFixed(1)+','+VIEW.y.toFixed(1)+':'+GEOS().length;if(MAPM.leaf){const c=MAPM.leaf.getCenter();key+=':'+MAPM.leaf.getZoom()+':'+c.lat.toFixed(6)+','+c.lng.toFixed(6);}
  if(key===MAPM.viewKey&&MAPM.paths)return true;MAPM.viewKey=key;
  MAPM.w=r.width;MAPM.h=r.height;
  if(MAPM.leaf){const L0=MAPM.leaf;MAPM.proj=([lo,la])=>{const p=L0.latLngToContainerPoint([la,lo]);return[p.x,p.y];};}else{const base=projector(r.width,r.height);MAPM.proj=q=>{const p=base(q);return[p[0]*VIEW.k+VIEW.x,p[1]*VIEW.k+VIEW.y];};}
  MAPM.paths=GEOS().map(z=>{const p=new Path2D();for(const poly of z.polys){poly.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();}return p;});
  MAPM.bw=GEOS().map(z=>{let x0=1e9,x1=-1e9;for(const poly of z.polys)for(const q of poly){const x=MAPM.proj(q)[0];x0=Math.min(x0,x);x1=Math.max(x1,x);}return x1-x0;});
  MAPM.cent=GEOS().map(z=>{let best=null,ba=0;for(const poly of z.polys){const P=poly.map(MAPM.proj);let a=0,cx=0,cy=0;for(let i=0,j=P.length-1;i<P.length;j=i++){const f=P[j][0]*P[i][1]-P[i][0]*P[j][1];a+=f;cx+=(P[j][0]+P[i][0])*f;cy+=(P[j][1]+P[i][1])*f;}a/=2;if(Math.abs(a)>ba){ba=Math.abs(a);best=[cx/(6*a),cy/(6*a)];}}return best||[0,0];});
  return true;}
function dotFor(h){let d=MAPM.dots.get(h.uid);if(!d||d.zone!==h.zone){d={zone:h.zone,p:randomIn(h.zone,h.uid*7919+h.zone*31+1)};MAPM.dots.set(h.uid,d);}return d;}
function placeDots(){const M=A.M;MAPM.dots=new Map();MAPM.dotsFor=M;for(const h of M.hh)dotFor(h);MAPM.firmPts={};MAPM.seenMoves=M.moves.length?M.moves[M.moves.length-1].t:0;MAPM.trails=[];}
function rampCol(t){const dark=TOK.isDark;const a=dark?[26,46,40]:[230,242,236],b=dark?[120,214,180]:[15,90,69];t=Math.max(0,Math.min(1,t));return'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';}
function metricRange(stats,m){const v=stats.map(s=>s[m]);if(m==='moves'){const a=Math.max(1,...v.map(Math.abs));return[-a,a];}let lo=Math.min(...v),hi=Math.max(...v);if(m==='unemp'||m==='burden'||m==='transit'||m==='flood'||m==='built')lo=0;if(m==='growth'){const a=Math.max(1,...v.map(Math.abs));return[-a,a];}if(hi-lo<1e-9)hi=lo+1;return[lo,hi];}
function drawMap(now){const card=$('mapcard');if(card.hidden||!A.M.zones)return;if(!layoutMap())return;const cv=$('map');const dpr=Math.min(2,window.devicePixelRatio||1);
  if(cv.width!==Math.round(MAPM.w*dpr)){cv.width=Math.round(MAPM.w*dpr);cv.height=Math.round(MAPM.h*dpr);}
  const ctx=cv.getContext&&cv.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,MAPM.w,MAPM.h);
  const M=A.M;if(!MAPM.dots||MAPM.dotsFor!==M)placeDots();
  // new moves become trails
  for(const mv of M.moves){if(mv.t>MAPM.seenMoves){const old=MAPM.dots.get(mv.h);if(!old)continue;const from=old.p,to=randomIn(mv.to,mv.h*104729+mv.t);MAPM.dots.set(mv.h,{zone:mv.to,p:to});MAPM.trails.push({a:from,b:to,t0:now,displaced:mv.displaced});}}
  if(M.moves.length)MAPM.seenMoves=Math.max(MAPM.seenMoves,M.moves[M.moves.length-1].t);
  if(MAPM.dots.size>M.hh.length*1.5){const live=new Set(M.hh.map(h=>h.uid));for(const k of MAPM.dots.keys())if(!live.has(k))MAPM.dots.delete(k);}
  const stats=zoneStats(M),m=MAPM.metric,[lo,hi]=metricRange(stats,m);MAPM.stats=stats;
  GEOS().forEach((g,gi)=>{const zi=zoneIndexOfGeo(gi);const s=stats[zi];let col;
    if(m==='moves'||m==='growth'){const t=s[m]/hi;col=t>=0?rampCol(0.15+0.85*t):(TOK.isDark?'rgb('+[Math.round(26+90*-t),Math.round(46+20*-t),Math.round(40+20*-t)].join(',')+')':'rgb('+[Math.round(230-40*-t),Math.round(236-110*-t),Math.round(232-110*-t)].join(',')+')');}
    else col=rampCol(0.1+0.9*(s[m]-lo)/(hi-lo));
    ctx.fillStyle=col;ctx.globalAlpha=MAPM.leaf&&MAPM.streets!==false?0.55:1;ctx.fill(MAPM.paths[gi]);ctx.globalAlpha=1;ctx.strokeStyle=MAPM.leaf?TOK['--ink']:TOK['--surface'];ctx.lineWidth=MAPM.leaf?1:1.5;ctx.globalAlpha=MAPM.leaf?0.45:1;ctx.stroke(MAPM.paths[gi]);ctx.globalAlpha=1;});
  if(MAPM.extra&&MAPM.extra.under)MAPM.extra.under(ctx,now);else drawSchematic(ctx,M);
  if(MAPM.sel>=0||MAPM.hover>=0){for(const zi of [MAPM.hover,MAPM.sel]){if(zi<0)continue;const gi=GEOS().findIndex(g=>g.id===M.zones[zi].id);ctx.strokeStyle=TOK['--ink'];ctx.lineWidth=zi===MAPM.sel?2.5:1.5;ctx.stroke(MAPM.paths[gi]);}}
  // firms
  ctx.fillStyle=TOK['--ink'];ctx.globalAlpha=0.7;
  for(const f of M.firms){if(f.zone<0)continue;let g=MAPM.firmPts[f.id];if(!g)g=MAPM.firmPts[f.id]=randomIn(f.zone,f.id*2654435761+3);const p=MAPM.proj(g);const s=2+Math.min(7,Math.sqrt(f.workers.length));ctx.fillRect(p[0]-s/2,p[1]-s/2,s,s);}
  ctx.globalAlpha=1;
  // households
  const dz=MAPM.leaf?Math.max(GEOS().length>30?0.7:1,Math.min(2.2,(MAPM.leaf.getZoom()-12)*0.5+1)):(GEOS().length>30?0.8:1);
  for(let i=0;i<M.hh.length;i++){const h=M.hh[i],[x,y]=MAPM.proj(dotFor(h).p);if(h.emp===null&&!h.ret){ctx.fillStyle=TOK['--red'];ctx.beginPath();ctx.arc(x,y,2.1*dz,0,7);ctx.fill();}else{ctx.fillStyle=TOK['--ink'];ctx.globalAlpha=MAPM.leaf?0.45:0.28;ctx.fillRect(x-0.9*dz,y-0.9*dz,1.8*dz,1.8*dz);ctx.globalAlpha=1;}}
  // trails
  MAPM.trails=MAPM.trails.filter(tr=>now-tr.t0<2600);
  for(const tr of MAPM.trails){const k=(now-tr.t0)/2600;const[ax,ay]=MAPM.proj(tr.a),[bx,by]=MAPM.proj(tr.b);const mx=(ax+bx)/2,my=(ay+by)/2-Math.hypot(bx-ax,by-ay)*0.25;
    ctx.strokeStyle=tr.displaced?TOK['--red']:TOK['--mark'];ctx.globalAlpha=(1-k)*(GEOS().length>30?0.45:0.9);ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(mx,my,bx,by);ctx.stroke();
    const e=Math.min(1,k*1.6),px=(1-e)*(1-e)*ax+2*(1-e)*e*mx+e*e*bx,py=(1-e)*(1-e)*ay+2*(1-e)*e*my+e*e*by;ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(px,py,2.6,0,7);ctx.fill();ctx.globalAlpha=1;}
  drawBuildings(ctx,M,now);
  // labels
  ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const many=GEOS().length>30;if(many)ctx.font='600 10px "IBM Plex Sans", sans-serif';
  GEOS().forEach((g,gi)=>{const zi=zoneIndexOfGeo(gi);if(M.zones[zi].id==='longwood'&&MAPM.w<520)return;const[cx,cy]=MAPM.cent[gi];const name=M.zones[zi].name;
    if(many&&zi!==MAPM.sel&&zi!==MAPM.hover&&(MAPM.bw[gi]||0)<ctx.measureText(name).width*1.15)return;
    ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.globalAlpha=.85;ctx.strokeText(name,cx,cy);ctx.globalAlpha=1;ctx.fillStyle=TOK['--ink'];ctx.fillText(name,cx,cy);});
  if(MAPM.extra&&MAPM.extra.over)MAPM.extra.over(ctx,now);
  renderMapLegend(lo,hi);}
// schematic transit lines between neighbourhood centres (used when there is no street map)
function drawRailGB(ctx,M){if(typeof RAIL_GB==='undefined')return;ctx.lineCap='round';ctx.lineJoin='round';
  for(const pass of [0,1])for(const r of RAIL_GB){const cr=/^CR-/.test(r.ls[0]);if((pass===0)!==cr)continue;let st=null;for(const l of r.ls){st=st||lineState(M,l);}
    ctx.strokeStyle=st?TOK['--red']:cr?TCOL.CR:(TCOL[r.ls[0]]||'#888');ctx.globalAlpha=st?0.95:cr?0.7:0.9;ctx.lineWidth=cr?1.6:2.6;ctx.setLineDash(st?[5,4]:[]);
    ctx.beginPath();r.pts.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
  ctx.setLineDash([]);ctx.globalAlpha=1;}
function drawFerries(ctx,M){const N=netOf(M);if(!N.lines.ferry)return;const st=lineState(M,'ferry');const G=GEOS();ctx.save();ctx.setLineDash([2,5]);ctx.lineCap='round';ctx.lineWidth=2.2;ctx.strokeStyle=st?TOK['--red']:TCOL.ferry;ctx.globalAlpha=0.9;
  for(const[a,b,,l]of N.edges){if(l!=='ferry')continue;const ia=G.findIndex(g=>g.id===a),ib=G.findIndex(g=>g.id===b);if(ia<0||ib<0)continue;const p=MAPM.cent[ia],q=MAPM.cent[ib];const mx=(p[0]+q[0])/2+(q[1]-p[1])*0.12,my=(p[1]+q[1])/2-(q[0]-p[0])*0.12;
    ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.quadraticCurveTo(mx,my,q[0],q[1]);ctx.stroke();}ctx.restore();}
function drawSchematic(ctx,M){drawFerries(ctx,M);if(M.net==='gb'){drawRailGB(ctx,M);return;}if(typeof EDGES==='undefined'||!M.transit)return;const ci=id=>{const gi=GEOS().findIndex(g=>g.id===id);return gi<0?null:MAPM.cent[gi];};
  ctx.lineCap='round';for(const[a,b,,l]of EDGES){if(!TCOL[l])continue;const p=ci(a),q=ci(b);if(!p||!q)continue;const st=lineState(M,l);
    const off=l==='SL3'?4:l==='111'?-4:0;const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy)||1,nx=-dy/len*off,ny=dx/len*off;
    ctx.globalAlpha=st?0.95:0.8;ctx.lineWidth=l==='Blue'||l==='Green-E'?4:3;ctx.strokeStyle=st?TOK['--red']:TCOL[l];ctx.setLineDash(st?[6,5]:[]);
    ctx.beginPath();ctx.moveTo(p[0]+nx,p[1]+ny);ctx.lineTo(q[0]+nx,q[1]+ny);ctx.stroke();}
  ctx.setLineDash([]);ctx.globalAlpha=1;}
function transitLegend(){const M=A.M;if(!M.transit)return'';const gb=M.net==='gb';const items=(gb?['Red','Orange','Blue','Green','SL3','CR','bus','ferry']:['Blue','Green-E','111','SL3','ferry']).map(l=>[l,l==='CR'?anyCR(M):lineState(M,l),l==='CR'?'Commuter rail':lineName(M,l)]);
  return items.map(([l,st,nm])=>'<span class="k"><b class="tl" style="background:'+(st?'var(--red)':TCOL[l])+'"></b>'+esc(nm)+(st?' · '+stateText(st)+(st.months?', '+st.months+' mo left':''):'')+'</span>').join('');}
// ---- new buildings: a crane and a rising frame while under construction, then a finished building ----
function bldPos(zi,id){const k=zi+':'+id;let p=MAPM.bpos&&MAPM.bpos.get(k);if(!p){if(!MAPM.bpos)MAPM.bpos=new Map();p=randomIn(zi,id*2654435761+zi*97+5);MAPM.bpos.set(k,p);}return p;}
function bldScale(){const base=GEOS().length>30?0.75:1;if(MAPM.leaf)return clampv(base*(0.7+(MAPM.leaf.getZoom()-11)*0.45),0.6,2.6);return clampv(base*Math.sqrt(VIEW.k),0.7,2.8);}
function drawBuildings(ctx,M,now){if(!M.zones)return;const sc=bldScale(),S=6.5*sc,H=S*1.6,tNow=M.t;const seen=MAPM.bseen||(MAPM.bseen=new Map());
  const ink=TOK['--ink'],mark=TOK['--mark'],acc=TOK['--accent'],surf=TOK['--surface'];ctx.save();ctx.lineJoin='miter';
  M.zones.forEach((z,zi)=>{
    for(const b of z.blds||[]){const[x,y]=MAPM.proj(bldPos(zi,b.id)),age=tNow-b.t;
      if(!seen.has(b.id))seen.set(b.id,age<=1?now:0);const t0=seen.get(b.id);
      if(t0&&now-t0<2600){const k=(now-t0)/2600;ctx.strokeStyle=acc;ctx.globalAlpha=(1-k)*0.9;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-H/2,S*(1+3*k),0,7);ctx.stroke();ctx.globalAlpha=1;}
      ctx.fillStyle=ink;ctx.globalAlpha=age<12?0.85:0.6;ctx.fillRect(x-S/2,y-H,S,H);ctx.globalAlpha=1;
      if(S>=8){ctx.fillStyle=surf;ctx.globalAlpha=0.8;const w=Math.max(1,S*0.16);for(let r=1;r<4;r++)for(let c=0;c<2;c++)ctx.fillRect(x-S/2+S*(0.22+c*0.4),y-H+H*r/4.2,w,w);ctx.globalAlpha=1;}
      if(age<12){ctx.strokeStyle=acc;ctx.lineWidth=1.5;ctx.strokeRect(x-S/2-1.5,y-H-1.5,S+3,H+3);}}
    for(const b of z.pipe||[]){if(typeof b!=='object')continue;const[x,y]=MAPM.proj(bldPos(zi,b.id)),p=clampv(1-b.m/BUILD_MONTHS,0.05,1);
      ctx.strokeStyle=ink;ctx.globalAlpha=0.35;ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.strokeRect(x-S/2,y-H,S,H);ctx.setLineDash([]);ctx.globalAlpha=1;
      ctx.fillStyle=mark;ctx.globalAlpha=0.55;ctx.fillRect(x-S/2,y-H*p,S,H*p);ctx.globalAlpha=1;
      ctx.strokeStyle=mark;ctx.lineWidth=Math.max(1.2,sc*0.9);const mx=x+S/2+S*0.35,top=y-H*1.35;
      ctx.beginPath();ctx.moveTo(mx,y);ctx.lineTo(mx,top);ctx.moveTo(mx+S*0.4,top);ctx.lineTo(mx-S*1.3,top);ctx.stroke();
      const hook=mx-S*0.9,sway=Math.sin(now/700+b.id)*S*0.08,drop=top+H*(0.35+0.25*Math.sin(now/1100+b.id*1.7));ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(hook,top);ctx.lineTo(hook+sway,drop);ctx.stroke();
      ctx.fillStyle=mark;ctx.fillRect(hook+sway-1.5,drop,3,3);}});
  ctx.restore();}
function renderMapLegend(lo,hi){const m=MAPM.metric,f=METRICS[m].fmt;const el=$('maplegend');const tl=MAPM.extra?'':transitLegend();const key=m+lo.toFixed(2)+hi.toFixed(2)+(TOK.isDark?1:0)+tl;if(el.dataset.key===key)return;el.dataset.key=key;
  const dv=m==='moves'||m==='growth';const stops=[0,.25,.5,.75,1].map(t=>dv?(t<0.5?'':rampCol(0.15+0.85*(t-0.5)*2)):rampCol(0.1+0.9*t));
  const grad=dv?'linear-gradient(90deg,'+(TOK.isDark?'rgb(116,66,60)':'rgb(190,126,122)')+','+(TOK.isDark?'rgb(26,46,40)':'rgb(230,236,232)')+','+rampCol(1)+')':'linear-gradient(90deg,'+stops.join(',')+')';
  el.innerHTML='<span>'+(m==='moves'?'More leaving':m==='growth'?'Shrinking':esc(f(lo)))+'</span><i style="background:'+grad+'"></i><span>'+(m==='moves'?'More arriving':m==='growth'?'Growing':esc(f(hi)))+'</span>'+
   '<span class="k"><b class="crane"></b>Being built</span><span class="k"><b class="bld"></b>New building'+(PLACES[place]&&PLACES[place].realHH?', about '+Math.round(PLACES[place].realHH/(A.M.nh0||A.M.nh)/10)*10+' homes':'')+'</span><span class="k"><b class="dot u"></b>Out of work</span><span class="k"><b class="dot e"></b>Working</span><span class="k"><b class="sq"></b>Firm</span><span class="k"><b class="ln"></b>Priced out, moving</span>'+tl;}
function zoneAt(e){const cv=$('map'),r=cv.getBoundingClientRect();return zoneAtXY(e.clientX-r.left,e.clientY-r.top);}
function zoneAtXY(x,y){const cv=$('map');const ctx=cv.getContext&&cv.getContext('2d');if(!ctx||!MAPM.paths)return-1;const dpr=cv.width/Math.max(1,MAPM.w);ctx.setTransform(dpr,0,0,dpr,0,0);
  for(let gi=0;gi<GEOS().length;gi++){if(ctx.isPointInPath(MAPM.paths[gi],x*dpr,y*dpr))return zoneIndexOfGeo(gi);}return-1;}
function mapTip(e,zi){const tip=$('tip');if(zi<0){tip.hidden=true;return;}const s=(MAPM.stats||zoneStats(A.M))[zi];tip.hidden=false;
  tip.textContent=s.name+' · '+METRICS.unemp.fmt(s.unemp)+' out of work · rent '+METRICS.rent.fmt(s.rent)+' · '+Math.round(s.burden)+'% burdened · '+Math.round(s.commute)+' min commute · median age '+Math.round(s.age)+(A.M.net==='gb'?' · '+s.n+' simulated household'+(s.n===1?'':'s'):'');
  const w=tip.offsetWidth;tip.style.left=Math.min(window.innerWidth-w-8,e.clientX+12)+'px';tip.style.top=(e.clientY-36)+'px';}
function renderZoneCard(){const el=$('zone-card');const M=A.M;if(!M.zones||MAPM.sel<0){el.hidden=true;return;}el.hidden=false;const s=zoneStats(M)[MAPM.sel],z=M.zones[MAPM.sel],src=ZDATA()[MAPM.sel],gb=M.net==='gb';
  const recent=M.hh.filter(h=>h.zone===MAPM.sel||M.moves.some(mv=>mv.h===h.uid&&mv.from===MAPM.sel)).flatMap(h=>h.story.filter(st=>/Moved|Priced/.test(st.txt)&&st.txt.includes(z.name)).map(st=>({t:st.t,txt:st.txt}))).sort((a,b)=>b.t-a.t).slice(0,4);
  el.innerHTML='<h2>'+esc(z.name)+'</h2><dl class="facts"><dt>Households</dt><dd>'+s.n+' of '+s.units+' homes filled</dd><dt>Out of work</dt><dd>'+(gb?s.unempRaw.toFixed(0)+'% of '+s.lf+' simulated households in the labour force':s.unemp.toFixed(1)+'% of the labour force')+'</dd><dt>People</dt><dd>Median age '+Math.round(s.age)+' · '+s.ret+' retired · '+(s.growth>=0?'+':'')+Math.round(s.growth)+'% households since the start</dd><dt>Median income</dt><dd>'+withScale(()=>fmt$(s.income))+'/mo before tax</dd><dt>Typical rent</dt><dd>'+withScale(()=>fmt$(s.rent))+'/mo ('+(s.rentChg>=0?'+':'')+s.rentChg.toFixed(0)+'% since start)</dd><dt>Rent-burdened</dt><dd>'+Math.round(s.burden)+'% of market renters pay over 30%</dd><dt>Subsidised</dt><dd>'+s.sub+' households</dd><dt>Average commute</dt><dd>'+Math.round(s.commute)+' minutes each way</dd><dt>Get to work by transit</dt><dd>'+Math.round(s.transitRaw!==undefined?s.transitRaw:s.transit)+'% of workers'+(gb?' · '+Math.round(s.cars/Math.max(1,s.n)*100)+'% have a car':'')+'</dd>'+(s.flood>=1?'<dt>Flood risk</dt><dd>'+Math.round(s.flood)+'% of homes in a severe coastal storm'+(s.dmg?' · '+s.dmg+' homes under repair':'')+'</dd>':'')+(z.levy!==undefined?'<dt>Town services</dt><dd>'+Math.round(s.svc)+'% of what the town could pay for at the start'+(s.svc<92?', after cuts':'')+'</dd>':'')+(s.pipe||(z.blds&&z.blds.length)?'<dt>New buildings</dt><dd>'+(z.blds?z.blds.length:0)+' finished'+(s.pipe?', '+s.pipe+' under construction':'')+'</dd>':'')+'<dt>Jobs within 45 min</dt><dd>'+Math.round(s.reach)+'% of the '+(gb?'region’s jobs'+' (by car or transit)':'corridor’s jobs')+'</dd><dt>Jobs here</dt><dd>'+s.jobs+' at '+s.firms+' firm'+(s.firms===1?'':'s')+(s.jobs?': '+s.sec.map((v,k)=>[v,k]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>esc(SECTORS[x[1]].name.split(/[,:]/)[0].toLowerCase())+' '+Math.round(x[0]/s.jobs*100)+'%').join(', '):'')+'</dd><dt>Moves</dt><dd>'+s.movedIn+' in · '+s.movedOut+' out · '+s.displaced+' priced out</dd></dl>'+
    (gb?'<p class="note"><b style="color:var(--ink)">'+esc(CATNAME[src.cat]||'Boston')+'</b>'+(src.id==='boston'?' · Boston isn’t covered by the MBTA Communities law':' under the MBTA Communities law · zoning '+esc(src.mbta==='compliant'?'compliant':src.mbta==='noncompliant'?'not compliant':src.mbta==='interim'?'interim compliance':(src.mbta||'status unknown')))+(s.added?' · '+s.added+' new multifamily buildings in the simulation':'')+'</p>':'')+
    '<p class="note"><b style="color:var(--ink)">Real starting point:</b> median household income $'+src.median.toLocaleString('en-US')+' a year'+(gb&&src.src==='est'?' (estimated from home values)':'')+', '+Math.round(src.renter*100)+'% renters, '+src.hh.toLocaleString('en-US')+' households'+(gb?', '+src.jobsN.toLocaleString('en-US')+' jobs, '+Math.round(src.burden0)+'% of renters cost-burdened':'')+'.</p>'+
    (recent.length?'<ol class="timeline">'+recent.map(r=>'<li><time>'+when(r.t)+'</time><span>'+esc(r.txt)+'</span></li>').join('')+'</ol>':'')+'<div class="row"><button data-zone-close="1">Close</button></div>';}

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
function syncMapPlace(){const gb=A.M.net==='gb';$('map-title').textContent=gb?'Greater Boston':'The corridor';const pl=PLACES[place];if(pl&&pl.realHH){const v=pl.realHH/A.M.nh;document.querySelectorAll('.dotscale').forEach(e=>e.textContent=String(Math.round(v/10)*10));}document.querySelectorAll('.zoomhint').forEach(e=>e.hidden=!MAPM.zoomBox);
  if(MAPM.zoomBox){MAPM.zoomBox.classList.toggle('gb',gb);MAPM.zoomCtl.hidden=false;}
  if(MAPM.lastNet!==A.M.net){MAPM.lastNet=A.M.net;VIEW.k=1;VIEW.x=0;VIEW.y=0;MAPM.viewKey=null;MAPM.sel=-1;}}
