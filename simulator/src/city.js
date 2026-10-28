// ===== City view: a day in the life of the simulated region =====
// Each simulated working household leaves home in the morning (dropping children at childcare or school on the way), walks to its
// line's nearest station or stop, waits (longer when trains are too full to board), rides the lines the model's fastest route
// uses, changing where it changes, or drives through traffic, and comes home after its shift. Trains, buses and ferries run along
// their real paths as often as the MBTA schedule says. Night falls; shut lines run shuttle buses. One day passes per month.
const CITY={on:false,clock:5*60,speed:1,day:0,agents:null,builtFor:null,veh:null,trees:new Map(),treeKey:null,cent:null,cent0:null,vz:new Map(),stn:null,stats:null,drawn:[],sel:null};
const DAY_SECONDS=50,MAX_AGENTS=2600;
const hash=(a,b)=>{let x=(a*374761393+b*668265263)|0;x=(x^(x>>>13))*1274126177|0;return((x^(x>>>16))>>>0)/4294967296;};
const kmD=(a,b)=>Math.hypot((a[0]-b[0])*81.9,(a[1]-b[1])*111.2);
const routeCol=r=>!r?'#999':r.mode==='bus'?(r.kind==='sl'?TCOL.SL3:'#e8a400'):r.mode==='rail'?TCOL.CR:r.mode==='ferry'?TCOL.ferry:r.color;

// ---- geometry helpers (longitude/latitude) ----
function zoneCent(zi){if(CITY.cent0!==GEOS()){CITY.cent0=GEOS();CITY.cent=GEOS().map(g=>{let best=null,ba=0;for(const p of g.polys){let a=0,cx=0,cy=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const f=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=f;cx+=(p[j][0]+p[i][0])*f;cy+=(p[j][1]+p[i][1])*f;}a/=2;if(Math.abs(a)>ba){ba=Math.abs(a);best=[cx/(6*a),cy/(6*a)];}}return best;});}
  const g=GEOS().findIndex(x=>x.id===A.M.zones[zi].id);return CITY.cent[g]||[0,0];}
function zoneAtLL(x,y){const G=GEOS();for(const g of G)if(g.polys.some(p=>inPoly(x,y,p))){return A.M.zones.findIndex(z=>z.id===g.id);}return-1;}
function polyPath(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+kmD(pts[i-1],pts[i]));return{pts,cum,len:cum[cum.length-1]};}
function along(P,d){if(P.len<=0)return P.pts[0];d=Math.max(0,Math.min(P.len,d));let lo=0,hi=P.cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(P.cum[m]<=d)lo=m;else hi=m;}
  const a=P.pts[lo],b=P.pts[hi],s=P.cum[hi]-P.cum[lo],k=s>0?(d-P.cum[lo])/s:0;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}
// which place each vertex of a route's shape lies in
function vertexZones(r){const key=A.M.net+'|'+r.id;let v=CITY.vz.get(key);if(v)return v;v=r.pts.map(poly=>poly.map(([x,y])=>zoneAtLL(x,y)));CITY.vz.set(key,v);return v;}
// stations by line, with the place each is in
function stationsOf(line){if(!CITY.stn||CITY.stn.net!==A.M.net){CITY.stn={net:A.M.net,by:{}};if(typeof TRANSIT_STATIONS!=='undefined')for(const s of TRANSIT_STATIONS){const z=zoneAtLL(s.x,s.y);for(const l of s.l)(CITY.stn.by[l]=CITY.stn.by[l]||[]).push({n:s.n,p:[s.x,s.y],z});}}return CITY.stn.by[line]||[];}
// where to get on or off a line in a place, nearest a point: a real station if the line has them, otherwise the nearest point of its path
function stopNear(line,zi,pt){const S=stationsOf(line).filter(s=>s.z===zi);if(S.length){let b=S[0],bd=1e9;for(const s of S){const d=kmD(s.p,pt);if(d<bd){bd=d;b=s;}}return{p:b.p,name:b.n};}
  const r=ROUTE_BY[line];if(!r)return{p:zoneCent(zi)};const vz=vertexZones(r);let b=null,bd=1e9;r.pts.forEach((poly,pi)=>poly.forEach((q,i)=>{if(vz[pi][i]!==zi)return;const d=kmD(q,pt);if(d<bd){bd=d;b=q;}}));
  if(!b)r.pts.forEach(poly=>poly.forEach(q=>{const d=kmD(q,pt);if(d<bd){bd=d;b=q;}}));return{p:b||zoneCent(zi)};}
