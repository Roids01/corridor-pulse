// ===== The map tells the story: your office's ground, what happened there this month, the households the Ledger follows,
// a replay of the term, and the map on your first day beside the map today =====

// Council districts. Chelsea: traced from the city's 2022 wards, precincts and districts map (the districts are its wards),
// matched to Chelsea's outline on this map. Boston: one point inside each of the nine districts; every spot belongs to the nearest.
// DIST_LL is where each district's label sits.
const DIST_LL={chelsea:[[-71.0339,42.4073],[-71.0303,42.4003],[-71.0211,42.3998],[-71.0323,42.3964],[-71.0305,42.3923],[-71.0306,42.3885],[-71.0387,42.3902],[-71.0447,42.3931]],
  boston:[[-71.035,42.374],[-71.045,42.345],[-71.055,42.305],[-71.090,42.282],[-71.120,42.265],[-71.145,42.290],[-71.085,42.320],[-71.090,42.346],[-71.150,42.352]]};
const DIST_POLY={chelsea:[
  /*1*/[[-71.03431,42.41632],[-71.02588,42.40719],[-71.02753,42.40641],[-71.02863,42.40511],[-71.02954,42.40419],[-71.03413,42.4038],[-71.03871,42.40367],[-71.04146,42.40341],[-71.04604,42.40263],[-71.04146,42.41632]],
  /*2*/[[-71.04146,42.40341],[-71.03871,42.40367],[-71.03413,42.4038],[-71.02954,42.40419],[-71.02863,42.40341],[-71.02679,42.4023],[-71.02514,42.40133],[-71.02698,42.4012],[-71.02679,42.40054],[-71.02533,42.39989],[-71.02405,42.39924],[-71.02285,42.39859],[-71.02313,42.39794],[-71.02267,42.39755],[-71.02285,42.39676],[-71.02313,42.39644],[-71.02496,42.39605],[-71.02588,42.39585],[-71.02698,42.39663],[-71.02808,42.39742],[-71.02936,42.3982],[-71.02863,42.39885],[-71.02973,42.39963],[-71.03046,42.39989],[-71.03156,42.40015],[-71.03275,42.39989],[-71.03394,42.39937],[-71.03504,42.39989],[-71.03642,42.39963],[-71.03734,42.40002],[-71.03963,42.4012],[-71.04183,42.40211],[-71.04604,42.40198]],
  /*3*/[[-71.02753,42.40641],[-71.02863,42.40511],[-71.02954,42.40419],[-71.02863,42.40341],[-71.02679,42.4023],[-71.02514,42.40133],[-71.02698,42.4012],[-71.02679,42.40054],[-71.02533,42.39989],[-71.02405,42.39924],[-71.02285,42.39859],[-71.02313,42.39794],[-71.02267,42.39755],[-71.02285,42.39676],[-71.02313,42.39644],[-71.02496,42.39605],[-71.02588,42.39585],[-71.02771,42.39553],[-71.02954,42.39533],[-71.03119,42.39507],[-71.02954,42.39494],[-71.02789,42.39455],[-71.02679,42.39383],[-71.02634,42.39285],[-71.02624,42.39207],[-71.02496,42.39155],[-71.02267,42.3909],[-71.02038,42.38986],[-71.01396,42.38764],[-70.99563,42.38764],[-70.99563,42.4111],[-71.02496,42.40784]],
  /*4*/[[-71.03642,42.39963],[-71.03504,42.39989],[-71.03394,42.39937],[-71.03275,42.39989],[-71.03156,42.40015],[-71.03046,42.39989],[-71.02973,42.39963],[-71.02863,42.39885],[-71.02936,42.3982],[-71.02808,42.39742],[-71.02698,42.39663],[-71.02588,42.39585],[-71.02771,42.39553],[-71.02954,42.39533],[-71.03119,42.39507],[-71.03321,42.39507],[-71.03413,42.39481],[-71.03486,42.39546],[-71.03413,42.39611],[-71.03504,42.3969],[-71.03642,42.39794],[-71.03752,42.39885]],
  /*5*/[[-71.03119,42.39507],[-71.02954,42.39494],[-71.02789,42.39455],[-71.02679,42.39383],[-71.02634,42.39285],[-71.02624,42.39207],[-71.02634,42.39142],[-71.02652,42.38908],[-71.03046,42.3894],[-71.03037,42.39044],[-71.03459,42.39142],[-71.0344,42.39253],[-71.03459,42.39403],[-71.03367,42.39494],[-71.03321,42.39507]],
  /*6*/[[-71.02624,42.39207],[-71.02496,42.39155],[-71.02267,42.3909],[-71.02038,42.38986],[-71.01396,42.38764],[-71.01763,42.37852],[-71.04146,42.37852],[-71.04146,42.38699],[-71.03734,42.38751],[-71.03688,42.38784],[-71.03578,42.38881],[-71.03486,42.38973],[-71.03459,42.39142],[-71.03037,42.39044],[-71.03046,42.3894],[-71.02652,42.38908],[-71.02634,42.39142]],
  /*7*/[[-71.03578,42.39546],[-71.03486,42.39546],[-71.03413,42.39481],[-71.03367,42.39494],[-71.03459,42.39403],[-71.0344,42.39253],[-71.03459,42.39142],[-71.03486,42.38973],[-71.03578,42.38881],[-71.03688,42.38784],[-71.03734,42.38751],[-71.04283,42.38732],[-71.04375,42.38927],[-71.041,42.39175],[-71.03871,42.39285],[-71.03688,42.39429]],
]};// District 8 (Admiral’s Hill and Carter Street, the west) is everything else

const MS={focus:true,feel:true,mt:-1,ev:[],evT0:0,flash:-1,flashT0:0,sel:null,follow:new Set(),fitKey:null,replay:null,ba:null,cells:null,pins:[],msg:''};
try{const s=JSON.parse(localStorage.getItem('ath-ms')||'{}');if(s.focus===false)MS.focus=false;if(s.feel===false)MS.feel=false;}catch(e){}
function msSave(){try{localStorage.setItem('ath-ms',JSON.stringify({focus:MS.focus,feel:MS.feel}));}catch(e){}}
const msK0=Math.cos(42.36*Math.PI/180);

