// ===== City view: a day in the life of the simulated region =====
// Each simulated working household leaves home in the morning, walks to a stop, waits, rides its lines (changing where the
// model's fastest route changes) or drives, and comes home in the evening. Trains, buses and ferries run along their real paths
// as often as the MBTA schedule says. Night falls; lines that are shut run shuttle buses. One day passes per month of the economy.
const CITY={on:false,clock:5*60,speed:1,day:0,agents:null,builtFor:null,veh:null,geo:new Map(),trees:new Map(),treeKey:null,cent:null,vz:new Map(),stats:null};
const DAY_SECONDS=50,MAX_AGENTS=2600;
const hash=(a,b)=>{let x=(a*374761393+b*668265263)|0;x=(x^(x>>>13))*1274126177|0;return((x^(x>>>16))>>>0)/4294967296;};
const kmD=(a,b)=>Math.hypot((a[0]-b[0])*81.9,(a[1]-b[1])*111.2);

// ---- geometry helpers (longitude/latitude) ----
function zoneCent(zi){if(!CITY.cent){CITY.cent=GEOS().map(g=>{let best=null,ba=0;for(const p of g.polys){let a=0,cx=0,cy=0;for(let i=0,j=p.length-1;i<p.length;j=i++){const f=p[j][0]*p[i][1]-p[i][0]*p[j][1];a+=f;cx+=(p[j][0]+p[i][0])*f;cy+=(p[j][1]+p[i][1])*f;}a/=2;if(Math.abs(a)>ba){ba=Math.abs(a);best=[cx/(6*a),cy/(6*a)];}}return best;});}
  const g=GEOS().findIndex(x=>x.id===A.M.zones[zi].id);return CITY.cent[g]||[0,0];}
function polyPath(pts){const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+kmD(pts[i-1],pts[i]));return{pts,cum,len:cum[cum.length-1]};}
function along(P,d){if(P.len<=0)return P.pts[0];d=Math.max(0,Math.min(P.len,d));let lo=0,hi=P.cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(P.cum[m]<=d)lo=m;else hi=m;}
  const a=P.pts[lo],b=P.pts[hi],s=P.cum[hi]-P.cum[lo],k=s>0?(d-P.cum[lo])/s:0;return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}
// which zone each vertex of a route's shape lies in (for cutting out the stretch between two places)
function vertexZones(r){let v=CITY.vz.get(r.id);if(v)return v;const G=GEOS(),idx=new Map(A.M.zones.map((z,i)=>[z.id,i]));
  v=r.pts.map(poly=>poly.map(([x,y])=>{for(const g of G){if(g.polys.some(p=>inPoly(x,y,p)))return idx.get(g.id);}return-1;}));CITY.vz.set(r.id,v);return v;}
// the stretch of a line's real path between two places
function legGeom(line,a,b){const k=line+'|'+a+'|'+b;let g=CITY.geo.get(k);if(g)return g;const r=ROUTE_BY[line];let pts=null;
  if(r&&r.pts.length){const vz=vertexZones(r);let best=null;
    r.pts.forEach((poly,pi)=>{const ia=[],ib=[];vz[pi].forEach((z,i)=>{if(z===a)ia.push(i);if(z===b)ib.push(i);});for(const i of ia)for(const j of ib){const d=Math.abs(i-j);if(!best||d<best.d)best={d,pi,i,j};}});
    if(best){const poly=r.pts[best.pi];pts=best.i<=best.j?poly.slice(best.i,best.j+1):poly.slice(best.j,best.i+1).reverse();}
    else{// fall back to the points of the shape nearest each place's centre
      const ca=zoneCent(a),cb=zoneCent(b);let bb=null;r.pts.forEach((poly,pi)=>{let ia=0,ib=0,da=1e9,db=1e9;poly.forEach((q,i)=>{const x=kmD(q,ca),y=kmD(q,cb);if(x<da){da=x;ia=i;}if(y<db){db=y;ib=i;}});if(!bb||da+db<bb.s)bb={s:da+db,pi,ia,ib};});
      const poly=r.pts[bb.pi];pts=bb.ia<=bb.ib?poly.slice(bb.ia,bb.ib+1):poly.slice(bb.ib,bb.ia+1).reverse();}}
  if(!pts||pts.length<2)pts=[zoneCent(a),zoneCent(b)];g=polyPath(pts);CITY.geo.set(k,g);return g;}