// the stretch of a line's real path between two points on it
function rideGeom(line,p,q){const r=ROUTE_BY[line];if(!r||!r.pts.length)return polyPath([p,q]);let best=null;
  r.pts.forEach((poly,pi)=>{let ia=0,ib=0,da=1e9,db=1e9;poly.forEach((v,i)=>{const x=kmD(v,p),y=kmD(v,q);if(x<da){da=x;ia=i;}if(y<db){db=y;ib=i;}});if(!best||da+db<best.s)best={s:da+db,pi,ia,ib};});
  const poly=r.pts[best.pi],mid=best.ia<=best.ib?poly.slice(best.ia,best.ib+1):poly.slice(best.ib,best.ia+1).reverse();return polyPath([p,...mid,q]);}
// fastest routes from one place, the same graph and weights the economy uses (walking to stops, waits, crowding, shutdowns)
function tree(M,src){const key=M.t+'|'+JSON.stringify(M.transit.status)+'|'+JSON.stringify(M.transit.policy||{})+'|'+M.net;if(CITY.treeKey!==key){CITY.treeKey=key;CITY.trees.clear();CITY.graph=transitGraph(M);}
  let T=CITY.trees.get(src);if(!T){T=dijkstraPrev(CITY.graph.adj,src);CITY.trees.set(src,T);}return T;}
// a trip as segments: walk to the station, wait, ride (one segment per line), change, walk to work
function transitTrip(M,home,work,hz,wz){const T=tree(M,hz),info=CITY.graph.info,seq=[];for(let v=wz;v!==hz;v=T.prev[v]){if(v<0)return null;seq.push(v);}seq.reverse();
  // first the legs: rides (line, from, to, minutes, wait) and direct walks
  const legs=[];let at=hz,ride=null;
  for(const v of seq){const e=T.via[v],l=e[2],w=e[1],a=info[at],b=info[v];
    if(l==='board'&&b.l){const L=netOf(M).lines[b.l]||{};ride={line:b.l,from:a.z,to:a.z,t:0,wait:(L.wait||0)*((M.crowd&&M.crowd[b.l])||1)*(M.transit.status[b.l]>=SHUTTLE?1.4:1)};}
    else if(l==='board'&&ride){legs.push(ride);ride=null;}
    else if(ride){ride.t+=w;ride.to=b.z;}
    else legs.push({line:l,from:a.z,to:b.z,t:w,direct:true});
    at=v;}
  const segs=[],push=(kind,P,dur,line,extra)=>segs.push(Object.assign({kind,P,dur:Math.max(0.5,dur),line},extra||{}));let pos=home;
  legs.forEach((g,i)=>{
    if(g.direct){const to=g.line==='walk'?zoneCent(g.to):stopNear(g.line,g.to,work).p;push(g.line==='walk'?'walk':'ride',g.line==='walk'?polyPath([pos,to]):rideGeom(g.line,stopNear(g.line,g.from,pos).p,to),g.t,g.line==='walk'?null:g.line);pos=to;return;}
    const on=stopNear(g.line,g.from,pos),next=legs[i+1],aim=next&&!next.direct?stopNear(next.line,next.from,zoneCent(g.to)).p:work,off=stopNear(g.line,g.to,aim);
    const walkMin=Math.max(1.5,kmD(pos,on.p)*1.3/4.8*60);push('walk',polyPath([pos,on.p]),Math.min(walkMin,18));
    push('wait',polyPath([on.p,on.p]),g.wait,g.line,{at:on.name});push('ride',rideGeom(g.line,on.p,off.p),g.t,g.line,{from:on.name,to:off.name});pos=off.p;});
  push('walk',polyPath([pos,work]),Math.min(18,Math.max(2,kmD(pos,work)*1.3/4.8*60)));return segs;}
function carTrip(home,work,min){const mx=(home[0]+work[0])/2+(work[1]-home[1])*0.15,my=(home[1]+work[1])/2-(work[0]-home[0])*0.15,pts=[];for(let i=0;i<=10;i++){const e=i/10;pts.push([(1-e)*(1-e)*home[0]+2*(1-e)*e*mx+e*e*work[0],(1-e)*(1-e)*home[1]+2*(1-e)*e*my+e*e*work[1]]);}
  return[{kind:'car',P:polyPath(pts),dur:Math.max(4,min)}];}