// ---- whose map is it ----
function msOffice(){const M=A&&A.M;if(!M||!M.zones||typeof MODE==='undefined'||!MODE||MODE==='explore')return null;
  if(M.school&&!M.school.over&&M.hall)return{role:'school',X:M.school,H:M.hall};
  if(M.hall&&!M.hall.ai)return{role:'hall',X:M.hall,H:M.hall};
  if(M.gov2&&!M.gov2.ai)return{role:'gov',X:M.gov2};
  if(M.rep)return{role:'rep',X:M.rep};return null;}
function msFocusZones(o){if(!o)return null;if(o.role==='hall'||o.role==='school')return[o.H.z];if(o.role==='rep')return o.X.parts.map(p=>p.zi);return null;}
function msPlaceName(o){if(!o)return'';if(o.role==='gov')return'Massachusetts';if(o.role==='rep')return'the '+o.X.dist+' district';return o.H.name;}
function msDistL(){const H=A.M.hall;if(!H||!H.nd)return null;const L=DIST_LL[H.id];return L&&L.length===H.nd?L:null;}
function msNearest(L,ll){let b=0,bd=1e9;for(let i=0;i<L.length;i++){const dx=(ll[0]-L[i][0])*msK0,dy=ll[1]-L[i][1],d=dx*dx+dy*dy;if(d<bd){bd=d;b=i;}}return b;}
function msDate(o,t){try{return typeof ldDate==='function'?ldDate(o.role,o.X,t):'';}catch(e){return'';}}

// ---- households live in their own district ----
function msDistAt(ll){const H=A.M.hall,P=H&&DIST_POLY[H.id];if(P){for(let i=0;i<P.length;i++)if(inPoly(ll[0],ll[1],P[i]))return i;return P.length;}return msNearest(msDistL(),ll);}
function msDistFor(h){const M=A.M,H=M.hall;if(!H||h.zone!==H.z||!msDistL())return -1;return distOf(H,h);}
function msRandomInDist(zi,di,seed){const L=msDistL(),g=GEOS().find(x=>x.id===A.M.zones[zi].id);if(!g||!L)return null;
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of g.polys)for(const[x,y]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  let s=seed>>>0||1;const r=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  for(let k=0;k<1500;k++){const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);if(msDistAt([x,y])===di&&g.polys.some(p=>inPoly(x,y,p)))return[x,y];}return L[di].slice();}
// the district shapes: each anchor's share of the city, clipped from a box around it
function msCells(){const L=msDistL();if(!L)return null;const key=A.M.hall.id;if(MS.cells&&MS.cells.key===key)return MS.cells.v;
  if(DIST_POLY[key]){const v=DIST_POLY[key].slice();v.push([[-72,41],[-70,41],[-70,43],[-72,43]]);MS.cells={key,v};return v;}
  const g=GEOS().find(x=>x.id===A.M.zones[A.M.hall.z].id);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of g.polys)for(const[x,y]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const P=L.map(p=>[p[0]*msK0,p[1]]),bb=[(x0-0.01)*msK0,y0-0.01,(x1+0.01)*msK0,y1+0.01];
  const v=P.map((pi,i)=>{let poly=[[bb[0],bb[1]],[bb[2],bb[1]],[bb[2],bb[3]],[bb[0],bb[3]]];
    for(let j=0;j<P.length;j++){if(j===i)continue;const pj=P[j],nx=pj[0]-pi[0],ny=pj[1]-pi[1],mx=(pi[0]+pj[0])/2,my=(pi[1]+pj[1])/2,f=q=>(q[0]-mx)*nx+(q[1]-my)*ny,out=[];
      for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length],fa=f(a),fb=f(b);if(fa<=0)out.push(a);if((fa<=0)!==(fb<=0)){const u=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}}poly=out;}
    return poly.map(q=>[q[0]/msK0,q[1]]);});
  MS.cells={key,v};return v;}
// traced districts: the last one is the rest of the city, so it's drawn first
function msOrd(cells){const o=cells.map((_,i)=>i);return A.M.hall&&DIST_POLY[A.M.hall.id]?[o.length-1].concat(o.slice(0,-1)):o;}
function msPolyPath(polys){const p=new Path2D();for(const poly of polys){poly.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();}return p;}

// ---- how each part of your ground feels about you ----
function msFeel(o){const M=A.M;if(!o)return null;const mid=o.X.approval0||0.5;
  if((o.role==='hall'||o.role==='school')&&msDistL()){const u=(o.role==='school'?schoolMoodUnits(M,o.X):hallMoodUnits(M,o.H))||[];const d=u.map(x=>x.v);return{kind:'dist',d,zi:o.H.z,mid,names:u.map(x=>x.name)};}
  if(o.role==='hall'||o.role==='school')return{kind:'zone',z:{[o.H.z]:o.X.approval},mid};
  if(o.role==='gov'){const u=govMoodUnits(M,o.X),byC={};for(const x of u)byC[x.k]=x.v;const z={};M.zones.forEach((zz,i)=>{const c=typeof MA_GOV!=='undefined'&&MA_GOV[zz.id]?MA_GOV[zz.id].county:null;if(c&&byC[c]!==undefined)z[i]=byC[c];});return{kind:'zone',z,mid};}
  const u=repMoodUnits(M,o.X),z={};for(const x of u)z[+x.k]=x.v;return{kind:'zone',z,mid};}
const msFeelCol=(v,mid)=>divCol(clampv((v-mid)*3.2,-1,1));
function msGeoIndex(zi){return GEOS().findIndex(g=>g.id===A.M.zones[zi].id);}
// drawn into the map's base layer, over the shading for the chosen measure
function msUnder(ctx,M){const o=msOffice();if(!o||!MS.feel||MS.replay||MS.ba)return;const F=msFeel(o);if(!F)return;
  if(F.kind==='dist'){const gi=msGeoIndex(F.zi),cells=msCells();if(gi<0||!cells)return;ctx.save();ctx.clip(MAPM.paths[gi]);
    msOrd(cells).forEach(i=>{const c=cells[i];const p=msPolyPath([c]);ctx.fillStyle=msFeelCol(F.d[i]===undefined?F.mid:F.d[i],F.mid);ctx.globalAlpha=msShadeA(0.92);ctx.fill(p);ctx.globalAlpha=1;ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1.5;ctx.stroke(p);});ctx.restore();return;}
  for(const k in F.z){const gi=msGeoIndex(+k);if(gi<0)continue;ctx.fillStyle=msFeelCol(F.z[k],F.mid);ctx.globalAlpha=msShadeA(0.9);ctx.fill(MAPM.paths[gi]);ctx.globalAlpha=1;ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1.2;ctx.stroke(MAPM.paths[gi]);}}