// fastest transit route from one place to every other, with the lines used (same graph and weights the economy uses)
function tree(M,src){const key=M.t+'|'+JSON.stringify(M.transit.status)+'|'+(M.transit.policy&&M.transit.policy.busLanes?1:0);if(CITY.treeKey!==key){CITY.treeKey=key;CITY.trees.clear();CITY.graph=transitGraph(M);}
  let T=CITY.trees.get(src);if(T)return T;const{adj}=CITY.graph,N=adj.length,d=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),via=new Array(N),done=new Uint8Array(N);d[src]=0;const heap=[[0,src]];
  while(heap.length){let bi=0;for(let i=1;i<heap.length;i++)if(heap[i][0]<heap[bi][0])bi=i;const[x,u]=heap[bi];heap[bi]=heap[heap.length-1];heap.pop();if(done[u])continue;done[u]=1;
    for(const[v,w,l]of adj[u]){const y=x+w;if(y<d[v]){d[v]=y;prev[v]=u;via[v]=[l,w];heap.push([y,v]);}}}
  T={prev,via};CITY.trees.set(src,T);return T;}
// a trip as segments: walk to the stop, wait, ride (one segment per line), change, walk to work
function transitTrip(M,home,work,hz,wz){const{prev,via}=tree(M,hz),info=CITY.graph.info,seq=[];for(let v=wz;v!==hz;v=prev[v]){if(v<0)return null;seq.push(v);}seq.reverse();
  const segs=[],push=(kind,P,dur,line)=>segs.push({kind,P,dur:Math.max(0.5,dur),line});let pos=home,at=hz,ride=null;
  const walkTo=(to,min)=>{push('walk',polyPath([pos,to]),min);pos=to;};
  for(const v of seq){const[l,w]=via[v],a=info[at],b=info[v];
    if(l==='board'&&b.l){ride={line:b.l,from:a.z,to:a.z,t:0,wait:w*2};}                 // at a stop, about to board
    else if(l==='board'&&ride){const G=legGeom(ride.line,ride.from,ride.to);walkTo(G.pts[0],segs.length?3:5);push('wait',polyPath([G.pts[0],G.pts[0]]),ride.wait);push('ride',G,ride.t,ride.line);pos=G.pts[G.pts.length-1];ride=null;} // getting off
    else if(ride){ride.t+=w;ride.to=b.z;}                                                 // riding on
    else{const G=l==='walk'?polyPath([pos,zoneCent(b.z)]):legGeom(l,a.z,b.z);if(l!=='walk')walkTo(G.pts[0],2);push(l==='walk'?'walk':'ride',G,w,l==='walk'?null:l);pos=G.pts[G.pts.length-1];}
    at=v;}
  walkTo(work,5);return segs;}
function carTrip(home,work,min){const mx=(home[0]+work[0])/2+(work[1]-home[1])*0.15,my=(home[1]+work[1])/2-(work[0]-home[0])*0.15,pts=[];for(let i=0;i<=10;i++){const e=i/10;pts.push([(1-e)*(1-e)*home[0]+2*(1-e)*e*mx+e*e*work[0],(1-e)*(1-e)*home[1]+2*(1-e)*e*my+e*e*work[1]]);}
  return[{kind:'car',P:polyPath(pts),dur:Math.max(4,min)}];}
const finish=segs=>{let t=0;for(const s of segs){s.t0=t;t+=s.dur;s.t1=t;}return{segs,T:t};};
const reverseTrip=tr=>finish(tr.segs.slice().reverse().map(s=>({kind:s.kind,line:s.line,dur:s.dur,P:polyPath(s.P.pts.slice().reverse())})));