const finish=segs=>{let t=0;for(const s of segs){s.t0=t;t+=s.dur;s.t1=t;}return{segs,T:t};};
const reverseTrip=tr=>finish(tr.segs.slice().reverse().map(s=>Object.assign({},s,{P:polyPath(s.P.pts.slice().reverse()),from:s.to,to:s.from,kind:s.kind==='drop'?'pickup':s.kind})));
// rush hour on the roads: driving takes longer between about 7 and 9:30 and 4 and 6:30
const rushRoad=m=>{const a=(m-8*60)/55,b=(m-17.2*60)/60;return 1+0.35*Math.max(Math.exp(-a*a),Math.exp(-b*b));};

// ---- who goes where today ----
function buildAgents(){const M=A.M;if(!M.zones||!M.transit)return;if(!MAPM.dots||MAPM.dotsFor!==M)placeDots();
  const workers=M.hh.filter(h=>h.emp!==null&&h.firm&&h.firm.zone>=0&&h.zone>=0),step=Math.max(1,Math.ceil(workers.length/MAX_AGENTS)),out=[],day=CITY.day;
  const mon=(M.t-1)%12,schoolOn=mon!==6&&mon!==7;
  // childcare centers and schools: the region's education employers, by place
  const eduBy={};for(const f of M.firms){if(f.zone<0||SECTORS[f.sec||0].id!=='edu')continue;let g=MAPM.firmPts[f.id];if(!g)g=MAPM.firmPts[f.id]=randomIn(f.zone,f.id*2654435761+3);(eduBy[f.zone]=eduBy[f.zone]||[]).push(g);}
  for(const h of workers){if(h.uid%step&&!(typeof MS!=='undefined'&&MS.follow.has(h.uid)))continue;const f=h.firm;
    const remote=M.remoteOn&&hash(h.uid,day*7+1)<(REMOTE[f.sec||0]||0)*0.6;
    let g=MAPM.firmPts[f.id];if(!g)g=MAPM.firmPts[f.id]=randomIn(f.zone,f.id*2654435761+3);
    // most work days; hospitals, the airport and shops also run evening and overnight shifts
    const sid=SECTORS[f.sec||0].id,shiftP=sid==='health'?0.3:sid==='air'?0.3:sid==='retail'?0.25:0,sh=hash(h.uid,11)<shiftP?(hash(h.uid,12)<0.6?'eve':'night'):null;
    const home=dotFor(h).p,dep=sh==='eve'?14*60+hash(h.uid,day)*60:sh==='night'?21*60+30+hash(h.uid,day)*45:6*60+20+(hash(h.uid,day)+hash(h.uid,day+99))*95,mode=f.zone===h.zone?'walk':byTransit(M,h)?'transit':'car';
    if(remote){out.push({h,remote:true,home});continue;}
    // parents of small children drop them at childcare, and of school-age children at school, on the way
    const K=h.kids||[],kidCare=K.some(a=>a<5)?'childcare':schoolOn&&!sh&&K.some(a=>a>=5&&a<13)?'school':null;let from=home,pre=[];
    if(kidCare){const C=eduBy[h.zone]||[];let d=null,bd=1e9;for(const c of C){const x=kmD(c,home);if(x<bd){bd=x;d=c;}}if(!d||bd>3)d=randomIn(h.zone,h.uid*131+17);
      const km=kmD(home,d),drive=mode==='car';pre=[{kind:drive?'car':'walk',P:polyPath([home,d]),dur:Math.max(3,drive?km/25*60+2:Math.min(15,km*1.3/4.8*60))},{kind:'drop',P:polyPath([d,d]),dur:4,what:kidCare}];from=d;}
    let trip=null;
    if(mode==='transit'){const s=transitTrip(M,from,g,h.zone,f.zone);if(s&&s.length)trip=finish(pre.concat(s));}
    if(!trip&&mode!=='walk'&&M.ttc){const tt=(M.ttcT||M.ttc)[h.zone][f.zone]*rushRoad(dep);trip=finish(pre.concat(carTrip(from,g,tt)));}
    if(!trip)trip=finish(pre.concat([{kind:'walk',P:polyPath([from,g]),dur:8+hash(h.uid,5)*10}]));
    const hours=h.pt||h.ptx?4.5:sh?8:8.5+hash(h.uid,day+7)*1.2,back=reverseTrip(trip);
    if(back.segs[0]&&back.segs[0].kind==='car'){const tt=M.ttcT||M.ttc;if(tt)back.segs[0].dur=Math.max(4,tt[f.zone][h.zone]*rushRoad(dep+trip.T+hours*60));finish(back.segs);back.T=back.segs[back.segs.length-1].t1;}
    out.push({h,mode:trip.segs.some(s=>s.kind==='ride')?'transit':trip.segs.some(s=>s.kind==='car')?'car':'walk',dep,trip,back,ret:dep+trip.T+hours*60,home,work:g,kidCare,sh});}
  // people out of work or retired run errands in the middle of the day: a short walk to the shops and back
  const idle=M.hh.filter(h=>h.emp===null&&h.zone>=0&&h.uid%(step*6)===0);
  for(const h of idle){const home=dotFor(h).p,to=randomIn(h.zone,h.uid*31+day*977+7),dep=10*60+hash(h.uid,day+3)*360;const t=finish([{kind:'walk',P:polyPath([home,to]),dur:10+hash(h.uid,day)*15}]);
    out.push({h,mode:'errand',dep,trip:t,back:reverseTrip(t),ret:dep+t.T+25+hash(h.uid,day+4)*60,home,work:to});}
  CITY.agents=out;CITY.builtFor=M;CITY.builtT=M.t;
  if(CITY.sel!==null&&!out.some(a=>a.h.uid===CITY.sel))CITY.sel=null;
  // trains, buses and ferries: how many run on each route, and how fast they go
  const N=netOf(M);CITY.veh=TRANSIT_ROUTES.filter(r=>N.lines[r.id]||r.mode!=='bus'||GEOS().length<30).map(r=>{const kmh=r.mode==='rail'?55:r.mode==='subway'?(r.kind==='rapid'&&/^Green|Mattapan/.test(r.id)?18:32):r.mode==='ferry'?28:r.kind==='sl'?17:13;
    return{r,kmh,polys:r.pts.map(polyPath)};});}