// how solid the feeling shading is: on the street map with streets on, light enough to read the streets underneath
function msShadeA(a){return MAPM.leaf&&MAPM.streets!==false?0.5:a;}
// everything outside your ground fades back
function msFade(ctx,M){const o=msOffice(),fz=msFocusZones(o);if(!o||!MS.focus||!fz)return;const p=new Path2D();p.rect(-10,-10,MAPM.w+20,MAPM.h+20);
  for(const zi of fz){const g=GEOS()[msGeoIndex(zi)];if(!g)continue;for(const poly of g.polys){poly.forEach((q,i)=>{const[x,y]=MAPM.proj(q);i?p.lineTo(x,y):p.moveTo(x,y);});p.closePath();}}
  ctx.save();ctx.fillStyle=TOK['--surface'];ctx.globalAlpha=TOK.isDark?0.8:0.7;ctx.fill(p,'evenodd');ctx.restore();}
function msKey(){const o=msOffice();return o?o.role+(MS.feel?'f':'')+(MS.focus?'z':'')+(MS.replay||MS.ba?'x':''):'';}

// ---- fit the view to your ground ----
function msFit(o){const fz=msFocusZones(o);const pts=[];if(MS.focus&&fz)for(const zi of fz){const g=GEOS()[msGeoIndex(zi)];if(g)for(const p of g.polys)for(const q of p)pts.push(q);}
  if(MAPM.leaf){if(pts.length){let a=[90,180],b=[-90,-180];for(const[lo,la]of pts){a=[Math.min(a[0],la),Math.min(a[1],lo)];b=[Math.max(b[0],la),Math.max(b[1],lo)];}MAPM.leaf.fitBounds([a,b],{padding:[24,24]});}else if(MAPM.fitNet)MAPM.fitNet();/* "Showing the whole region" zooms back out */MAPM.viewKey=null;return;}
  if(!pts.length){VIEW.k=1;VIEW.x=0;VIEW.y=0;MAPM.viewKey=null;return;}
  const base=projector(MAPM.w,MAPM.h);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of pts){const[x,y]=base(q);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  const k=clampv(Math.min(MAPM.w/((x1-x0)*1.25),MAPM.h/((y1-y0)*1.25)),1,14);VIEW.k=k;VIEW.x=MAPM.w/2-(x0+x1)/2*k;VIEW.y=MAPM.h/2-(y0+y1)/2*k;MAPM.viewKey=null;}

// ---- what happened this month, and where ----
const MS_COL={lay:'--red',close:'--red',evict:'--red',out:'--red',hire:'--accent',home:'--accent',pet:'--mark',fix:'--accent',shock:'--mark',baby:'--accent'};
function msWhere(o,h){const H=o&&o.H;if(H&&h.zone===H.z&&H.nd&&typeof distWhere==='function'){const w=distWhere(H,{seat:'District '+(distOf(H,h)+1)});if(w)return w;}return A.M.zones[h.zone].name;}
function msFirmPos(f){let g=MAPM.firmPts&&MAPM.firmPts[f.id];if(!g){g=randomIn(f.zone,f.id*2654435761+3);if(MAPM.firmPts)MAPM.firmPts[f.id]=g;}return g;}
function msEvents(M,o){const t=M.t,fz=msFocusZones(o),inF=zi=>!fz||fz.includes(zi),ev=[],lay={},hires=[],ev2={},outs={};
  const firmBy=new Map();for(const f of M.firms)firmBy.set(firmLabel(f),f);
  for(const h of M.hh){const s=h.story;if(!s||!s.length)continue;const e=s[s.length-1];if(e.t!==t)continue;const tx=e.txt;let m;
    if((m=/^Laid off (?:by (.+?)|when (.+?) closed)\.?$/.exec(tx))&&inF(h.zone)){const k=m[1]||m[2];(lay[k]=lay[k]||{n:0,h,close:!!m[2]}).n++;}
    else if(/^Hired by /.test(tx)&&inF(h.zone))hires.push(h);
    else if((m=/^Evicted from (.+?) after/.exec(tx))){const fromZ=M.zones.findIndex(z=>z.name===m[1]);if(fromZ>=0&&inF(fromZ))(ev2[fromZ]=ev2[fromZ]||[]).push(h);}
    else if(/^Priced out of /.test(tx)){const fromZ=M.zones.findIndex(z=>tx.indexOf('Priced out of '+z.name)===0);if(fromZ>=0&&inF(fromZ))(outs[fromZ]=outs[fromZ]||[]).push(h);}}
  // a plant the economy closed this month
  if(M.cycPlant&&M.cycPlant.t===t){const f=M.firms.find(x=>x.id===M.cycPlant.fid);if(f&&inF(f.zone))ev.push({k:'close',ll:msFirmPos(f),txt:M.cycPlant.txt,big:1});}
  const big=!fz||fz.length>3;for(const k of Object.keys(lay).sort((a,b)=>lay[b].n-lay[a].n).slice(0,big?3:6)){const L=lay[k];if(L.close||L.n<(big?3:2))continue;const f=firmBy.get(k);const ll=f&&f.zone>=0?msFirmPos(f):(MAPM.dots&&MAPM.dots.get(L.h.uid)||{}).p;if(ll)ev.push({k:'lay',ll,txt:L.n+' households laid off at '+k,n:L.n});}
  if(big){const zs=Object.keys(ev2),n=zs.reduce((a,z)=>a+ev2[z].length,0);if(n){const top=zs.sort((a,b)=>ev2[b].length-ev2[a].length)[0];ev.push({k:'evict',ll:randomIn(+top,t*13),txt:n+' household'+(n>1?'s':'')+' evicted'+(fz?' in the district':' across the state')+', the most in '+M.zones[top].name,n});}}
  else for(const zi in ev2){const H=ev2[zi];ev.push({k:'evict',ll:randomIn(+zi,t*13+(+zi)),txt:(H.length===1?'A household':H.length+' households')+' evicted in '+M.zones[zi].name,n:H.length});}
  for(const zi in outs){const n=outs[zi].length;if(n<2)continue;const gi=msGeoIndex(+zi);ev.push({k:'out',ll:null,gi,zi:+zi,txt:n+' households priced out of '+M.zones[zi].name+' this month',n});}
  if(hires.length){const pick=hires.slice(0,6),d0=MAPM.dots&&MAPM.dots.get(pick[0].uid);ev.push({k:'hire',ll:d0?d0.p:null,more:pick.slice(1).map(h=>{const d=MAPM.dots&&MAPM.dots.get(h.uid);return d?d.p:null;}).filter(Boolean),txt:(hires.length===1?'One household':hires.length+' households')+' found work'+(fz&&fz.length===1?' in '+M.zones[fz[0]].name:''),n:hires.length});}
  // new homes finished
  MS.added=MS.added||{};for(const zi of (fz||M.zones.map((_,i)=>i))){const z=M.zones[zi],a=z.added||0,was=MS.added[zi];MS.added[zi]=a;if(was!==undefined&&a>was&&(fz||a-was>=3))ev.push({k:'home',ll:randomIn(zi,t*7+zi),txt:(a-was)+' new home'+(a-was>1?'s':'')+' finished in '+z.name,n:a-was});}
  // the office's own month: a petition, and outside news
  const X=o.X,pt=X.pending&&/petition/.test(X.pending.id||'')?X.petition:X.lastPet&&X.lastPet.t===t?X.lastPet:null;
  if(pt){let ll=null;const L=msDistL();if((o.role==='hall'||o.role==='school')&&L){const i=o.role==='hall'&&pt.i!==undefined?pt.i:(DIST_WHERE[o.H.id]||[]).indexOf(pt.where);if(i>=0)ll=L[i];}
    else if(o.role==='rep'&&pt.zi!==undefined)ll=randomIn(pt.zi,99);
    else if(o.role==='gov'){const zs=M.zones.map((z,i)=>i).filter(i=>typeof MA_GOV!=='undefined'&&MA_GOV[M.zones[i].id]&&MA_GOV[M.zones[i].id].county+' County'===pt.where);if(zs.length)ll=randomIn(zs[0],7);}
    ev.unshift({k:'pet',ll,txt:'Petition: '+(pt.n||0).toLocaleString('en-US')+' signatures from '+pt.where,big:1});}
  for(const e of (M.events||[]).filter(e=>e.t===t&&e.kind==='shock'))ev.unshift({k:'shock',ll:null,txt:e.txt});
  return ev.slice(0,8);}