// ---- who goes where today ----
function buildAgents(){const M=A.M;if(!M.zones||!M.transit)return;if(!MAPM.dots||MAPM.dotsFor!==M)placeDots();
  const workers=M.hh.filter(h=>h.emp!==null&&h.firm&&h.firm.zone>=0&&h.zone>=0),step=Math.max(1,Math.ceil(workers.length/MAX_AGENTS)),out=[],day=CITY.day;
  for(const h of workers){if(h.uid%step)continue;const f=h.firm;
    const remote=M.remoteOn&&hash(h.uid,day*7+1)<(REMOTE[f.sec||0]||0)*0.6;
    let g=MAPM.firmPts[f.id];if(!g)g=MAPM.firmPts[f.id]=randomIn(f.zone,f.id*2654435761+3);
    // most work days; hospitals, the airport and shops also run evening and overnight shifts
    const sid=SECTORS[f.sec||0].id,shiftP=sid==='health'?0.3:sid==='air'?0.3:sid==='retail'?0.25:0,sh=hash(h.uid,11)<shiftP?(hash(h.uid,12)<0.6?'eve':'night'):null;
    const home=dotFor(h).p,dep=sh==='eve'?14*60+hash(h.uid,day)*60:sh==='night'?21*60+30+hash(h.uid,day)*45:6*60+20+(hash(h.uid,day)+hash(h.uid,day+99))*95,mode=f.zone===h.zone?'walk':byTransit(M,h)?'transit':'car';
    if(remote){out.push({h,remote:true,home});continue;}
    let trip=null;
    if(mode==='transit'){const s=transitTrip(M,home,g,h.zone,f.zone);if(s&&s.length)trip=finish(s);}
    if(!trip&&mode!=='walk'&&M.ttc)trip=finish(carTrip(home,g,M.ttc[h.zone][f.zone]));
    if(!trip)trip=finish([{kind:'walk',P:polyPath([home,g]),dur:8+hash(h.uid,5)*10}]);
    const hours=h.pt?4.5:sh?8:8.5+hash(h.uid,day+7)*1.2;
    out.push({h,mode:trip.segs.some(s=>s.kind==='ride')?'transit':trip.segs[0].kind==='car'?'car':'walk',dep,trip,back:reverseTrip(trip),ret:dep+trip.T+hours*60,home,work:g});}
  // people out of work or retired run errands in the middle of the day: a short walk to the shops and back
  const idle=M.hh.filter(h=>h.emp===null&&h.zone>=0&&h.uid%(step*6)===0);
  for(const h of idle){const home=dotFor(h).p,to=randomIn(h.zone,h.uid*31+day*977+7),dep=10*60+hash(h.uid,day+3)*360;const t=finish([{kind:'walk',P:polyPath([home,to]),dur:10+hash(h.uid,day)*15}]);
    out.push({h,mode:'errand',dep,trip:t,back:reverseTrip(t),ret:dep+t.T+25+hash(h.uid,day+4)*60,home,work:to});}
  CITY.agents=out;CITY.builtFor=M;CITY.builtT=M.t;
  // trains, buses and ferries: how many run on each route, and how fast they go
  const N=netOf(M);CITY.veh=TRANSIT_ROUTES.filter(r=>N.lines[r.id]||r.mode!=='bus'||GEOS().length<30).map(r=>{const kmh=r.mode==='rail'?55:r.mode==='subway'?(r.kind==='rapid'&&/^Green|Mattapan/.test(r.id)?18:32):r.mode==='ferry'?28:r.kind==='sl'?17:13;
    return{r,kmh,polys:r.pts.map(polyPath)};});}

// ---- the clock ----
function cityTick(dt,playing){if(!CITY.on)return;if(!playing)return;const before=CITY.clock;CITY.clock+=dt*1440/DAY_SECONDS*CITY.speed;
  if(CITY.clock>=1440){CITY.clock-=1440;CITY.day++;advance();CITY.agents=null;}
  if(!CITY.agents||CITY.builtFor!==A.M)buildAgents();}
function timeLabel(m){const h=Math.floor(m/60)%24,mm=Math.floor(m%60);return(h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?' am':' pm');}
const serviceLevel=m=>m<5*60?0.15:m<6.5*60?0.6:m<9.5*60?1:m<15.5*60?0.7:m<19*60?1:m<22*60?0.55:0.35;
// how dark it is: night from about 7:30 pm to 6 am, with dusk and dawn in between
function darkness(m){if(m>=7*60&&m<=18*60)return 0;if(m<6*60||m>19.5*60)return 1;if(m<7*60)return(7*60-m)/60;return(m-18*60)/90;}