// ---- the clock ----
function cityTick(dt,playing){if(!CITY.on||!playing)return;CITY.clock+=dt*1440/DAY_SECONDS*CITY.speed;
  if(CITY.clock>=1440){CITY.clock-=1440;CITY.day++;advance();CITY.agents=null;}
  if(!CITY.agents||CITY.builtFor!==A.M)buildAgents();}
function timeLabel(m){m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=Math.floor(m%60);return(h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?' am':' pm');}
const serviceLevel=m=>m<5*60?0.15:m<6.5*60?0.6:m<9.5*60?1:m<15.5*60?0.7:m<19*60?1:m<22*60?0.55:0.35;
// how dark it is: night from about 7:30 pm to 6 am, with dusk and dawn in between
function darkness(m){if(m>=7*60&&m<=18*60)return 0;if(m<6*60||m>19.5*60)return 1;if(m<7*60)return(7*60-m)/60;return(m-18*60)/90;}
function agentNow(a,m){if(a.remote)return null;for(const o of [0,-1440]){const dp=a.dep+o,rt=a.ret+o;if(m>=dp&&m<dp+a.trip.T)return{trip:a.trip,t:m-dp};if(m>=rt&&m<rt+a.back.T)return{trip:a.back,t:m-rt};}return null;}
const segAt=(trip,t)=>trip.segs.find(x=>t<x.t1)||trip.segs[trip.segs.length-1];