// ---- each month, write down the map, so the term can be replayed ----
function msUnitsOf(M){if(M.net==='ma'&&typeof MA_GOV!=='undefined'){const keys=[],idx={},zu=M.zones.map(z=>{const c=MA_GOV[z.id]?MA_GOV[z.id].county:'—';if(idx[c]===undefined){idx[c]=keys.length;keys.push(c);}return idx[c];});return{keys,zu};}
  return{keys:M.zones.map(z=>z.id),zu:M.zones.map((_,i)=>i)};}
function msRecord(M){const o=msOffice();if(!o)return;const X=o.X;const R=X.mapHist||(X.mapHist={rows:[]});if(R.rows.length&&R.rows[R.rows.length-1].t>=M.t)return;
  const U=msUnitsOf(M);R.keys=U.keys;const n=U.keys.length,un=new Array(n).fill(0),lf=new Array(n).fill(0),rent=new Array(n).fill(0),rw=new Array(n).fill(0);
  for(const h of M.hh){const k=U.zu[h.zone];if(k===undefined)continue;if(!h.ret){lf[k]++;if(h.emp===null)un[k]++;}}
  M.zones.forEach((z,i)=>{const k=U.zu[i];rent[k]+=z.rentU*(z.n0||1);rw[k]+=z.n0||1;});
  const F=msFeel(o);let ev=[];try{ev=msEvents(M,o).filter(e=>e.ll).slice(0,5).map(e=>[e.k,+e.ll[0].toFixed(5),+e.ll[1].toFixed(5),e.txt]);}catch(e){}
  const iss=X.issues&&X.issues[0];
  R.rows.push({t:M.t,u:un.map((x,i)=>lf[i]?Math.round(x/lf[i]*1000):0),r:rent.map((x,i)=>rw[i]?Math.round(x/rw[i]*(M.money||1)):0),
    f:F?(F.kind==='dist'?F.d.map(v=>Math.round(v*100)):Object.keys(F.z).map(k=>[+k,Math.round(F.z[k]*100)])):[],fk:F?F.kind:'',fz:F&&F.kind==='dist'?F.zi:-1,
    ev,head:iss&&iss.t===M.t&&iss.lead?iss.lead.head:''});
  if(R.rows.length>72)R.rows.shift();}

// paint the whole map from one month's record (replay and before/after)
function msPaint(ctx,R,row,metric,o,clip,abs){const M=A.M,U=msUnitsOf(M),r0=R.rows[0],mid=abs?0.5:o.X.approval0||0.5;ctx.save();if(clip)ctx.clip(clip);
  let rlo=1e9,rhi=0;if(abs&&metric==='rent')for(const rw of [R.rows[0],R.rows[R.rows.length-1]])for(const v of rw.r)if(v>0){rlo=Math.min(rlo,v);rhi=Math.max(rhi,v);}
  GEOS().forEach((g,gi)=>{const zi=zoneIndexOfGeo(gi);if(zi<0)return;const k=U.zu[zi];let col;
    if(metric==='unemp')col=rampCol((row.u[k]||0)/1000/0.12);
    else if(metric==='rent')col=abs?rampCol(((row.r[k]||rlo)-rlo)/Math.max(1,rhi-rlo)):divCol(clampv(((row.r[k]||0)/Math.max(1,r0.r[k]||1)-1)/0.15,-1,1));
    else{col=divCol(0);if(row.fk==='zone')for(const[z,v]of row.f)if(z===zi)col=msFeelCol(v/100,mid);}
    ctx.fillStyle=col;ctx.fill(MAPM.paths[gi]);ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1;ctx.stroke(MAPM.paths[gi]);});
  if(metric==='feel'&&row.fk==='dist'){const gi=msGeoIndex(row.fz),cells=msCells();if(gi>=0&&cells){ctx.save();ctx.clip(MAPM.paths[gi]);msOrd(cells).forEach(i=>{const c=cells[i];const p=msPolyPath([c]);ctx.fillStyle=msFeelCol((row.f[i]||mid*100)/100,mid);ctx.fill(p);ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1.5;ctx.stroke(p);});ctx.restore();}}
  ctx.restore();}