// ---- drawing ----
function cityShade(ctx){if(!CITY.on)return;const k=darkness(CITY.clock);if(k<=0)return;ctx.fillStyle=TOK.isDark?'#02050c':'#0b1630';ctx.globalAlpha=k*(TOK.isDark?0.5:0.42);ctx.fillRect(0,0,MAPM.w,MAPM.h);ctx.globalAlpha=1;}
function drawCity(ctx,M){if(!CITY.on||!CITY.agents)return;const m=CITY.clock,P=MAPM.proj,near=GEOS().length<30,zoom=MAPM.leaf?MAPM.leaf.getZoom()-10:Math.log2(VIEW.k||1),sc=near?1.35:clampv(0.75+zoom*0.25,0.75,1.6),st=M.transit.status;
  const S={move:0,ride:0,car:0,work:0,home:0,lines:{}};
  // vehicles
  const lvl=serviceLevel(m);
  for(const v of CITY.veh){const r=v.r,f=st[r.id];if(f===0||lvl<=0)continue;const shuttle=f!==undefined&&f>=SHUTTLE;if(!near&&r.mode==='bus'&&zoom<1.5)continue;
    const headway=60/Math.max(0.5,r.peak*lvl),spd=v.kmh/60*(shuttle?0.55:1),gap=spd*headway;if(gap<=0)continue;
    const col=shuttle?'#f2c94c':r.mode==='bus'?(r.kind==='sl'?TCOL.SL3:'#e8a400'):r.mode==='rail'?TCOL.CR:r.mode==='ferry'?TCOL.ferry:r.color,len=(r.mode==='rail'?9:r.mode==='subway'?7:5)*sc,wid=(r.mode==='bus'?2.4:3)*sc;
    for(const Pp of v.polys){if(Pp.len<0.3)continue;const n=Math.max(1,Math.floor(2*Pp.len/gap));for(let k=0;k<n;k++){let d=(m*spd+k*gap+(r.id.length*1.37))%(2*Pp.len);const back=d>Pp.len;if(back)d=2*Pp.len-d;
        const a=along(Pp,d),b=along(Pp,back?d-0.05:d+0.05),pa=P(a),pb=P(b);if(pa[0]<-20||pa[1]<-20||pa[0]>MAPM.w+20||pa[1]>MAPM.h+20)continue;
        const ang=Math.atan2(pb[1]-pa[1],pb[0]-pa[0]);ctx.save();ctx.translate(pa[0],pa[1]);ctx.rotate(ang);ctx.fillStyle=col;ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1;ctx.beginPath();ctx.rect(-len/2,-wid/2,len,wid);ctx.fill();ctx.stroke();
        if(darkness(m)>0.3){ctx.fillStyle='#fff6c8';ctx.fillRect(len/2-1.2,-wid/2+0.4,1.2,wid-0.8);}ctx.restore();}}}
  // people
  for(const a of CITY.agents){if(a.remote){S.home++;continue;}let trip=null,t=0;
    for(const o of [0,-1440]){const dp=a.dep+o,rt=a.ret+o;if(m>=dp&&m<dp+a.trip.T){trip=a.trip;t=m-dp;break;}if(m>=rt&&m<rt+a.back.T){trip=a.back;t=m-rt;break;}}
    if(!trip){if(a.mode!=='errand'){if((m>=a.dep&&m<a.ret)||m<a.ret-1440)S.work++;else S.home++;}continue;}
    const s=trip.segs.find(x=>t<x.t1)||trip.segs[trip.segs.length-1],k=s.dur>0?(t-s.t0)/s.dur:1,p=P(along(s.P,s.P.len*k));if(p[0]<-10||p[1]<-10||p[0]>MAPM.w+10||p[1]>MAPM.h+10){S.move++;continue;}
    S.move++;
    if(s.kind==='car'){S.car++;const q=P(along(s.P,Math.min(s.P.len,s.P.len*k+0.05)));ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(Math.atan2(q[1]-p[1],q[0]-p[0]));ctx.fillStyle=TOK.isDark?'#cfd6dc':'#5b6670';ctx.fillRect(-2.6*sc,-1.4*sc,5.2*sc,2.8*sc);
      if(darkness(m)>0.3){ctx.fillStyle='#fff3b0';ctx.fillRect(2.2*sc,-1.4*sc,1.2*sc,2.8*sc);}ctx.restore();continue;}
    if(s.kind==='ride'){S.ride++;S.lines[s.line]=(S.lines[s.line]||0)+1;const r=ROUTE_BY[s.line];ctx.fillStyle=r?(r.mode==='bus'?(r.kind==='sl'?TCOL.SL3:'#e8a400'):r.mode==='rail'?TCOL.CR:r.mode==='ferry'?TCOL.ferry:r.color):'#999';ctx.strokeStyle=TOK['--surface'];ctx.lineWidth=1;ctx.beginPath();ctx.arc(p[0],p[1],2.1*sc,0,7);ctx.fill();ctx.stroke();continue;}
    if(s.kind==='wait'){ctx.strokeStyle=TOK['--ink'];ctx.globalAlpha=0.55+0.35*Math.sin(m*3+a.h.uid);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(p[0],p[1],2.4*sc,0,7);ctx.stroke();ctx.globalAlpha=1;continue;}
    ctx.fillStyle=a.mode==='errand'?TOK['--mark']:TOK['--ink'];ctx.globalAlpha=0.85;ctx.beginPath();ctx.arc(p[0],p[1],1.5*sc,0,7);ctx.fill();ctx.globalAlpha=1;}
  CITY.stats=S;renderCityHud();}