// ---- drawing ----
function cityShade(ctx){if(!CITY.on)return;const k=darkness(CITY.clock);if(k<=0)return;ctx.fillStyle=TOK.isDark?'#02050c':'#0b1630';ctx.globalAlpha=k*(TOK.isDark?0.5:0.42);ctx.fillRect(0,0,MAPM.w,MAPM.h);ctx.globalAlpha=1;}
function drawCity(ctx,M){if(!CITY.on||!CITY.agents)return;const m=CITY.clock,P=MAPM.proj,near=GEOS().length<30,zoom=MAPM.leaf?MAPM.leaf.getZoom()-10:Math.log2(VIEW.k||1),sc=near?1.35:clampv(0.75+zoom*0.25,0.75,1.6),st=M.transit.status,loads=M.loads||{};
  const S={move:0,ride:0,car:0,work:0,home:0,drop:0,lines:{}};CITY.drawn=[];
  // the followed household's whole day, underneath everything
  const selA=CITY.sel!==null?CITY.agents.find(a=>a.h.uid===CITY.sel):null;
  if(selA&&!selA.remote){ctx.save();ctx.lineCap='round';ctx.lineJoin='round';for(const tr of [selA.trip])for(const s of tr.segs){if(s.P.len<=0)continue;ctx.strokeStyle=s.kind==='ride'?routeCol(ROUTE_BY[s.line]):s.kind==='car'?'#5b6670':TOK['--ink'];ctx.lineWidth=s.kind==='ride'?5:3;ctx.globalAlpha=0.85;ctx.setLineDash(s.kind==='walk'?[2,4]:[]);
      ctx.beginPath();s.P.pts.forEach((q,i)=>{const[x,y]=P(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}ctx.restore();
    for(const[q,lab]of [[selA.home,'Home'],[selA.work,'Work']]){const[x,y]=P(q);ctx.fillStyle=TOK['--accent'];ctx.beginPath();ctx.arc(x,y,4.5,0,7);ctx.fill();ctx.font='600 11px "IBM Plex Sans", sans-serif';ctx.lineWidth=3;ctx.strokeStyle=TOK['--surface'];ctx.strokeText(lab,x+7,y-6);ctx.fillStyle=TOK['--ink'];ctx.fillText(lab,x+7,y-6);}}
  // vehicles; crowded lines' trains and buses get a red outline
  const lvl=serviceLevel(m);
  for(const v of CITY.veh){const r=v.r,f=st[r.id];if(f===0||lvl<=0)continue;const shuttle=f!==undefined&&f>=SHUTTLE;if(!near&&r.mode==='bus'&&zoom<1.5)continue;
    const headway=60/Math.max(0.5,r.peak*lvl),spd=v.kmh/60*(shuttle?0.55:1),gap=spd*headway;if(gap<=0)continue;const full=(loads[r.id]||0)*(lvl>=1?1:0.5)>0.95;
    const col=shuttle?'#f2c94c':routeCol(r),len=(r.mode==='rail'?9:r.mode==='subway'?7:5)*sc,wid=(r.mode==='bus'?2.4:3)*sc;
    for(const Pp of v.polys){if(Pp.len<0.3)continue;const n=Math.max(1,Math.floor(2*Pp.len/gap));for(let k=0;k<n;k++){let d=(m*spd+k*gap+(r.id.length*1.37))%(2*Pp.len);const back=d>Pp.len;if(back)d=2*Pp.len-d;
        const a=along(Pp,d),b=along(Pp,back?d-0.05:d+0.05),pa=P(a),pb=P(b);if(pa[0]<-20||pa[1]<-20||pa[0]>MAPM.w+20||pa[1]>MAPM.h+20)continue;
        const ang=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);ctx.save();ctx.translate(pa[0],pa[1]);ctx.rotate(ang);ctx.fillStyle=col;ctx.strokeStyle=full?TOK['--red']:TOK['--surface'];ctx.lineWidth=full?1.6:1;ctx.beginPath();ctx.rect(-len/2,-wid/2,len,wid);ctx.fill();ctx.stroke();
        if(darkness(m)>0.3){ctx.fillStyle='#fff6c8';ctx.fillRect(len/2-1.2,-wid/2+0.4,1.2,wid-0.8);}ctx.restore();}}}
  // people
  const rush=rushRoad(m);
  for(let i=0;i<CITY.agents.length;i++){const a=CITY.agents[i];if(a.remote){S.home++;continue;}const now=agentNow(a,m);
    if(!now){if(a.mode!=='errand'){if((m>=a.dep&&m<a.ret)||m<a.ret-1440)S.work++;else S.home++;}continue;}
    const s=segAt(now.trip,now.t),k=s.dur>0?(now.t-s.t0)/s.dur:1,p=P(along(s.P,s.P.len*k));S.move++;
    if(p[0]<-10||p[1]<-10||p[0]>MAPM.w+10||p[1]>MAPM.h+10)continue;CITY.drawn.push([p[0],p[1],i]);
    if(s.kind==='car'){S.car++;const q=P(along(s.P,Math.min(s.P.len,s.P.len*k+0.05)));ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));ctx.fillStyle=TOK.isDark?'#cfd6dc':'#5b6670';if(rush>1.2)ctx.fillStyle=TOK.isDark?'#e6b3a8':'#7a5a52';ctx.fillRect(-2.6*sc,-1.4*sc,5.2*sc,2.8*sc);
      if(darkness(m)>0.3){ctx.fillStyle='#fff3b0';ctx.fillRect(2.2*sc,-1.4*sc,1.2*sc,2.8*sc);}ctx.restore();continue;}
    if(s.kind==='ride'){S.ride++;S.lines[s.line]=(S.lines[s.line]||0)+1;ctx.fillStyle=routeCol(ROUTE_BY[s.line]);ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1;ctx.beginPath();ctx.arc(p[0],p[1],2.1*sc,0,7);ctx.fill();ctx.stroke();continue;}
    if(s.kind==='wait'){ctx.strokeStyle=(loads[s.line]||0)>0.95?TOK['--red']:TOK['--ink'];ctx.globalAlpha=0.55+0.35*Math.sin(m*3+a.h.uid);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p[0],p[1],2.4*sc,0,7);ctx.stroke();ctx.globalAlpha=1;continue;}
    if(s.kind==='drop'||s.kind==='pickup'){S.drop++;ctx.fillStyle=TOK['--mark'];ctx.beginPath();ctx.arc(p[0],p[1],2.6*sc,0,7);ctx.fill();continue;}
    ctx.fillStyle=a.mode==='errand'?TOK['--mark']:TOK['--ink'];ctx.globalAlpha=0.85;ctx.beginPath();ctx.arc(p[0],p[1],1.5*sc,0,7);ctx.fill();ctx.globalAlpha=1;}
  // the followed figure, ringed
  if(selA){const now=agentNow(selA,m);let q;if(now){const s=segAt(now.trip,now.t);q=P(along(s.P,s.P.len*(s.dur>0?(now.t-s.t0)/s.dur:1)));}else q=P(m>=selA.dep&&m<selA.ret&&!selA.remote?selA.work:selA.home);
    ctx.strokeStyle=TOK['--accent'];ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(q[0],q[1],9+2*Math.sin(m*2),0,7);ctx.stroke();}
  CITY.stats=S;renderCityHud();}