// ---- drawn every frame, over the map ----
function msRing(ctx,x,y,r,col,a,w){ctx.strokeStyle=col;ctx.globalAlpha=a;ctx.lineWidth=w||2;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.stroke();ctx.globalAlpha=1;}
function msMarker(ctx,e,now,age,flash){const col=TOK[MS_COL[e.k]||'--mark']||'#c33';const pts=[e.ll].concat(e.more||[]);
  for(const ll of pts){const[x,y]=MAPM.proj(ll);if(age<6){const ph=(age%1.6)/1.6;msRing(ctx,x,y,5+ph*(e.big?26:16),col,(1-ph)*0.85,2);}
    ctx.fillStyle=col;ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,e.big?6:4.5,0,7);ctx.fill();ctx.stroke();
    if(flash){const f=((now-MS.flashT0)/1000)%1;msRing(ctx,x,y,8+f*30,col,1-f,3);}
    if(typeof hitAdd==='function')hitAdd(x-9,y-9,x+9,y+9,e.txt);}}
// where the followed households' pins go this frame; their space is claimed first, so place and district names steer around them
function msPinPos(M,o){const res=(o.X.res||[]).filter(r=>r.here!==false);if(!res.length||!MAPM.dots)return[];const byU=new Map(M.hh.map(h=>[h.uid,h])),out=[];const L=MAPM.lbl||(MAPM.lbl=[]);
  for(const r of res){const h=byU.get(r.uid);if(!h)continue;const[x,y]=MAPM.proj(dotFor(h).p);out.push({r,h,x,y});L.push([x-8,y-19,x+8,y-3]);}return out;}
function msPinsDraw(ctx,M,o,pins){MS.pins=[];if(!pins||!pins.length)return;const zoomed=msZoomed();
  ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.textBaseline='middle';
  for(const{r,h,x,y}of pins){const sel=MS.sel===r.uid;
    ctx.fillStyle=sel?TOK['--accent']:TOK['--ink'];ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y-11,7,Math.PI*0.75,Math.PI*2.25);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=TOK['--surface'];ctx.textAlign='center';ctx.fillText((r.name||'?')[0],x,y-11);
    if(zoomed||sel){const nm=r.name.split(' ')[0],w=ctx.measureText(nm).width;// the first name goes right of the pin, or left, or not at all if both would cover another name
      const side=sel?1:lblOk(x+9,y-17,x+11+w,y-5)?1:lblOk(x-11-w,y-17,x-9,y-5)?-1:0;
      if(side){ctx.textAlign=side>0?'left':'right';const tx=x+side*9;ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(nm,tx,y-11);ctx.fillStyle=TOK['--ink'];ctx.fillText(nm,tx,y-11);}}
    MS.pins.push([x,y-11,r.uid]);if(typeof hitAdd==='function'){const d=(r.diary||[])[0];hitAdd(x-8,y-19,x+8,y-3,r.name+', '+(typeof ldDesc==='function'?ldDesc(r,h):r.desc)+' from '+r.nb+(d?': '+d.txt:''));}}}
// district names: below the district's center if there's room, else above, beside, or just the number; never on top of another name or a pin
function msLabels(ctx,o){if(msDistLabelsOn()<0)return;const L=msDistL(),W=DIST_WHERE[o.H.id]||[];
  ctx.font='600 10.5px "IBM Plex Sans", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  L.forEach((ll,i)=>{const[x,y]=MAPM.proj(ll),t=(i+1)+' · '+(W[i]||'').split(' and ')[0],w=ctx.measureText(t).width+6,hh=13;
    const inX=cx=>clampv(cx,w/2+3,MAPM.w-w/2-3);// a name near the edge slides inward rather than off the map
    const at=[[inX(x),y+16],[inX(x),y-16],[inX(x+w/2+10),y],[inX(x-w/2-10),y],[inX(x),y+28]].find(([cx,cy])=>lblOk(cx-w/2,cy-hh/2,cx+w/2,cy+hh/2));
    let txt=t,cx,cy;if(at)[cx,cy]=at;else if(lblOk(x-8,y+9,x+8,y+23)){txt=String(i+1);cx=x;cy=y+16;}else return;
    ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(txt,cx,cy);ctx.fillStyle=TOK['--ink'];ctx.fillText(txt,cx,cy);
    if(txt!==t&&typeof hitAdd==='function')hitAdd(cx-8,cy-7,cx+8,cy+7,'District '+t);});}
// are this city's district names on the map right now? (then the city's own name steps aside) — the zone index, or -1
function msDistLabelsOn(){const o=msOffice();if(!o||!(o.role==='hall'||o.role==='school')||MS.replay||MS.ba||!msDistL())return -1;return msZoomed()?o.H.z:-1;}
// close enough in for names: a city fitted on the street map lands near zoom 13.5 on a phone and on a laptop
function msZoomed(){return MAPM.leaf?MAPM.leaf.getZoom()>=12.75:VIEW.k>=2.2;}
// the office map shading your place by how people feel about you (the legend says so)
function msFeelOn(){const o=msOffice();return o&&MS.feel&&!MS.replay&&!MS.ba&&msFeel(o)?o:null;}
// where priced-out families went: an arrow from your city toward each town, labeled, for the last three months; it stays up all month
function msAway(M,o){if(o.role!=='hall')return[];const H=o.H,mh=H.mh||[],aw={};for(const e of mh.slice(-3))for(const[nm,c]of Object.entries(e.aw||{}))aw[nm]=(aw[nm]||0)+c;
  const z=M.zones[H.z];if(z&&z.awayNow&&!(mh.length&&mh[mh.length-1].t===M.t))for(const[nm,c]of Object.entries(z.awayNow))aw[nm]=(aw[nm]||0)+c;
  const T=typeof regionTowns==='function'?regionTowns(M):[],sc=H.scale||1;return Object.entries(aw).map(([nm,c])=>{const tw=T.find(x=>x.name===nm);return tw&&tw.c?{nm,n:Math.max(1,Math.round(c*sc)),c:tw.c}:null;}).filter(Boolean).sort((a,b)=>b.n-a.n).slice(0,4);}