function renderCityHud(){const el=$('cityhud');if(!el)return;if(!CITY.on){el.hidden=true;return;}el.hidden=false;const S=CITY.stats||{move:0,ride:0,car:0,work:0,home:0,lines:{}},M=A.M,sc=M.zones?Math.round((PLACES[place].realHH||M.nh)/(M.nh0||M.nh)/10)*10:1;
  const top=Object.entries(S.lines).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([l,n])=>esc(ROUTE_BY[l]?ROUTE_BY[l].name:l)+' '+n).join(' · ');
  const html='<div class="ch-time">'+timeLabel(CITY.clock)+' <span>'+esc(whenLong(M.t))+'</span></div><div class="ch-row"><b>'+S.move+'</b> on the move · <b>'+S.ride+'</b> on transit · <b>'+S.car+'</b> driving · <b>'+S.work+'</b> at work'+(M.remoteOn?' · <b>'+CITY.agents.filter(a=>a.remote).length+'</b> working from home':'')+'</div>'+
    (top?'<div class="ch-row ch-mut">Busiest: '+top+'</div>':'')+'<div class="ch-row ch-mut">Each figure ≈ '+(sc*Math.max(1,Math.ceil(M.hh.filter(h=>h.emp!==null).length/MAX_AGENTS))).toLocaleString('en-US')+' real commuters</div>'+
    '<div class="ch-btns" role="group" aria-label="Day speed">'+[[0.5,'Slow'],[1,'Normal'],[3,'Fast']].map(([v,t])=>'<button data-cspeed="'+v+'" aria-pressed="'+(CITY.speed===v)+'">'+t+'</button>').join('')+'</div>';
  if(el.dataset.h!==html){el.dataset.h=html;el.innerHTML=html;}}
function setCity(on){CITY.on=on;const b=$('b-city');if(b){b.setAttribute('aria-pressed',String(on));b.textContent=on?'■ Stop city view':'▶ City view';}
  let el=$('cityhud');if(!el){el=document.createElement('div');el.id='cityhud';el.className='cityhud';const host=$('map').parentNode;host.style.position=host.style.position||'relative';host.appendChild(el);
    el.addEventListener('click',e=>{const t=e.target.closest('[data-cspeed]');if(t){CITY.speed=+t.dataset.cspeed;el.dataset.h='';renderCityHud();}});}
  if(on){CITY.agents=null;CITY.clock=Math.max(CITY.clock,5*60);if(!playing)$('b-play').click();}
  renderCityHud();MAPM.baseKey=null;}