// click a figure to follow it
function cityPick(x,y){if(!CITY.on||!CITY.drawn.length)return false;let best=null,bd=12;for(const[px,py,i]of CITY.drawn){const d=Math.hypot(px-x,py-y);if(d<bd){bd=d;best=i;}}
  if(best===null)return false;CITY.sel=CITY.agents[best].h.uid;renderCityHud();return true;}
function followCard(M){const a=CITY.agents&&CITY.agents.find(x=>x.h.uid===CITY.sel);if(!a)return'';const h=a.h,f=h.firm,Z=M.zones,m=CITY.clock;
  const now=agentNow(a,m),seg=now&&segAt(now.trip,now.t);
  const doing=a.remote?'Working from home today':!now?(m>=a.dep&&m<a.ret?'At work':'At home'):seg.kind==='ride'?'On the '+(ROUTE_BY[seg.line]?ROUTE_BY[seg.line].name:seg.line)+(seg.to?' to '+seg.to:''):seg.kind==='wait'?'Waiting for the '+(ROUTE_BY[seg.line]?ROUTE_BY[seg.line].name:seg.line)+(seg.at?' at '+seg.at:'')+((M.loads&&M.loads[seg.line]||0)>0.95?' (trains are full)':''):seg.kind==='car'?'Driving'+(rushRoad(m)>1.2?' in rush-hour traffic':''):seg.kind==='drop'?'Dropping the children at '+(seg.what||'school'):seg.kind==='pickup'?'Picking up the children':'Walking';
  const lines=[...new Set((a.trip?a.trip.segs:[]).filter(s=>s.kind==='ride').map(s=>ROUTE_BY[s.line]?ROUTE_BY[s.line].name:s.line))];
  const rent=h.renter?(h.sub?'subsidized rent':withScale(()=>fmt$(h.rentL*h.size))+' rent'):h.mbal>0?withScale(()=>fmt$(h.mpay))+' mortgage':'owns outright';
  return'<div class="ch-follow"><b>'+esc(doing)+'</b><br>Lives in '+esc(Z[h.zone].name)+' ('+rent+'); works'+(h.rn?' as a nurse':'')+' at '+firmLabel(f)+' ('+esc(SECTORS[f.sec||0].name.split(',')[0].toLowerCase())+') in '+esc(Z[f.zone].name)+'.'+
    (a.remote?'':'<br>Leaves at '+timeLabel(a.dep)+(a.sh?' ('+(a.sh==='eve'?'evening':'night')+' shift)':'')+(a.kidCare?', via '+a.kidCare:'')+'; '+Math.round(a.trip.T)+' min '+(lines.length?'by '+esc(lines.join(', then ')):a.mode==='car'?'by car':'on foot')+'.')+
'</div>';}
function renderCityHud(){const el=$('cityhud');if(!el)return;if(!CITY.on){el.hidden=true;return;}el.hidden=false;const S=CITY.stats||{move:0,ride:0,car:0,work:0,home:0,drop:0,lines:{}},M=A.M,sc=M.zones?Math.round((PLACES[place].realHH||M.nh)/(M.nh0||M.nh)/10)*10:1;
  const top=Object.entries(S.lines).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,n])=>esc(ROUTE_BY[l]?ROUTE_BY[l].name:l)+' '+n).join(' · ');
  const full=Object.entries(M.loads||{}).filter(([,x])=>x>0.95).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,x])=>esc(ROUTE_BY[l]?ROUTE_BY[l].name:l)+' '+Math.round(x*100)+'%').join(' · ');
  const html='<div class="ch-time">'+timeLabel(CITY.clock)+' <span>'+esc(whenLong(M.t))+'</span></div><div class="ch-row"><b>'+S.move+'</b> on the move · <b>'+S.ride+'</b> on transit · <b>'+S.car+'</b> driving · <b>'+S.work+'</b> at work'+(S.drop?' · <b>'+S.drop+'</b> dropping off or picking up children':'')+(M.remoteOn&&CITY.agents?' · <b>'+CITY.agents.filter(a=>a.remote).length+'</b> working from home':'')+'</div>'+
    (top?'<div class="ch-row ch-mut">Busiest: '+top+'</div>':'')+(full?'<div class="ch-row ch-mut">Too full to board in the rush: '+full+'</div>':'')+
    (CITY.sel!==null?followCard(M):'<div class="ch-row ch-mut">Click a figure to follow them. Each figure ≈ '+(sc*Math.max(1,Math.ceil(M.hh.filter(h=>h.emp!==null).length/MAX_AGENTS))).toLocaleString('en-US')+' real commuters.</div>');
  // the text changes every frame; the buttons are built once so they stay clickable
  if(!el.querySelector('.ch-dyn')){el.innerHTML='<div class="ch-dyn"></div><div class="ch-btns ch-fbtns" hidden><button data-cfam>Follow this family</button><button data-cclose>Stop following</button></div><div class="ch-btns" role="group" aria-label="Day speed">'+[[0.5,'Slow'],[1,'Normal'],[3,'Fast']].map(([v,t])=>'<button data-cspeed="'+v+'">'+t+'</button>').join('')+'</div>';}
  const dyn=el.querySelector('.ch-dyn');if(dyn.dataset.h!==html){dyn.dataset.h=html;dyn.innerHTML=html;}
  el.querySelector('.ch-fbtns').hidden=CITY.sel===null;el.querySelectorAll('[data-cspeed]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.cspeed===CITY.speed)));}
function setCity(on){CITY.on=on;const b=$('b-city');if(b){b.setAttribute('aria-pressed',String(on));b.textContent=on?'■ Stop city view':'▶ City view';}
  let el=$('cityhud');if(!el){el=document.createElement('div');el.id='cityhud';el.className='cityhud';const host=$('map').parentNode;host.style.position=host.style.position||'relative';host.appendChild(el);
    el.addEventListener('click',e=>{const t=e.target.closest('[data-cspeed]');if(t){CITY.speed=+t.dataset.cspeed;renderCityHud();return;}
      if(e.target.closest('[data-cfam]')){const h=A.M.hh.find(x=>x.uid===CITY.sel);if(h)famFollow(h);return;}
      if(e.target.closest('[data-cclose]')){CITY.sel=null;renderCityHud();}});}
  if(on){CITY.agents=null;CITY.clock=Math.max(CITY.clock,5*60);if(!playing)$('b-play').click();}else CITY.sel=null;
  renderCityHud();MAPM.baseKey=null;}