function msAwayDraw(ctx,M,o){if(!LAYERS.moves)return;const A2=msAway(M,o);if(!A2.length)return;const gi=msGeoIndex(o.H.z);if(gi<0||!MAPM.cent)return;const[ox,oy]=MAPM.cent[gi],pad=18,mx=Math.max(...A2.map(a=>a.n)),lf=!!MAPM.leaf,T0=pad,B0=MAPM.h-(lf?30:pad),L0=lf?56:pad;
  if(lf)(MAPM.lbl=MAPM.lbl||[]).push([0,0,52,86],[MAPM.w-330,MAPM.h-22,MAPM.w,MAPM.h]);// the +/− buttons and the map credits
  ctx.save();ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.textBaseline='middle';
  for(const a of A2){let[tx,ty]=MAPM.proj(a.c);const dx=tx-ox,dy=ty-oy,L=Math.hypot(dx,dy)||1;const off=tx<L0||ty<T0||tx>MAPM.w-pad||ty>B0;
    if(off){// past the edge of the map: stop at the edge, pointing the right way
      let k=1;if(tx<L0)k=Math.min(k,(L0-ox)/dx);if(tx>MAPM.w-pad)k=Math.min(k,(MAPM.w-pad-ox)/dx);if(ty<T0)k=Math.min(k,(T0-oy)/dy);if(ty>B0)k=Math.min(k,(B0-oy)/dy);k=Math.max(0.2,k);tx=ox+dx*k;ty=oy+dy*k;}
    const D=Math.hypot(tx-ox,ty-oy)||1,ux=(tx-ox)/D,uy=(ty-oy)/D,w=1+2*a.n/mx;
    // start where the arrow leaves the city, so it doesn't cross out the districts
    let st=14;{const dpr=ctx.getTransform().a||1,P=MAPM.paths[gi];for(let d=14;d<D-20;d+=4){if(!ctx.isPointInPath(P,(ox+ux*d)*dpr,(oy+uy*d)*dpr)){st=d+4;break;}}}if(st>=D-24)continue;const sx=ox+ux*st,sy=oy+uy*st;
    ctx.strokeStyle=TOK['--red'];ctx.fillStyle=TOK['--red'];ctx.globalAlpha=0.75;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tx-ux*6,ty-uy*6);ctx.stroke();
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-ux*9-uy*5,ty-uy*9+ux*5);ctx.lineTo(tx-ux*9+uy*5,ty-uy*9-ux*5);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
    const lab=a.nm+' · '+a.n,lw=ctx.measureText(lab).width+6,right=ux>=0;let lx=right?tx-lw-4:tx+4,ly=ty+(uy>=0?-10:10);lx=clampv(lx,lf&&ly<92?56:2,MAPM.w-lw-2);ly=clampv(ly,8,B0-4);
    for(let k=0;k<5&&!lblOk(lx,ly-7,lx+lw,ly+7);k++)ly=clampv(ly+(uy>=0?-14:14),8,B0-4);
    ctx.textAlign='left';ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(lab,lx+3,ly);ctx.fillStyle=TOK['--red'];ctx.fillText(lab,lx+3,ly);
    if(typeof hitAdd==='function')hitAdd(lx,ly-7,lx+lw,ly+7,'About '+a.n+' household'+(a.n>1?'s':'')+' priced out of '+o.H.name+' moved to '+a.nm+' in the last three months.');}
  ctx.restore();}
function msOver(ctx,M,now){const o=msOffice();const bar=$('mapstory');if(!o){if(bar&&!bar.hidden){bar.hidden=true;bar.innerHTML='';}return;}
  const fk=o.role+'|'+o.X.t0+'|'+MS.focus+'|'+MAPM.w+'x'+MAPM.h+'|'+(MAPM.leaf?'leaf':'flat');if(MS.fitKey!==fk&&MAPM.w>0){MS.fitKey=fk;msFit(o);}
  if(MS.mt!==M.t){MS.mt=M.t;MS.ev=msEvents(M,o);MS.evT0=now;MS.flash=-1;msRender();}
  if(MS.replay){msReplayDraw(ctx,M,o,now);return;}
  if(MS.ba){msBADraw(ctx,M,o);return;}
  const pins=msPinPos(M,o);msAwayDraw(ctx,M,o);
  const age=(now-MS.evT0)/1000;MS.ev.forEach((e,i)=>{if(e.ll)msMarker(ctx,e,now,age,MS.flash===i&&now-MS.flashT0<2400);
    else if(e.gi!==undefined&&e.gi>=0&&age<6){ctx.strokeStyle=TOK['--red'];ctx.globalAlpha=0.5+0.5*Math.sin(age*4);ctx.lineWidth=3;ctx.stroke(MAPM.paths[e.gi]);ctx.globalAlpha=1;}});
  msLabels(ctx,o);// names above the event rings, so a busy month doesn't bury them
  msPinsDraw(ctx,M,o,pins);}

// ---- the replay ----
function msRows(o){return o&&o.X.mapHist&&o.X.mapHist.rows||[];}
function msBanner(ctx,lines,y0){const W=MAPM.w,pad=10;ctx.font='600 13px "IBM Plex Sans", sans-serif';const wrap=[];for(const[t,f]of lines){ctx.font=f;let line='';for(const w of String(t).split(' ')){const tt=line?line+' '+w:w;if(ctx.measureText(tt).width>W-40){wrap.push([line,f]);line=w;}else line=tt;}if(line)wrap.push([line,f]);}
  const h=wrap.length*18+pad*2;if(y0<0)y0=MAPM.h+y0-h;ctx.fillStyle=TOK['--surface'];ctx.globalAlpha=0.92;ctx.fillRect(10,y0,W-20,h);ctx.globalAlpha=1;ctx.strokeStyle=TOK['--line'];ctx.strokeRect(10,y0,W-20,h);
  ctx.textAlign='left';ctx.textBaseline='top';wrap.forEach(([t,f],i)=>{ctx.font=f;ctx.fillStyle=TOK['--ink'];ctx.fillText(t,20,y0+pad+i*18);});}
function msReplayDraw(ctx,M,o,now){const P=MS.replay,rows=msRows(o);if(!rows.length){MS.replay=null;msRender();return;}
  if(P.playing&&now-P.last>720/P.speed){P.last=now;if(P.i<rows.length-1){P.i++;P.evT0=now;msRender(true);}else{P.playing=false;if(P.rec)msRecStop();msRender();}}
  const row=rows[P.i];ctx.fillStyle=TOK['--surface'];ctx.fillRect(0,0,MAPM.w,MAPM.h);msPaint(ctx,o.X.mapHist,row,P.metric,o);
  if(LAYERS.transit)drawSchematic(ctx,M);if(LAYERS.labels)drawLabels(ctx,M);
  const age=(now-(P.evT0||now))/1000;for(const[k,lo,la,txt]of row.ev){msMarker(ctx,{k,ll:[lo,la],txt,big:k==='close'||k==='pet'},now,age,false);}
  msBanner(ctx,[[msDate(o,row.t),'600 13px "IBM Plex Mono", monospace']].concat(row.head?[[row.head,'600 15px Georgia, serif']]:[]),-22);
  ctx.fillStyle=TOK['--line'];ctx.fillRect(10,MAPM.h-12,MAPM.w-20,4);ctx.fillStyle=TOK['--accent'];ctx.fillRect(10,MAPM.h-12,(MAPM.w-20)*(P.i+1)/rows.length,4);}
function msRecStart(){const cv=$('map');if(!cv.captureStream||typeof MediaRecorder==='undefined'){MS.msg='This browser can’t record video. Try Chrome or Edge on a computer.';msRender();return false;}
  const types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'],type=types.find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
  try{const st=cv.captureStream(30),rec=new MediaRecorder(st,type?{mimeType:type,videoBitsPerSecond:4e6}:undefined),chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    rec.onstop=async()=>{const bl=new Blob(chunks,{type:rec.mimeType||'video/webm'}),ext=/mp4/.test(bl.type)?'mp4':'webm',name='a-thousand-households-term.'+ext;MS.replay&&(MS.replay.rec=null);
      const dl=window.claude&&typeof window.claude.use==='function'?await window.claude.use('downloads').catch(()=>null):null;
      if(dl){try{await dl.save({filename:name,data:bl});MS.msg='Saved the replay as a video.';}catch(err){MS.msg=err&&err.code==='declined'?'Not saved.':'Couldn’t save the video here.';}}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);MS.msg='Saved the replay as a video.';}msRender();};
    rec.start(250);MS.replay.rec=rec;MS.msg='Recording…';return true;}catch(e){MS.msg='Couldn’t record here.';msRender();return false;}}
function msRecStop(){const P=MS.replay;if(P&&P.rec&&P.rec.state!=='inactive'){setTimeout(()=>{try{P.rec.stop();}catch(e){}},700);}}

// ---- before and after ----
function msBADraw(ctx,M,o){const rows=msRows(o);if(rows.length<2){MS.ba=null;msRender();return;}const B=MS.ba,a=rows[0],b=rows[rows.length-1],X=MAPM.w*B.x;
  ctx.fillStyle=TOK['--surface'];ctx.fillRect(0,0,MAPM.w,MAPM.h);msPaint(ctx,o.X.mapHist,b,B.metric,o,null,true);
  const clip=new Path2D();clip.rect(0,0,X,MAPM.h);msPaint(ctx,o.X.mapHist,a,B.metric,o,clip,true);
  if(LAYERS.transit)drawSchematic(ctx,M);if(LAYERS.labels)drawLabels(ctx,M);
  ctx.fillStyle=TOK['--ink'];ctx.fillRect(X-1.5,0,3,MAPM.h);ctx.beginPath();ctx.arc(X,MAPM.h/2,11,0,7);ctx.fill();ctx.fillStyle=TOK['--surface'];ctx.font='700 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⇆',X,MAPM.h/2);
  ctx.font='600 12px "IBM Plex Mono", monospace';ctx.textBaseline='top';const tag=(t,x,al)=>{ctx.textAlign=al;const w=ctx.measureText(t).width+14,x0=al==='left'?x:x-w;const y=MAPM.h-34;ctx.fillStyle=TOK['--surface'];ctx.globalAlpha=0.92;ctx.fillRect(x0,y,w,22);ctx.globalAlpha=1;ctx.fillStyle=TOK['--ink'];ctx.fillText(t,al==='left'?x+7:x-7,y+5);};
  tag('First month · '+msDate(o,a.t),10,'left');tag('Now · '+msDate(o,b.t),MAPM.w-10,'right');}

// ---- the strip under the map ----
function msLegend(o){const m=MS.replay?MS.replay.metric:MS.ba?MS.ba.metric:'feel';const who=o.role==='gov'?'each county':o.role==='rep'?'each town in your district':msDistL()?'each district':'the city';
  if(MS.ba)return m==='unemp'?'Unemployment, your first month on the left and now on the right: darker blue is more people out of work (up to 12%).':m==='rent'?'Typical rent, your first month on the left and now on the right: darker blue is more expensive.':'Approval of you, your first month on the left and now on the right: blue above half, red below, gray about even.';
  return m==='unemp'?'Shaded by unemployment: darker blue is more people out of work (up to 12%).':m==='rent'?'Shaded by rent since your first month: blue cheaper, red more expensive.':'Shaded by how '+who+' feels about you compared with your first month: blue warmer, red colder, gray about the same.'+(msDistL()&&o.role!=='gov'&&o.role!=='rep'?' District shapes are approximate.':'');}
function msRender(light){const el=$('mapstory');if(!el)return;const o=msOffice();if(!o){el.hidden=true;el.innerHTML='';const mc=$('mapcard');if(mc)mc.classList.remove('ms-mode');return;}el.hidden=false;
  const rows=msRows(o),M=A.M,P=MS.replay,B=MS.ba,ch=(on,attr,txt,dis)=>'<button type="button" class="ms-chip" '+attr+' aria-pressed="'+on+'"'+(dis?' disabled':'')+'>'+txt+'</button>';
  let h='<div class="ms-top">';
  if(P||B){const met=(P||B).metric;h+=['feel','unemp','rent'].map(k=>ch(met===k,'data-ms-met="'+k+'"',{feel:'How they feel',unemp:'Unemployment',rent:'Rent'}[k])).join('')+'<button type="button" class="ms-chip ms-x" data-ms="close">Back to the map</button>';}
  else h+=(msFocusZones(o)?ch(MS.focus,'data-ms="focus"',MS.focus?'Showing '+msPlaceName(o):'Showing the whole region'):'')+ch(MS.feel,'data-ms="feel"','How they feel about you')+
    '<span class="ms-sp"></span>'+ch(false,'data-ms="replay"','▶ Replay your term',rows.length<3)+ch(false,'data-ms="ba"','⇆ First month and now',rows.length<2);
  h+='</div>';
  if(P){h+='<div class="ms-ctl"><button type="button" class="ms-chip" data-ms="play">'+(P.playing?'❚❚ Pause':'▶ Play')+'</button><input type="range" min="0" max="'+(rows.length-1)+'" value="'+P.i+'" data-ms-scrub aria-label="Month of the replay"><span class="ms-when">'+esc(msDate(o,(rows[P.i]||{}).t))+'</span>'+
    ['1','2','4'].map(s=>ch(String(P.speed)===s,'data-ms-speed="'+s+'"',s+'×')).join('')+ch(!!P.rec,'data-ms="rec"',P.rec?'Recording…':'Save as video',!!P.rec)+'</div>';}
  if(B)h+='<div class="ms-ctl"><span class="ms-when">First month</span><input type="range" min="0" max="100" value="'+Math.round(B.x*100)+'" data-ms-ba aria-label="Slide between your first month and now"><span class="ms-when">Now</span></div>';
  if((MS.feel&&!P&&!B)||P||B)h+='<p class="ms-note">'+esc(msLegend(o))+'</p>';
  if(MS.msg)h+='<p class="ms-note ms-msg">'+esc(MS.msg)+'</p>';
  if(!P&&!B){const ev=MS.ev;h+='<div class="ms-ev"><h4>This month on the map <span>'+esc(msDate(o,M.t))+'</span></h4>'+(ev.length?'<ul>'+ev.map((e,i)=>'<li><button type="button" data-ms-ev="'+i+'"'+(e.ll||e.gi!==undefined?'':' disabled')+'><i style="background:var('+(MS_COL[e.k]||'--mark')+')"></i>'+esc(e.txt)+'</button></li>').join('')+'</ul>':'<p class="ms-note">A quiet month on these streets.</p>')+'</div>';
    const res=(o.X.res||[]).filter(r=>r.here!==false);if(res.length)h+='<div class="ms-ppl"><h4>The households the Ledger follows</h4>'+res.map(r=>'<button type="button" class="ms-chip" data-ms-pin="'+r.uid+'" aria-pressed="'+(MS.sel===r.uid)+'">'+esc(r.name.split(' ')[0])+' <small>'+esc(r.nb)+'</small></button>').join('')+'</div>';
    const r=MS.sel!==null&&res.find(x=>x.uid===MS.sel);if(r){h+='<div class="ms-card"><b>'+esc(r.name)+'</b>, '+esc(r.desc)+' from '+esc(r.nb)+'<ul>'+(r.diary||[]).slice(0,6).map(d=>'<li><span>'+esc(msDate(o,d.t))+'</span> '+esc(d.txt)+'</li>').join('')+'</ul>'+
      '<button type="button" class="ms-chip" data-ms="follow"'+(M.hh.some(h=>h.uid===r.uid&&h.emp!==null)?'':' disabled title="Nobody in this household is commuting to work right now"')+'>Follow their day</button> <button type="button" class="ms-chip" data-ms="unsel">Close</button></div>';}}
  if(light&&el.dataset.k===String(!!P)+String(!!B)){const s=el.querySelector('[data-ms-scrub]'),w=el.querySelector('.ms-when');if(s&&P)s.value=P.i;if(w&&P)w.textContent=msDate(o,(rows[P.i]||{}).t);const pb=el.querySelector('[data-ms="play"]');if(pb&&P)pb.textContent=P.playing?'❚❚ Pause':'▶ Play';return;}
  el.dataset.k=String(!!P)+String(!!B);el.innerHTML=h;const mc=$('mapcard');if(mc)mc.classList.toggle('ms-mode',!!(P||B));}
function msPick(x,y){if(MS.replay||MS.ba)return false;let best=null,bd=14;for(const[px,py,u]of MS.pins){const d=Math.hypot(px-x,py-y);if(d<bd){bd=d;best=u;}}if(best===null)return false;MS.sel=MS.sel===best?null:best;msRender();return true;}
function msBaseDirty(){MAPM.baseKey=null;}
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#mapstory [data-ms],#mapstory [data-ms-met],#mapstory [data-ms-speed],#mapstory [data-ms-ev],#mapstory [data-ms-pin]');if(!b)return;const o=msOffice();if(!o)return;const now=performance.now();MS.msg='';
    if(b.dataset.msEv!==undefined){MS.flash=+b.dataset.msEv;MS.flashT0=now;const e=MS.ev[MS.flash];if(e&&e.gi!==undefined)MS.evT0=now;return;}
    if(b.dataset.msPin!==undefined){const u=+b.dataset.msPin;MS.sel=MS.sel===u?null:u;msRender();return;}
    if(b.dataset.msMet){(MS.replay||MS.ba).metric=b.dataset.msMet;msRender();return;}
    if(b.dataset.msSpeed){MS.replay.speed=+b.dataset.msSpeed;msRender();return;}
    const k=b.dataset.ms;
    if(k==='focus'){MS.focus=!MS.focus;msSave();MS.fitKey=null;msBaseDirty();}
    else if(k==='feel'){MS.feel=!MS.feel;msSave();msBaseDirty();}
    else if(k==='replay'){MS.ba=null;MS.replay={i:0,playing:true,speed:1,metric:MS.feel?'feel':'unemp',last:now,evT0:now};if(typeof playing!=='undefined'&&playing)$('b-play').click();msBaseDirty();}
    else if(k==='ba'){MS.replay=null;MS.ba={x:0.5,metric:MS.feel?'feel':'unemp'};msBaseDirty();}
    else if(k==='close'){if(MS.replay&&MS.replay.rec)msRecStop();MS.replay=null;MS.ba=null;msBaseDirty();}
    else if(k==='play'){const P=MS.replay;if(P.i>=msRows(o).length-1)P.i=0;P.playing=!P.playing;P.last=now;}
    else if(k==='rec'){const P=MS.replay;P.i=0;P.playing=true;P.last=now;P.evT0=now;msRecStart();}
    else if(k==='follow'){MS.follow.add(MS.sel);CITY.sel=MS.sel;CITY.builtFor=null;CITY.agents=null;if(!CITY.on)setCity(true);else if(typeof buildAgents==='function')buildAgents();if(typeof renderCityHud==='function')renderCityHud();}
    else if(k==='unsel')MS.sel=null;
    msRender();});
  document.addEventListener('input',e=>{const t=e.target;if(t.matches&&t.matches('[data-ms-scrub]')&&MS.replay){MS.replay.i=+t.value;MS.replay.playing=false;MS.replay.evT0=performance.now();msRender(true);}
    if(t.matches&&t.matches('[data-ms-ba]')&&MS.ba)MS.ba.x=clampv(+t.value/100,0.02,0.98);});}
