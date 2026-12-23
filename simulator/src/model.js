// ===== Agent-based economy model =====
const NH=1000, NF0=50, MONEY=5000; // one model unit of money = $5,000 (NH and NF0 are the defaults; a model can be bigger)
// ---- industries: who buys from each (households, government, the rest of the world) ----
const SECTORS=[
 {id:'health',name:'Health care',gov:0.25,exp:0.15},
 {id:'edu',name:'Education',gov:0.30,exp:0.13},
 {id:'prof',name:'Tech, finance and professional services',gov:0.05,exp:0.36},
 {id:'retail',name:'Shops, restaurants and entertainment',gov:0,exp:0.07},
 {id:'build',name:'Construction',gov:0.20,exp:0},
 {id:'make',name:'Manufacturing',gov:0,exp:0.15},
 {id:'sea',name:'Maritime: fishing, seafood and the port',gov:0,exp:0.09},
 {id:'other',name:'Government, logistics and other services',gov:0.20,exp:0.05},
 {id:'air',name:'Logan Airport, hotels and tourism',gov:0,exp:0.12}];
const RETW=0.3,HEALTH=0,RETAIL=3,NS=SECTORS.length,US_MIX=[0.14,0.09,0.21,0.18,0.06,0.09,0.005,0.195,0.03];
// rough share of each coastal place's homes exposed to coastal flooding today (illustrative estimates, not official flood maps)
const FLOOD={hull:0.4,winthrop:0.22,revere:0.15,newbury:0.25,salisbury:0.2,scituate:0.15,marshfield:0.1,nahant:0.15,chelsea:0.08,eastboston:0.15,charlestown:0.08,northend:0.05,downtown:0.06,boston:0.06,quincy:0.08,
  duxbury:0.08,cohasset:0.08,hingham:0.05,ipswich:0.05,lynn:0.03,swampscott:0.03,marblehead:0.03,salem:0.04,gloucester:0.04,rockport:0.03,beverly:0.02,newburyport:0.02,manchester:0.04,essex:0.05,rowley:0.04,
  everett:0.03,cambridge:0.02,weymouth:0.03,braintree:0.01,kingston:0.03,plymouth:0.03,wareham:0.06,newbedford:0.03,fallriver:0.01,backbay:0.02,southend:0.02,westend:0.02,somerville:0.01,medford:0.01,malden:0.01,saugus:0.03,lynnfield:0};
const IMPORT=0.12;
// ---- people: ages, children, retirement, newcomers ----
// age of the head of household (roughly Massachusetts): 22-34, 35-44, 45-54, 55-64, 65-74, 75-90
const AGE_BANDS=[[22,35,0.19],[35,45,0.17],[45,55,0.18],[55,65,0.2],[65,75,0.15],[75,90,0.11]];
// share of each industry's work that can be done from home some days (same order as SECTORS)
const REMOTE=[0.1,0.2,0.65,0,0,0.05,0,0.25,0.05];
// places where newcomers from abroad have tended to settle first
const GATEWAY={chelsea:4,eastboston:4,revere:3,everett:3,lynn:3,lawrence:3,malden:3,framingham:2,quincy:2,brockton:2,lowell:2,newbedford:2,fallriver:2,boston:2,worcester:2,somerville:1.5,cambridge:1.5,winthrop:0.8,waltham:1.5,salem:1.5,randolph:1.5,roxbury:2};
const TOWNW=SECTORS.map(x=>x.id==='edu'?0.55:x.id==='other'?0.45:0); // what town budgets buy: schools and town services
const BUILD_MONTHS=12,CAP0={rapid:0.05,rail:0.04,adjacent:0.03,small:0.02}; // share of household spending that goes to goods and services from outside; exports pay for it
const sumv=a=>a.reduce((x,y)=>x+y,0),normv=a=>{const t=sumv(a)||1;return a.map(v=>v/t);};
// a weighted pick from running totals (binary search): the same draw as pickW, for long lists
function pickC(cum){const x=rnd()*cum[cum.length-1];let lo=0,hi=cum.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cum[m]>x)hi=m;else lo=m+1;}return lo;}
function pickW(w,tot){let x=rnd()*(tot===undefined?sumv(w):tot);for(let i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return w.length-1;}
const fmt$=v=>'$'+Math.round(v*((CUR&&CUR.money)||MONEY)).toLocaleString('en-US');
// where the central bank and wage setters think full employment is, and how many openings a job seeker looks at each month
let U_STAR=0.04,SEARCH=5,PH=0,SAV0=2.6;
// the corridor's normal unemployment is higher: it includes Roxbury and Chelsea, where joblessness runs above the region's
const uStar=M=>M.net==='corridor'?U_STAR+0.01:U_STAR;
// childcare: average Massachusetts center prices a month in 2026 dollars (infant, toddler, preschool; Playground's 2026 survey); pricier where rents are high
const CARE$=[2006,1806,1429];
function careCost(M,h){const K=h.kids;if(!K||!K.length)return 0;let c=0;for(const a of K){if(a<1.5)c+=CARE$[0];else if(a<3)c+=CARE$[1];else if(a<5)c+=CARE$[2];}if(!c)return 0;
  const f=M.zones&&M.zones[h.zone]?clampv(M.zones[h.zone].rent0*M.money/2000,0.8,1.5):1;return c*f/M.money*(M.cpi/(M.cpi0||M.cpi));}
// the share of a household's work a parent keeps after cutting back for the children
const PT_SHARE=0.5;
// statewide, part of the income gap between places is lower local wages and prices (western Massachusetts), not skill: places' skill gaps are damped
let SKILL_EXP_MA=0.6;
// a firm's name: hospitals carry their real names; other employers are numbered
// invented business names, steady for each firm (real hospitals keep their real names)
const FIRM_PRE=['Harborview','Northgate','Seaview','Elm Street','Bellwether','Granite','Old Ferry','Copper Kettle','Bay State','Pine Hill','Union Square','Riverbend','Lantern','Keystone','Saltmeadow','Front Street','Two Bridges','Tidewater','Blue Door','Crescent','Ironside','Maple Row','Hilltop','Marina','Clearwater','Red Brick','Fairmount','Wharf Street','Saltbox','Oak & Anchor'];
const FIRM_NOUN={health:['Home Care','Family Clinic','Rehab','Dental','Pharmacy','Health Partners'],edu:['Learning Center','Academy','Tutoring','Early Learning','Language School'],prof:['Consulting','Analytics','Software','Accounting','Design Studio','Partners'],
  retail:['Market','Café','Bakery','Grill','Hardware','Variety','Taquería','Pizza'],build:['Builders','Construction','Roofing','Electric','Plumbing'],make:['Fabrication','Manufacturing','Foods','Printing','Metalworks'],
  sea:['Seafood','Fish Co.','Marine','Shipping','Docks'],other:['Logistics','Freight','Cleaning','Security','Services','Laundry'],air:['Hotel','Inn','Airport Parking','Catering','Travel']};
const firmLabel=f=>{if(!f)return'a local employer';if(f.name)return f.name;const sec=SECTORS[f.sec]?SECTORS[f.sec].id:'other',nn=FIRM_NOUN[sec]||FIRM_NOUN.other,i=(f.id*2654435761)>>>0;return FIRM_PRE[i%FIRM_PRE.length]+' '+nn[(i>>>8)%nn.length];};
// ---- nurses: about 30% of hospital and clinic staff are registered nurses (more under safe-staffing ratios) ----
const RN_SHARE=0.30,RN_RATIOS=1.15,NCLEX_PASS=0.9,NURSE_YEARS=2;
const isHealth=f=>!!f&&SECTORS[f.sec||0].id==='health';
// a registered nurse at a hospital is paid extra while nurses are short (up to 36% more at the worst gap)
const rnPrem=(M,f,h)=>h.rn&&isHealth(f)?1+0.6*(M.nurseGap||0):1;
// give the health employers in each place the names of its hospitals, largest first; tag registered nurses among their staff
// names only, no random numbers: loading an older save that lacks the names reuses this
function nameHospitals(M){if(M.zones&&typeof HOSPITALS!=='undefined'){const geo=isTowns(M)?'town':'cor';
    M.zones.forEach((z,zi)=>{const hs=HOSPITALS.filter(h=>h[geo]===z.id).sort((a,b)=>b.beds-a.beds);if(!hs.length)return;
      const fs=M.firms.filter(f=>f.zone===zi&&isHealth(f)).sort((a,b)=>b.workers.length-a.workers.length);hs.forEach((h,k)=>{const f=fs[k];if(f){f.name=h.n;f.short=h.s;f.beds=h.beds;}});});}}
function initHealth(M){M.healthInit=1;nameHospitals(M);
  for(const f of M.firms){if(!isHealth(f))continue;const ws=f.workers.filter(h=>h.skill>=0.6).sort((a,b)=>b.skill-a.skill),k=Math.round(f.workers.length*RN_SHARE*0.92);for(const h of ws.slice(0,k))h.rn=1;}
  // some nurses work outside health care, or between jobs
  for(const h of M.hh)if(!h.rn&&!h.ret&&h.skill>=0.9&&!(h.firm&&isHealth(h.firm))&&rnd()<0.02)h.rn=1;
  M.nstud=M.nstud||[];}
function nurses(M,P,t,aws){if(!M.healthInit)initHealth(M);
  const share=RN_SHARE*(P.ratios?RN_RATIOS:1);let need=0,have=0,rnWage=0,rnN=0;
  for(const f of M.firms){if(!isHealth(f))continue;const slots=f.workers.length+Math.max(0,f.vac||0);let rn=0;for(const h of f.workers)if(h.rn){have++;rn++;rnWage+=h.wage||0;rnN++;}need+=share*slots;
    // a hospital keeps its nursing posts for nurses: other applicants only fill the other posts
    f.rnOpen=Math.max(0,share*slots-rn);f.otherOpen=Math.max(0,(1-share)*slots-(f.workers.length-rn));}
  const gap=need>0?clampv(1-have/need,0,0.6):0;M.nurseGap=gap;M.nursesWorking=have;M.nursesNeeded=need;M.rnAll=M.hh.filter(h=>h.rn).length;
  // travel nurses fill about half the gap, at about twice a staff nurse's pay (the agencies are mostly outside the region); the rest means closed beds
  const avgRN=rnN?rnWage/rnN:aws*1.2;M.travelNurses=0.5*gap*need;M.travelSpend=M.travelNurses*avgRN*2;
  // a governor's lasting effects on health care (the uninsured drag, set in govMonth) apply here, before production
  M.healthCap=(1-0.5*gap)*(M.govHealth||1);
  // nursing school: about 6% of the nursing workforce a year starts a two-year program, more with state support; graduates take the NCLEX-RN
  const rate=0.045*(P.nursing?1.7:1)/12,want=rate*Math.max(20,M.rnAll);let n=Math.floor(want+rnd());const inSchool=new Set(M.nstud.map(x=>x.uid));
  if(n>0){const pool=M.hh.filter(h=>!h.rn&&!h.ret&&h.age>=18&&h.age<40&&h.skill>=0.65&&!inSchool.has(h.uid));while(n-->0&&pool.length){const h=pool.splice(Math.floor(rnd()*pool.length),1)[0];M.nstud.push({uid:h.uid,t:t,extra:P.nursing&&rnd()<0.41?1:0});story(h,t,'Started a two-year nursing program');}}
  const by=new Map(M.hh.map(h=>[h.uid,h]));M.nstud=M.nstud.filter(x=>{const h=by.get(x.uid);if(!h)return false;if(t-x.t<NURSE_YEARS*12)return true;
    if(rnd()<(x.retry?0.65:NCLEX_PASS)){h.rn=1;M.newRN=(M.newRN||0)+1;M.nclexPass=(M.nclexPass||0)+1;story(h,t,'Passed the NCLEX-RN and became a registered nurse');if(h.firm&&!isHealth(h.firm)&&rnd()<0.6)fire(M,h,'Left '+firmLabel(h.firm)+' to start work as a nurse');return false;}
    M.nclexFail=(M.nclexFail||0)+1;if(x.retry){story(h,t,'Did not pass the NCLEX-RN again, and left nursing');return false;}story(h,t,'Did not pass the NCLEX-RN the first time; studying to retake it');x.retry=1;x.t=t-NURSE_YEARS*12+3;return true;});
  M.nurseSpend=P.nursing?M.nstud.filter(x=>x.extra).length*20000/12/M.money*(M.cpi/(M.cpi0||M.cpi)):0;}
// each month, the chance a case three months behind ends in an eviction (most filings settle or are dismissed)
// each month a filed case is open: judgment and eviction, or a settlement with a payment plan
let EVICT=0.07,FILE_P=0.12,SETTLE_P=0.4;
const SPEND_K=0.94;
const DEFAULTS={nursing:false,ratios:false,cordon:false,rentcap:false,counsel:false,childcare:false,eitc:false,snap:false,vouchers:false,dorms:false,freecc:false,convert:false,arrivals:1,remote:false,auto:true,rate:3,incomeTax:15,corpTax:21,gov:20,benefit:40,ubi:0,minWage:40,freeFares:false,busLanes:false,mbta3a:false,override:false,training:false,seas:false,seawall:false};
// MBTA Communities Act (Section 3A): multifamily zoning capacity as a share of each town's housing stock, by community type
const CAP3A={rapid:0.25,rail:0.15,adjacent:0.10,small:0.05};
// ---- transit networks: every MBTA route from the MBTA's own schedule (data/routes.js), plus walking in the corridor and,
// in Greater Boston, regional buses and rides between neighboring towns that no MBTA route links ----
const LINES={walk:'Walking',local:'Regional buses and rides'};
const WALK=[['beaconhill','westend',10],['beaconhill','downtown',10],['northend','downtown',8],['northend','westend',10],['southend','backbay',12],['southend','downtown',18],
 ['fenway','backbay',15],['fenway','longwood',12],['longwood','missionhill',8],['missionhill','roxbury',15],['roxbury','southend',20],['charlestown','westend',20],
 ['chelsea','everett',20],['somerville','cambridge',18],['charlestown','somerville',20],['cambridge','backbay',25]].map(e=>[...e,'walk']);
const SHUTTLE=2.5; // shut lines run replacement shuttle buses, as the MBTA does
const MAXCOMMUTE=60;
const ROUTES_DATA=typeof TRANSIT_ROUTES!=='undefined'?TRANSIT_ROUTES:[];
const ROUTE_BY=Object.fromEntries(ROUTES_DATA.map(r=>[r.id,r]));
const lineOf=(r,lanes)=>({name:r.name,wait:r.wait,kind:r.mode==='subway'?'rapid':r.mode,bus:r.mode==='bus'?r.kind:undefined,lanes:!!lanes,color:r.color});
// a network: lines (with an average wait to board), transit edges between zones, and optionally roads for drivers
// corridor roads: off-peak driving minutes between neighboring places (the Tobin Bridge, the harbor tunnels, Storrow, Mass Ave...), all in the congested core
const ROAD_COR=[['chelsea','eastboston',8],['chelsea','charlestown',7],['eastboston','northend',6],['eastboston','downtown',8],['charlestown','westend',6],['charlestown','northend',6],['westend','northend',4],['westend','beaconhill',4],
 ['northend','downtown',4],['beaconhill','downtown',4],['beaconhill','backbay',5],['downtown','southend',6],['downtown','backbay',7],['backbay','southend',4],['backbay','fenway',5],['fenway','longwood',4],['longwood','missionhill',4],
 ['missionhill','roxbury',5],['roxbury','southend',6],['longwood','roxbury',6],['fenway','missionhill',5],
 ['chelsea','everett',6],['chelsea','revere',7],['eastboston','revere',8],['eastboston','winthrop',9],['revere','winthrop',8],['revere','everett',9],['revere','malden',10],['everett','malden',6],
 ['everett','charlestown',8],['everett','somerville',9],['malden','somerville',11],['somerville','charlestown',6],['somerville','cambridge',6],['cambridge','westend',7],['cambridge','backbay',8],['cambridge','fenway',9],['cambridge','charlestown',9]].map(e=>[...e,1]);
// minutes to find and walk from parking (and what it costs, in time)
const PARK_COR={downtown:15,backbay:12,northend:12,beaconhill:12,westend:10,fenway:8,longwood:12,southend:8,missionhill:6,charlestown:5,eastboston:4,chelsea:3,roxbury:3,cambridge:8,somerville:5,malden:3,everett:3,revere:3,winthrop:2};
// a congestion charge for driving into the core: these places, $12 a weekday
// the share of cross-town commuters who drive when roads are as busy as usual (the model's own baseline)
const DRIVE_REF={corridor:0.38,gb:0.86,ma:0.9};
const CORDON={corridor:['downtown','backbay','northend','westend','beaconhill'],gb:['boston'],ma:['boston']},CORDON$=12;
const NETS={corridor:{key:'cor',max:60,road:ROAD_COR,park:PARK_COR,lines:Object.assign({walk:{name:'Walking',wait:0,kind:'walk'}},Object.fromEntries(ROUTES_DATA.filter(r=>r.cor.length).map(r=>[r.id,lineOf(r,r.id==='111'||r.id==='SL3')]))),
  edges:WALK.concat(ROUTES_DATA.flatMap(r=>r.cor.map(([a,b,m])=>[a,b,m,r.id]))),alias:{}}};
// town networks (Greater Boston, or all of Massachusetts): MBTA routes from the schedule, and regional buses and rides between
// neighboring towns that no MBTA bus links (at regional-bus speed); roads between neighboring towns
function townNet(D,key){const pk=(a,b)=>a<b?a+'|'+b:b+'|'+a,busPairs=new Set(ROUTES_DATA.filter(r=>r.mode==='bus').flatMap(r=>(r[key]||[]).map(([a,b])=>pk(a,b))));
  const local=D.edges.filter(e=>(e[3]==='bus'||e[3]==='local')&&!busPairs.has(pk(e[0],e[1]))).map(e=>e[3]==='bus'?[e[0],e[1],Math.round(e[2]*13/18*10)/10,'local']:e);
  const lines={local:Object.assign({},D.lines.local,{kind:'bus'})};for(const r of ROUTES_DATA)if((r[key]||[]).length)lines[r.id]=lineOf(r,r.mode==='bus');
  return{key,max:80,park:{boston:10,cambridge:8,somerville:5,brookline:5},alias:{},lines,edges:local.concat(ROUTES_DATA.flatMap(r=>(r[key]||[]).map(([a,b,m])=>[a,b,m,r.id]))),road:D.road};}
if(typeof NET_GB!=='undefined')NETS.gb=townNet(NET_GB,'gb');
if(typeof NET_MA!=='undefined')NETS.ma=townNet(NET_MA,'ma');
// places made of whole towns (Greater Boston and Massachusetts), as opposed to the corridor's neighborhoods
const isTowns=M=>M.net==='gb'||M.net==='ma';
const geoKey=N=>N.key||'cor';
const isBus=(M,l)=>{const L=netOf(M).lines[l];return!!(L&&L.kind==='bus'&&l!=='local');};
function netOf(M){return NETS[M.net||'corridor']||NETS.corridor;}
function lineName(M,l){const L=netOf(M).lines[l];return L?L.name:(LINES[l]||l);}
const MAXC_BY={};function maxC(M){const k=M.net||'corridor';let v=MAXC_BY[k];if(v===undefined)v=MAXC_BY[k]=netOf(M).max||MAXCOMMUTE;return v;}
// one-source shortest paths that remember how each node was reached (for following people's routes)
function dijkstraPrev(adj,src){const N=adj.length,d=new Float64Array(N).fill(Infinity),prev=new Int32Array(N).fill(-1),via=new Array(N);d[src]=0;const heap=[[0,src]];
  while(heap.length){let top=heap[0];const last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=2*i+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[i],heap[m]]=[heap[m],heap[i]];i=m;}}
    const[x,u]=top;if(x>d[u])continue;for(const e of adj[u]){const v=e[0],y=x+e[1];if(y<d[v]){d[v]=y;prev[v]=u;via[v]=e;heap.push([y,v]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p;}}}}
  return{d,prev,via};}
// crowding: rush-hour riders on each line's busiest stretch against what its scheduled trains or buses can carry
const CAPACITY={Red:1100,Orange:1100,Blue:650,'Green-B':420,'Green-C':420,'Green-D':420,'Green-E':420,Mattapan:150},CAP_MODE={rail:900,ferry:150,bus:60,sl:85};
function lineCapacity(r){return r.peak*(CAPACITY[r.id]||(r.mode==='bus'?(r.kind==='sl'?CAP_MODE.sl:CAP_MODE.bus):CAP_MODE[r.mode]||600));}
function crowding(M){if(!M.zones||!M.transit)return;const keep=M.crowd;M.crowd={};const G=transitGraph(M),info=G.info,trees=new Map(),seg=new Map();
  for(const h of M.hh){if(!byTransit(M,h))continue;const a=h.zone,b=h.firm.zone;let T=trees.get(a);if(!T){T=dijkstraPrev(G.adj,a);trees.set(a,T);}
    const w=remoteF(M,h.firm.sec);for(let v=b;v!==a&&v>=0;v=T.prev[v]){const e=T.via[v];if(!e)break;const l=e[2];if(!l||l==='board'||l==='walk'||l==='local')continue;const rr=ROUTE_BY[l];if(!rr||(rr.mode==='bus'&&rr.kind!=='sl'))continue;const u=T.prev[v],k=l+'|'+Math.min(info[u].z,info[v].z)+'|'+Math.max(info[u].z,info[v].z);seg.set(k,(seg.get(k)||0)+w);}}
  // real riders: households stand for many; about 1.3 commuters each; 40% of the morning's riders in the busiest hour, one direction;
  // on the subway and Silver Line, students, visitors and others add about a third
  const scale=(M.realHH||M.nh)/M.hh.length*1.3*0.4,load={};
  for(const[k,n]of seg){const l=k.split('|')[0],r=ROUTE_BY[l];if(!r)continue;const x=n*scale*(r.mode==='subway'||r.kind==='sl'?1.35:1)/Math.max(1,lineCapacity(r));if(!(load[l]>=x))load[l]=x;}
  // above about 85% full, people start waiting for the next one
  for(const l in load)M.crowd[l]=1+clampv((load[l]-0.85)*4,0,4);M.loads=load;if(keep)for(const l in keep)if(!(l in M.crowd))M.crowd[l]=1;}
function dijkstraAll(n,adj){const T=[];const N=adj.length;
  // flat adjacency and a typed binary heap: the statewide map runs this for 351 origins
  const off=new Int32Array(N+1);for(let u=0;u<N;u++)off[u+1]=off[u]+adj[u].length;const to=new Int32Array(off[N]),wt=new Float64Array(off[N]);
  for(let u=0;u<N;u++){let k=off[u];for(const[v,w]of adj[u]){to[k]=v;wt[k]=w;k++;}}
  let hk=new Float64Array(64),hv=new Int32Array(64);const d=new Float64Array(N);
  for(let s0=0;s0<n;s0++){d.fill(Infinity);d[s0]=0;let hn=1;hk[0]=0;hv[0]=s0;
    while(hn){const x=hk[0],u=hv[0];hn--;if(hn){const lk=hk[hn],lv=hv[hn];let i=0;for(;;){const l=2*i+1;if(l>=hn)break;let m=l;if(l+1<hn&&hk[l+1]<hk[l])m=l+1;if(hk[m]>=lk)break;hk[i]=hk[m];hv[i]=hv[m];i=m;}hk[i]=lk;hv[i]=lv;}
      if(x>d[u])continue;
      for(let k=off[u],e=off[u+1];k<e;k++){const v=to[k],y=x+wt[k];if(y<d[v]){d[v]=y;if(hn===hk.length){const a=new Float64Array(hn*2);a.set(hk);hk=a;const b=new Int32Array(hn*2);b.set(hv);hv=b;}
        let i=hn++;while(i>0){const p=(i-1)>>1;if(hk[p]<=y)break;hk[i]=hk[p];hv[i]=hv[p];i=p;}hk[i]=y;hv[i]=v;}}}
    T.push(Array.from(d.subarray(0,n)));}
  return T;}
// the transit graph: a node per place, and a stop node per place and line (boarding costs half the wait each way); edges carry their line
function transitGraph(M){const N=netOf(M),Z=M.zones,idx=Object.fromEntries(Z.map((z,i)=>[z.id,i])),st=M.transit.status,P=M.transit.policy||{};
  const adj=Z.map(()=>[]),info=Z.map((z,i)=>({z:i,l:null})),stop={};
  // boarding: walk to the line's nearest stop in this place, then wait (more on crowded lines, where full vehicles pass people by)
  const geo=geoKey(N),crowd=M.crowd||{};
  const node=(zi,l,wait)=>{if(!wait)return zi;const k=zi+'|'+l;if(stop[k]===undefined){stop[k]=adj.length;adj.push([]);info.push({z:zi,l});const r=ROUTE_BY[l],acc=r&&r.acc&&r.acc[geo]?(r.acc[geo][Z[zi].id]??6):3,c=(wait/2)*(crowd[l]||1)+acc;adj[zi].push([stop[k],c,'board']);adj[stop[k]].push([zi,c,'board']);}return stop[k];};
  for(const[a,b,m,line]of N.edges){if(!(a in idx)||!(b in idx))continue;const f=st[line]===undefined?1:st[line];if(f===0)continue;const L=N.lines[line]||{};let t=m*f;if(L.lanes&&P.busLanes)t*=0.7;
    const za=Z[idx[a]],zb=Z[idx[b]],bus=L.kind==='bus';if(bus&&(za.lanes||zb.lanes))t*=0.88;if(bus&&(za.stateLanes||zb.stateLanes))t*=0.9;// City Hall: lanes on the town's streets; a lane MassDOT agreed to
    const w=(L.wait||0)*(f>=SHUTTLE?1.4:1)*(bus?(za.busBoost||zb.busBoost||1):1)/(M.transit.fund||1),u=node(idx[a],line,w),v=node(idx[b],line,w);adj[u].push([v,t,line]);adj[v].push([u,t,line]);}
  return{adj,info};}
function travelTimes(M,roadOnly){const N=netOf(M),Z=M.zones,n=Z.length,idx=Object.fromEntries(Z.map((z,i)=>[z.id,i])),st=M.transit.status;
  const pen=M.roadPen||{},pz=i=>pen[i]||0;// minutes lost on a town's worn local streets (City Hall)
  if(!roadOnly||!M.tt){const{adj}=transitGraph(M);M.tt=dijkstraAll(n,adj).map((d,s0)=>d.map((x,i)=>(i===s0?10:x+2)+0.5*(pz(s0)+pz(i))));}
  if(N.road){// when subway lines are down, more people drive and inner-core roads clog
    // congestion: worse when subway lines are down, and as more commuters drive than at the start
    const off=l=>st[l]!==undefined&&st[l]!==1,down=['Red','Orange','Blue'].filter(off).length+(Object.keys(st).some(l=>/^Green/.test(l)&&off(l))?1:0);
    const nk=M.net||'corridor',ds=M.driveShare===undefined?DRIVE_REF[nk]:M.driveShare,ref=DRIVE_REF[nk],jam=clampv(1+0.12*down+1.2*(ds-ref)/ref,0.8,2.2);M.transit.jam=jam;M.transit.jamAt=ds;
    const ra=Z.map(()=>[]);for(const[a,b,m,inner]of N.road){if(!(a in idx)||!(b in idx))continue;const t=m*(inner?jam:1);ra[idx[a]].push([idx[b],t]);ra[idx[b]].push([idx[a],t]);}
    const park=N.park||{},cord=new Set(M.transit.policy.cordon?CORDON[M.net||'corridor']:[]);
    M.ttcT=dijkstraAll(n,ra).map((d,s0)=>d.map((x,i)=>(i===s0?8:x+4)+(park[Z[i].id]||0)+pz(s0)+pz(i)));
    // what drivers weigh: the time, plus the charge into the core (worth about 25 minutes to a typical commuter)
    M.ttc=M.ttcT.map((r,s0)=>r.map((x,i)=>cord.has(Z[i].id)&&!cord.has(Z[s0].id)?x+25:x));}
  else{M.ttc=null;M.ttcT=null;}}
function remoteF(M,sec){return M.remoteOn?1-0.6*(REMOTE[sec||0]||0):1;}
function ttFor(M,hz,fz,car){const t=M.tt[hz][fz];return car&&M.ttc?Math.min(t,M.ttc[hz][fz]):t;}
function commute(M,h){if(!M.zones||!h.firm||h.firm.zone<0||h.zone<0)return 0;const a=h.zone,b=h.firm.zone,t=h.car&&M.ttc&&M.ttc[a][b]<=M.tt[a][b]?(M.ttcT||M.ttc)[a][b]:M.tt[a][b];return t*remoteF(M,h.firm.sec);}
function byTransit(M,h){if(h.emp===null||!h.firm||h.firm.zone<0||h.firm.zone===h.zone)return false;return!(h.car&&M.ttc&&M.ttc[h.zone][h.firm.zone]<=M.tt[h.zone][h.firm.zone]);}
let CUR=null;
function rnd(){let a=CUR.seed=(CUR.seed+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function gauss(){let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const clampv=(v,a,b)=>Math.max(a,Math.min(b,v));
function newModel(opts){opts=opts||{};const seed0=(opts.seed>>>0)||((Math.random()*4294967296)>>>0);const sigma=opts.sigma||0.45;const ZD=opts.zones||null;const nh=opts.nh||NH,nf=Math.round(NF0*nh/NH);
  const M={nh,nf,net:opts.net||(ZD?'corridor':null),seed:seed0,salt:seed0,sigma,place:opts.place||'us',t:0,A:1,hh:[],firms:[],fid:1,bank:{capital:0},gov:{debt:0},r:0.03,cpi:1,cpiHist:[1],
    energy:0.08,shock:{energy:0,pandemic:0,boom:0},hist:{gdp:[],ngdp:[],infl:[],unemp:[],rate:[],gini:[],debt:[],bankr:[],wage:[],credit:[]},
    events:[],marks:[],recession:[],inRec:false,bankrMonth:0,piE:0.02/12,lastRateLogged:0.03};CUR=M;
  // neighborhoods: households are spread across zones in proportion to real household counts
  let zoneOf=null;
  if(ZD){const tot=ZD.reduce((a,z)=>a+z.hh,0);const raw=ZD.map(z=>z.hh/tot*nh),cnt=raw.map(Math.floor);let left=nh-cnt.reduce((a,b)=>a+b,0);
    raw.map((v,i)=>[v-cnt[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,left).forEach(([,i])=>cnt[i]++);
    zoneOf=[];cnt.forEach((c,i)=>{for(let k=0;k<c;k++)zoneOf.push(i);});
    const medAll=ZD.reduce((a,z)=>a+z.median*z.hh,0)/tot;M.realHH=tot;
    // the state's minimum wage is the same everywhere: in a richer region it is a smaller share of the typical wage (mwRef: the income it was calibrated at)
    if(opts.mwRef)M.mwScale=clampv(opts.mwRef/medAll,0.6,1.2);
    M.zones=ZD.map((z,i)=>({id:z.id,name:z.name,town:z.town?1:0,units:Math.max(cnt[i]+1,Math.round(cnt[i]*1.06)),v0:0,n0:cnt[i],cat:z.cat,mbta:z.mbta,added:0,factor:z.median/medAll,renter:z.renter,rent$:z.rent,jobs:z.jobs,rentU:0,rent0:0,demand:0,leaving:0,movedIn:0,movedOut:0,displacedOut:0,yrDisplaced:0}));}
  for(let i=0;i<nh;i++){const fz=zoneOf?M.zones[zoneOf[i]].factor:1,zf=zoneOf?Math.pow(fz,fz<1&&opts.skillExpLow?opts.skillExpLow:opts.skillExp||(opts.net==='ma'?SKILL_EXP_MA:1)):1;/* below-average places: household income understates workers' pay (retirees, students, single adults), so the gap is dampened */const skill=Math.min(12,zf*Math.exp(gauss()*sigma-sigma*sigma/2));M.hh.push({id:i,skill,savings:0,emp:null,wage:0,unemp:0,owner:false,res:0,story:[],lastWage:0,div:0,zone:zoneOf?zoneOf[i]:-1,renter:false,size:1,burden:0,bm:0});}
  if(zoneOf){const mean=M.hh.reduce((a,h)=>a+h.skill,0)/nh;for(const h of M.hh){h.skill/=mean;h.size=clampv(Math.pow(h.skill,0.4),0.6,1.8);}}
  M.uid=0;M.nh0=nh;for(const h of M.hh){h.uid=M.uid++;h.age=drawAge();h.kids=startKids(h.age);h.ret=h.age>=67||(h.age>=62&&rnd()<0.35);h.size0=h.size;setSize(h);}
  if(M.zones)for(const h of M.hh)traitsFor(M,h,false);// who was born abroad, who works part-time, who is out of the workforce: settled before the first jobs are handed out
  const bySkill=M.hh.slice().sort((a,b)=>b.skill-a.skill);bySkill.slice(0,Math.round(nh*0.1)).forEach(h=>h.owner=true);
  if(M.zones){M.zoneNoCar=ZD[0].noCar!==undefined?ZD.map(z=>z.noCar):null;if(ZD[0].noCar!==undefined)for(const h of M.hh)h.car=rnd()>ZD[h.zone].noCar*(h.skill<0.7?1.6:h.skill>1.5?0.5:1);M.transit={status:{},out:{},policy:{}};travelTimes(M);}
  // industries: how many firms of each kind, and where they sit
  if(M.zones)M.zones.forEach((z,i)=>{z.sj=normv((ZD[i].sj||US_MIX).slice());});
  const secTot=M.zones?SECTORS.map((_,k)=>M.zones.reduce((a,z)=>a+z.jobs*z.sj[k],0)):(opts.mix||US_MIX).slice();
  M.mix=normv(secTot);
  {const raw=M.mix.map(v=>v*nf),cnt=raw.map(v=>Math.max(v>0?1:0,Math.floor(v)));let left=nf-sumv(cnt);raw.map((v,i)=>[v-Math.floor(v),i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(left>0){cnt[i]++;left--;}});
    // start prices at the usual markup over cost, so the first months don't show a phantom price slump
    const p0=(0.68/M.A+M.energy)*1.18*1.01;M.cpi=p0;M.cpiHist=[p0];
    // the map economies start with a normal year behind them (2% inflation), so a small dip in the first months doesn't read as deflation and send the central bank into a boom-and-bust
    if(M.zones){const g=Math.pow(1.02,1/12);M.cpiHist=[];for(let k=12;k>=0;k--)M.cpiHist.push(p0/Math.pow(g,k));}
    for(let k=0;k<NS;k++)for(let j=0;j<cnt[k];j++){const f=newFirm(M,p0,0.68);f.sec=k;if(M.zones){const w=M.zones.map(z=>z.jobs*z.sj[k]),tw=sumv(w);let u=(j+0.5)/cnt[k]*tw;f.zone=w.length-1;for(let i=0;i<w.length;i++){u-=w[i];if(u<=0){f.zone=i;break;}}}M.firms.push(f);}}
    // places cut off by road (the islands) each keep a few of their own employers, so islanders aren't left with only a long ferry to work
    if(M.zones&&M.net==='ma'&&NETS.ma&&NETS.ma.road){const Z=M.zones,idx=Object.fromEntries(Z.map((z,i)=>[z.id,i])),par=Z.map((_,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
      for(const[a,b,m]of NETS.ma.road)if(a in idx&&b in idx&&m<60)par[fd(idx[a])]=fd(idx[b]);
      const comp={};Z.forEach((z,i)=>{const r=fd(i);(comp[r]=comp[r]||[]).push(i);});const big=Object.values(comp).sort((a,b)=>b.length-a.length)[0];
      const hhIn=Z.map(()=>0);for(const h of M.hh)hhIn[h.zone]++;
      for(const zs of Object.values(comp)){if(zs===big)continue;const people=zs.reduce((a,i)=>a+hhIn[i],0);if(!people)continue;const have=M.firms.filter(f=>zs.includes(f.zone)).length,want=Math.max(1,Math.round(people*nf/nh*0.8));
        for(let k=have;k<want;k++){const home=zs.reduce((a,i)=>hhIn[i]>hhIn[a]?i:a,zs[0]),sec=SECTORS.map((_,s)=>s).sort((x,y)=>Z[home].sj[y]-Z[home].sj[x])[k%2];
          const donor=M.firms.filter(f=>f.sec===sec&&f.zone>=0&&!zs.includes(f.zone)).sort((x,y)=>Z[y.zone].jobs-Z[x.zone].jobs)[0];if(donor)donor.zone=home;}}}
  // demand: households buy what government and exports don't, so that at the start each industry sells about its share of jobs
  const fT=ZD&&ZD[0].cat?0.04:0,fG=0.18,fX=0.09,fH=1-fG-fX-fT,gw=normv(SECTORS.map(x=>x.gov)),xw=normv(SECTORS.map(x=>x.exp));
  M.hshare=normv(M.mix.map((e,k)=>Math.max(0.15*e,e-fG*gw[k]-fX*xw[k]-fT*TOWNW[k])/fH));M.sx={exp:SECTORS.map(()=>1),gov:SECTORS.map(()=>1),hh:SECTORS.map(()=>1),out:[]};
  // first jobs: fill each firm up to its industry's share, preferring jobs people can reach
  {const lf=M.hh.filter(h=>!h.ret).length;const target=M.firms.map(f=>M.mix[f.sec]*lf*0.95/M.firms.filter(x=>x.sec===f.sec).length);const order=shuffle(M.hh.filter(h=>!h.ret));let k=0;
    const NF=M.firms.length,samp=NF>160&&!opts.net?120:NF;for(const h of order){if(k>=lf*0.95)break;let best=null,bd=-1e9;for(let q=0;q<samp;q++){const j=samp<NF?Math.floor(rnd()*NF):q,f=M.firms[j];const d=target[j]-f.workers.length;if(d<=0)continue;
        let sc=d+rnd()*0.5;if(M.zones&&M.tt&&f.zone>=0&&h.zone>=0){const c=ttFor(M,h.zone,f.zone,h.car);if(c>maxC(M))sc-=1000;else sc-=c/20;}if(sc>bd){bd=sc;best=f;}}
      if(!best)best=M.firms[k%M.firms.length];hire(M,best,h,true);k++;}}
  for(const f of M.firms){f.L=f.workers.reduce((a,h)=>a+h.skill*(h.ptx||1),0);f.expD=f.L*M.A;f.lastSales=f.expD;f.inv=f.expD*0.3;const wb=f.workers.reduce((a,h)=>a+h.wage,0);f.cash=wb*2;f.debt=wb*3;}
  M.bank.capital=M.firms.reduce((a,f)=>a+f.debt,0)*0.13;
  for(const h of M.hh)h.savings=(h.wage||0.68*h.skill)*SAV0*(h.owner?6:1)*(0.6+rnd()*0.8);
  M.lastNGDP=M.firms.reduce((a,f)=>a+f.expD,0);M.ngdpTrend=M.lastNGDP;M.potential=M.hh.reduce((a,h)=>a+h.skill*(h.dis?0:h.ret?RETW:h.ptx||1),0)*0.95;
  // dollars per model unit: line the median household's income up with the real median
  M.money=opts.median?opts.median/12/medianOf(M.hh.map(h=>(h.wage||0.68*h.skill)*1.08)):(opts.money||MONEY);
  if(M.zones){for(const z of M.zones){z.rentU=z.rent$/M.money;z.rent0=z.rentU;}
    if(opts.renterSkew){// renters tend to earn less than owners: weight renting toward lower earners in each place
      const wsum=M.zones.map(()=>[0,0]);for(const h of M.hh){wsum[h.zone][0]+=Math.pow(h.skill,-5);wsum[h.zone][1]++;}
      for(const h of M.hh){const z=M.zones[h.zone],mw=wsum[h.zone][0]/wsum[h.zone][1];h.renter=rnd()<Math.min(0.97,z.renter*Math.pow(h.skill,-5)/mw);}}
    else if(opts.renterMix){// each place's real renter share, leaning moderately toward lower earners within the place (in Cambridge or Back Bay plenty of high earners rent too)
      const ex=opts.renterMix,wsum=M.zones.map(()=>[0,0]);for(const h of M.hh){wsum[h.zone][0]+=Math.pow(h.skill,-ex);wsum[h.zone][1]++;}
      for(const h of M.hh){const z=M.zones[h.zone],mw=wsum[h.zone][0]/wsum[h.zone][1];h.renter=rnd()<Math.min(0.97,z.renter*Math.pow(h.skill,-ex)/mw);}}
    else for(const h of M.hh){const z=M.zones[h.zone];h.renter=!h.owner&&rnd()<z.renter/(1-0.1);if(h.owner&&rnd()<z.renter*0.5)h.renter=true;}
    // about a quarter of renters (the lowest-paid in each neighborhood) live in subsidized housing and pay 30% of income
    M.zones.forEach((z,i)=>{const rs=M.hh.filter(h=>h.zone===i&&h.renter).sort((a,b)=>a.skill-b.skill);rs.slice(0,Math.round(rs.length*0.25)).forEach(h=>h.sub=true);});
    const avg=M.zones.reduce((a,z)=>a+z.rentU,0)/M.zones.length;M.zones.forEach((z,i)=>{z.rel=z.rentU/avg;z.v0=Math.max(0.03,(z.units-z.n0)/z.units);});}
  M.moves=[];if(M.zones)initTowns(M);initCampuses(M,ZD);
  if(M.zones)matchTenure(M);
  return M;}
// each place starts at its real renter share (Census): the best-paid renters become owners, or the lowest-paid owners renters
function matchTenure(M){M.zones.forEach((z,i)=>{if(!(z.renter>0))return;const hh=M.hh.filter(h=>h.zone===i);if(!hh.length)return;const want=Math.round(hh.length*z.renter);let have=hh.filter(h=>h.renter).length;
  if(have>want){for(const h of hh.filter(h=>h.renter&&!h.sub).sort((a,b)=>b.skill-a.skill)){if(have<=want)break;h.renter=false;have--;}}
  else if(have<want){for(const h of hh.filter(h=>!h.renter).sort((a,b)=>a.skill-b.skill)){if(have>=want)break;h.renter=true;have++;}}});}
// industry shocks: each is a multiplier on one kind of demand for one industry, for some months (Infinity = lasting)
// rebuild the demand multipliers from the active shocks; never counts down, so it is safe to call any time
function rebuildShocks(M){const sx={exp:SECTORS.map(()=>1),gov:SECTORS.map(()=>1),hh:SECTORS.map(()=>1)};M.sshock=(M.sshock||[]).filter(x=>x.months>0);
  for(const x of M.sshock)for(const w of x.what)sx[w][x.k]*=x.mult;
  M.sx=sx;}
// one month passes: only step() calls this, so a shock of N months shapes demand for exactly N steps
function tickShocks(M){for(const x of M.sshock||[])if(isFinite(x.months)&&x.months>0){x.months--;if(x.months===0&&x.end)logEv(M,x.end,'good');}}
function sectorShocks(M){rebuildShocks(M);tickShocks(M);}
function addSectorShock(M,id,what,mult,months,end){const k=SECTORS.findIndex(x=>x.id===id);(M.sshock=M.sshock||[]).push({k,what,mult,months,end});rebuildShocks(M);}
// shocks still running, in plain words, for the "Why?" panel: the economy-wide ones first, then each industry hit once
// (x.what in M.sshock is a list of demand kinds like ['exp'], not text, so labels come from SECTORS)
function shocksRunning(M){const out=[],sh=M.shock||{};
  if(sh.energy>0)out.push('an energy price shock');if(sh.pandemic>0)out.push('the pandemic');
  if(sh.boom>0)out.push('a technology boom');if(sh.rentPush>0)out.push('investors bidding up rents');
  const lc=s=>/^Logan/.test(s)?s:s.charAt(0).toLowerCase()+s.slice(1);// keep the proper noun capitalized
  for(const x of (M.sshock||[])){const s=SECTORS[x.k];if(!s||!(x.months>0)||!(x.mult>0)||x.mult===1)continue;
    const lab=(x.mult<1?'less':'more')+' demand for '+lc(s.name);if(!out.includes(lab))out.push(lab);}
  return out;}
// ---- towns: property tax under Proposition 2½ pays for schools and services; schools and training build skills ----
function initTowns(M){const gb=isTowns(M);const inc=M.zones.map(()=>0),n=M.zones.map(()=>0);for(const h of M.hh){inc[h.zone]+=(h.wage||0.68*h.skill)*1.08+(h.div||0);n[h.zone]++;}
  M.cpi0=M.cpi;M.sea=0;
  M.zones.forEach((z,i)=>{z.fr=FLOOD[z.id]||0;z.cap0=z.cat?(z.id==='boston'?0.08:CAP0[z.cat]||0.03):0.05;z.dmg=[];z.pipe=[];z.added=z.added||0;
    if(gb){z.levy0=0.045*inc[i];z.levy=z.levy0;z.cost=1;z.svc=1;z.lastAdded=0;z.school0=schoolStart(z);z.school=z.school0;}});}
// a school index from 0 to 100, modeled: it starts from the town's income (test scores in Massachusetts follow income closely) and moves with what the town can spend
function schoolStart(z){return clampv(55+28*Math.log(Math.max(0.2,z.factor||1)),15,95);}
function towns(M,P,t,aws){const Z=M.zones;if(!isTowns(M)||Z[0].levy===undefined){M.townSpend=0;}
  else{// every year: costs follow wages; the levy may rise 2.5% plus new homes, or more with an override
    if(t%12===0){const H=M.hist.wage,g=H.length>13?H[H.length-1]/H[H.length-13]*(M.cpi/(M.cpiHist[M.cpiHist.length-13]||M.cpi)):1.03;
      for(const z of Z){z.cost*=clampv(g,0.95,1.12);if(z.governed)continue;const grow=(z.added||0)-(z.lastAdded||0);z.lastAdded=z.added||0;const allowed=(1.025+grow/Math.max(1,z.n0))*(z.ws0?1-(z.cs||0.25)*clampv((z.wvac||0)-(z.wvac0===undefined?(z.wvac0=z.wvac||0.07):z.wvac0),-0.2,0.6)*0.25:1);const need=z.cost*z.levy0*Math.max(1,(z.nE||z.n0)/Math.max(1,z.n0))/z.levy;
        z.levy*=P.override?Math.max(allowed,Math.min(need,1.08)):allowed;}}
    const zi=Z.map(()=>0),zn=Z.map(()=>0);for(const h of M.hh){zi[h.zone]+=Math.max(0,h.gross||0);zn[h.zone]++;}
    let tot=0;for(const h of M.hh){const z=Z[h.zone];if(!zi[h.zone])continue;const tax=z.levy*Math.max(0,h.gross||0)/zi[h.zone];h.savings-=tax;h.inc-=tax;tot+=tax;}
    M.townSpend=tot;const sa=Math.sqrt(M.stateAid||1);Z.forEach((z,i)=>{if(z.governed)return;z.svc=z.levy/Math.max(1e-9,z.levy0*z.cost)*z.n0/Math.max(1,zn[i])*sa*(1+(z.boost||0));});
    if(t%12===0)for(const z of Z){if(z.school0===undefined){z.school0=schoolStart(z);z.school=z.school0;}const target=clampv(z.school0+30*clampv(z.svc-1,-0.5,0.5),5,99);z.school+=(target-z.school)*0.2;}}
  // skills: people learn on the job, lose ground in long unemployment, and gain from good schools and training
  let trainees=0;for(const h of M.hh){const q=Z[h.zone]&&Z[h.zone].svc!==undefined?Z[h.zone].svc:1;
    if(h.emp!==null)h.skill*=1+0.00015+0.0004*clampv(q-1,-0.5,0.5);else if(h.unemp>6)h.skill*=0.999;
    if(P.training&&h.emp===null&&h.unemp>=3&&!(h.trained>0)){h.trained=6;story(h,t,'Started a six-month job-training program');}
    if(h.trained>0){h.trained--;if(h.emp===null||h.trained>0){h.skill*=1.004;trainees++;}}
    h.skill=Math.min(12,h.skill);}
  M.trainSpend=P.training?trainees*0.25*aws:0;M.trainees=trainees;}
// ---- climate: rising seas make coastal floods more frequent; a seawall protects the most exposed places ----
function climate(M,P,t){if(P.seas){M.sea=(M.sea||0)+(0.03+0.0012*Math.min(240,t))/12;const mo=(t-1)%12,winter=mo<=2||mo>=10;
    if(rnd()<0.0035*Math.exp(1.4*M.sea)*(winter?2:0.5))coastalFlood(M,0.25+0.5*rnd(),false);}
  if(P.seawall&&M.wallStart===undefined){M.wallStart=t;logEv(M,'Seawall and harbor flood barriers: construction begins (about four years)','shock');}
  if(!P.seawall&&M.wallStart!==undefined&&!M.wallDone){M.wallStart=undefined;}
  const building=P.seawall&&M.wallStart!==undefined&&!M.wallDone;
  M.wallSpend=building?0.004*(M.potential||1)*M.A*M.cpi:0;
  if(building&&t-M.wallStart>=48){M.wallDone=true;logEv(M,'The seawall is finished: the most exposed waterfronts are protected','good');}
  for(const z of M.zones){z.dmg=(z.dmg||[]).filter(d=>{d.m--;if(d.m<=0){z.units+=d.n;return false;}return true;});}}
function floodShare(M,z){const prot=(M.wallDone&&z.fr>=0.05?0.25:1)*(z.floodProt||1);return Math.min(0.7,(z.fr||0)*(1+1.2*(M.sea||0))*prot);}
// repairs cost the full amount once, paid to construction over 6 months; homeowners owe half of their own home's cost,
// charged month by month in step() (M.repairOwn, by household uid), and business owners pay the rest of each month's bill
function coastalFlood(M,sev,manual){let hit=[],homes=0,rep=0,own=0;const occ=M.zones.map(()=>0),owe={};for(const h of M.hh)occ[h.zone]++;
  M.zones.forEach((z,i)=>{const share=floodShare(M,z)*sev;if(share<0.01)return;let n=0;
    let out=0;for(const h of M.hh){if(h.zone!==i||h.gone||rnd()>share)continue;n++;if(h.renter&&!h.sub&&!h.flooded){h.flooded=true;out++;}const cost=4*(z.rentU||0.3)*h.size;if(!h.renter){owe[h.uid]=(owe[h.uid]||0)+cost*0.5/6;own+=cost*0.5;}rep+=cost;}
    // homes knocked out: empty ones first, then occupied ones, but never more occupied homes than the renters who are flooded out (owners stay and repair), so a town never holds more households than homes
    const lost=Math.min(Math.floor(n*0.5),Math.max(0,z.units-occ[i]-1)+Math.min(Math.floor(n*0.3),out));if(lost>0){z.units-=lost;z.dmg.push({n:lost,m:6});}
    if(n){homes+=n;hit.push([n,z.name]);}});
  M.repairSpend=rep/6;M.repairOwn=owe;M.repairLeft=6;// a new flood's bill replaces what was left of the last one
  addSectorShock(M,'sea',['exp','hh'],0.3,2,null);addSectorShock(M,'retail',['exp'],0.8,2);
  if(M.transit){const tr=M.transit,N=netOf(M);for(const l in N.lines)if(N.lines[l].kind==='ferry'){tr.status[l]=0;tr.out[l]=1;}if(N.lines.Blue){tr.status.Blue=SHUTTLE;tr.out.Blue=1;}travelTimes(M);}
  hit.sort((a,b)=>b[0]-a[0]);M.lastFlood={t:M.t,homes,places:hit.slice(0,4).map(x=>x[1]),repair:rep,own};
  logEv(M,(manual?'A 100-year coastal storm':'A coastal flood')+(hit.length?' floods homes in '+hit.slice(0,3).map(x=>x[1]).join(', '):' hits the coast')+'; ferries stop and the Blue Line runs shuttles','shock');}
function drawAge(){const b=AGE_BANDS[pickW(AGE_BANDS.map(x=>x[2]))];return b[0]+rnd()*(b[1]-b[0]);}
function startKids(age){const k=[];if(age<24||age>58)return k;const n=pickW([0.42,0.22,0.26,0.10]);for(let i=0;i<n;i++){const a=rnd()*Math.min(18,age-23);if(a>=0)k.push(a);}return k;}
function setSize(h){h.size=clampv((h.size0||1)*(1+0.15*(h.kids?h.kids.length:0)),0.6,2.4);}
function laborForce(M){let n=0;for(const h of M.hh)if(!h.ret)n++;return Math.max(1,n);}
// ---- newcomers, language, eligibility, cash work and doubling up ----
// Shares of households born abroad (ACS 2020-2024, rounded; Chelsea 46%); elsewhere estimated from how much a place draws new arrivals.
const FB_SHARE={chelsea:0.46,eastboston:0.5,everett:0.43,malden:0.43,revere:0.4,lynn:0.37,lawrence:0.37,randolph:0.37,brockton:0.33,quincy:0.32,framingham:0.28,boston:0.28,cambridge:0.29,waltham:0.27,somerville:0.25,lowell:0.27,worcester:0.23,newbedford:0.2,fallriver:0.17,springfield:0.1,
  downtown:0.25,backbay:0.2,southend:0.25,roxbury:0.3,missionhill:0.3,fenway:0.25,longwood:0.25,northend:0.18,westend:0.25,beaconhill:0.15,charlestown:0.15};
const hu=(n,k)=>{let x=((n*2654435761)^((k|0)*40503+0x9e37))>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;x=Math.imul(x,3266489917)>>>0;x^=x>>>16;return(x>>>0)/4294967296;};
const CASH_SEC=[3,4,7,8];// restaurants and shops, construction, cleaning and other services, hotels
function fbShare(z){return FB_SHARE[z.id]!==undefined?FB_SHARE[z.id]:clampv(0.07+0.09*(GATEWAY[z.id]||0.3),0.05,0.5);}
function traitsFor(M,h,arrival){const z=M.zones[h.zone];if(!z)return;h.fb=hu(h.uid,1)<(arrival?0.85:fbShare(z))?1:0;
  // federal programs (unemployment insurance, SNAP, federal housing aid) are closed to many recent and undocumented immigrants; the game tracks eligibility, never anyone's status
  h.inel=h.fb&&hu(h.uid,2)<(arrival?0.5:0.33)?1:0;h.lep=(h.fb?hu(h.uid,3)<(h.inel?0.75:0.5):hu(h.uid,3)<0.03)?1:0;tailFor(M,h);}
// ---- the low-income tail: the people a labor-market model misses ----
// Working-age adults on disability (out of the labor force, living on SSDI or SSI), retirees whose Social Security is close to the minimum,
// and workers who can only get part-time hours (single parents most of all). Shares rise with how hard-pressed a place is.
function tailK(M,h){const z=M.zones&&M.zones[h.zone];return z?LM.tail*clampv(Math.pow(z.factor||1,-1.6),0.35,2.6):0;}// poorer places (lower earning power) carry more of it
// out of the workforce (disability, or caring for small children alone) and retirees near the Social Security minimum: drawn before the first jobs are handed out, so employers start the right size
// in a two-parent family the other parent usually works, which this one-earner model can't show: such families are drawn into the tail far less often
const tailFam=h=>h.kids&&h.kids.length?((h.size0||1)>0.95?0.35:0.5):1;
function tailOut(M,h){if(h.tailE)return;h.tailE=1;const k=tailK(M,h)*tailFam(h);if(!k)return;const solo=(h.size0||1)<=0.95&&h.kids&&h.kids.length;
  if(!h.ret&&(h.age||40)<62&&hu(h.uid,11)<Math.min(0.2,k*LM.kDis*0.06*1*(h.skill<0.8?1.4:0.7))){h.dis=1;h.ret=true;h.tail=1;if(h.emp!==null){const f=h.firm;if(f)f.workers=f.workers.filter(x=>x!==h);h.emp=null;h.firm=null;h.wage=0;h.cash=0;}return;}
  if(h.ret&&hu(h.uid,12)<Math.min(0.4,k*LM.kSS*0.12)){h.lowSS=1;h.tail=1;}}
// workers who can only get part-time or part-year hours: single parents most of all, and workers without papers or English
// the other adult: in a two-adult household on the tail, the second adult often brings in something (a part-time job, a spouse's Social Security check)
function tailSpouse(h){if(h.sp!==undefined)return;h.sp=0;if((h.size0||1)>0.95&&h.tail&&hu(h.uid,16)<LM.spP)h.sp=+(0.3+0.4*hu(h.uid,17)).toFixed(3);}
function tailFor(M,h){tailOut(M,h);if(h.tailP){tailSpouse(h);return;}h.tailP=1;if(h.ret||h.tail){tailSpouse(h);return;}const k=tailK(M,h)*(h.kids&&h.kids.length?0.3:1),solo=(h.size0||1)<=0.95&&h.kids&&h.kids.length;
  if(hu(h.uid,13)<Math.min(0.45,k*LM.kPt*0.15*(h.skill<0.8?1.6:0.6)*(h.inel?1.6:h.lep?1.25:1))){h.ptx=LM.ptx;h.tail=1;if(h.emp!==null)h.wage*=LM.ptx;}tailSpouse(h);}
// full-time monthly pay; the part-time hours this tail can get are in low-wage jobs (retail, food service, cleaning), paid near the minimum
function payRate(M,f,h){const w=Math.max(f.w*h.skill,M.mw||0);return h.ptx?Math.max(M.mw||0,Math.min(w,1.25*(M.mw||w))):w;}
// ---- help for low-income families (levers): a bigger state earned income credit, and SNAP outreach ----
// federal earned income tax credit, 2024: [maximum, end of phase-in, start of phase-out (single), end of phase-out (single)]; married couples phase out $6,920 later
const EITC_FED=[[632,7840,10330,18591],[4213,12390,22720,49084],[6960,17400,22720,55768],[7830,17400,22720,59899]];
function fedEITC(earn,kids,married){const E=EITC_FED[Math.min(3,kids)],add=married?6920:0;if(earn<=0)return 0;const up=Math.min(1,earn/E[1]),down=earn<=E[2]+add?1:Math.max(0,(E[3]+add-earn)/(E[3]-E[2]));return E[0]*Math.min(up,down);}
// per month, in model units: state EITC raised from 40% to 60% of the federal credit; SNAP outreach enrolls about a third of eligible families who weren't getting it ($190 a person a month)
function antiPov(M,P,h,gross,cf$){let x=0;const kids=(h.kids||[]).length,married=(h.size0||1)>0.95,n=(married?2:1)+kids;
  if(P.eitc){const earn=((h.emp!==null?h.wage:0)+(h.sp>0?h.sp*(M.mw||0):0))*cf$;x+=0.2*fedEITC(earn,kids,married)/cf$;}
  if(P.snap&&hu(h.uid,21)<0.35){const inc=gross*cf$,line=15060+5380*(n-1);if(inc<1.3*line)x+=190*12*n/cf$;}
  return x;}
// income for the tail, in today's dollars: a mix of SSI (about $11,300 a year in 2024) and small SSDI or Social Security checks
function tailSS(M,h){return (h.dis?11500:12500)/12/(M.money||1)*(M.cpi/(M.cpi0||M.cpi));}
function cashChance(h){return h.inel?0.7:h.lep?0.3:0.05;}
function assignTraits(M){if(!M.zones)return;for(const h of M.hh){if(h.fb===undefined)traitsFor(M,h,false);if(h.emp!==null&&h.cash===undefined&&h.firm)h.cash=CASH_SEC.includes(h.firm.sec)&&hu(h.uid,4)<cashChance(h)?1:0;}
  // public housing and housing vouchers go mostly to older and disabled tenants: move subsidies toward them, keeping each place's count
  M.zones.forEach((z,zi)=>{const R=M.hh.filter(h=>h.zone===zi&&h.renter);const want=R.filter(h=>(h.dis||h.lowSS)&&!h.sub&&hu(h.uid,14)<0.6),give=R.filter(h=>h.sub&&!h.tail).sort((a,b)=>b.skill-a.skill);
    for(let k=0;k<want.length&&k<give.length;k++){give[k].sub=false;want[k].sub=true;}
    // most of the rest live with family or share an apartment: a disabled adult with a sibling, a widow with her daughter's household, two part-time workers splitting the rent
    const hosts=R.filter(h=>!h.sub&&!h.dbl&&!h.tail&&!(h.guests>0));let hi=0;
    for(const h of R){if(h.sub||h.dbl||!(h.dis||h.lowSS||h.ptx)||hi>=hosts.length)continue;if(h.ptx?z.rentU*h.size<0.45*Math.max(1e-9,h.wage):hu(h.uid,15)>=0.75)continue;/* part-timers who can't afford a place alone share one */const host=hosts[hi++];h.dbl=host.uid;host.guests=1;}});
  M.traits=1;}
function newHousehold(M,o){const h={id:M.hh.length,uid:M.uid++,skill:o.skill,savings:o.savings,emp:null,wage:0,unemp:0,owner:false,res:0,story:[],lastWage:0,div:0,zone:o.zone,renter:!!M.zones,size:1,burden:0,bm:0,
    age:o.age,kids:[],ret:false,car:o.car,sub:false,gross:0,inc:0};h.size0=clampv(Math.pow(Math.max(0.2,h.skill),0.4),0.6,1.8);setSize(h);M.hh.push(h);if(M.zones&&M.traits)traitsFor(M,h,!!o.intl);return h;}
// where a new household can live: somewhere with an empty home, weighted by what kind of household it is
function pickHome(M,occ,w){const Z=M.zones;if(!Z)return-1;let tot=0;const ws=Z.map((z,i)=>{const v=z.units-occ[i];const x=v>0?w(z,i)*Math.min(3,v):0;tot+=x;return x;});if(tot<=0)return null;return pickW(ws,tot);}
function demography(M,P,t,aws){const Z=M.zones,occ=Z?Z.map(()=>0):null;if(Z)for(const h of M.hh)occ[h.zone]++;
  // how far each place has fallen below its real share of owner-occupants (Census)
  let ownGap=null;if(Z){const own=Z.map(()=>0);for(const h of M.hh)if(!h.renter)own[h.zone]++;ownGap=Z.map((z,i)=>z.renter>0&&occ[i]?(1-z.renter)-own[i]/occ[i]:0);}// a doubled-up family still counts here: its old apartment doesn't pull new arrivals into the region
  const out=[],grown=[];
  // money crossing the border with people: savings brought by newcomers, and savings (and dividends not yet paid out) taken away by those who leave or die
  let migIn=0,migOut=0;
  for(const h of M.hh){h.age+=1/12;const K=h.kids||(h.kids=[]);for(let j=0;j<K.length;j++)K[j]+=1/12;
    if(h.age>=24&&h.age<43&&K.length<3&&rnd()<0.0055){K.push(0);setSize(h);story(h,t,'A baby was born');M.births=(M.births||0)+1;(M.bz=M.bz||{})[h.zone]=(M.bz[h.zone]||0)+1;}
    for(let j=K.length-1;j>=0;j--){const a=K[j];if(a>=18&&rnd()<(a>=25?0.08:0.012)){K.splice(j,1);setSize(h);if(rnd()<0.55)grown.push(h);else story(h,t,'A grown child moved away from the area');}}
    if(!h.ret&&h.age>=62&&rnd()<0.004*(h.age-61)){h.ret=true;if(h.emp!==null)fire(M,h,'Retired from '+firmLabel(h.firm));else story(h,t,'Retired');}
    const die=h.age>=68?0.0011*Math.pow(1.1,h.age-68):0;
    // deaths before 68 (about 0.5% a year at 50, 1.1% at 60): a household with a partner or children carries on, smaller; a single person's ends
    // (decided by hash, not the shared random stream, so everything else plays out as before)
    if(h.age>=30&&h.age<68&&!h.gone&&hu(h.uid*31+t,77)<0.0023*Math.exp(0.08*(h.age-40))/12){M.deaths=(M.deaths||0)+1;(M.dz=M.dz||{})[h.zone]=(M.dz[h.zone]||0)+1;if((h.size0||1)>1.2||K.length){h.size0=Math.max(1,(h.size0||1)-0.3);setSize(h);story(h,t,'Lost a family member');}else h.gone=1;}
    const away=h.ret?0.0014:(h.emp===null&&h.unemp>12?0.008:M.net==='corridor'?0.0011:0.0006)+(h.bm>=4?0.008:0);
    if(h.gone||rnd()<die+away){out.push(h);if(!h.gone&&die>0&&hu(h.uid,t+5)<die/(die+away)){M.deaths=(M.deaths||0)+1;(M.dz=M.dz||{})[h.zone]=(M.dz[h.zone]||0)+1;}}}
  if(out.length){const gone=new Set(out);for(const h of out){if(h.emp!==null){const f=h.firm;if(f)f.workers=f.workers.filter(x=>x!==h);}if(Z)occ[h.zone]--;migOut+=h.savings+(h.div||0);
      if(h.owner){const pool=M.hh.filter(x=>!x.owner&&!gone.has(x)&&x.skill>1);if(pool.length){const heir=pool[Math.floor(rnd()*pool.length)];heir.owner=true;heir.savings+=Math.max(0,h.savings)*0.5;migOut-=Math.max(0,h.savings)*0.5;/* what an heir here inherits stays in the region */story(heir,t,'Inherited shares in the region’s businesses');}}}
    M.hh=M.hh.filter(h=>!gone.has(h));M.departures=(M.departures||0)+out.length;}
  const add=(o,why,local)=>{const h=newHousehold(M,o);if(!local)migIn+=o.savings;if(Z)occ[h.zone]++;story(h,t,why);return h;};
  // grown children setting up on their own, usually nearby; their starting savings come from their parents
  // (from outside the region if the parents left it this month)
  const left=out.length?new Set(out):null;
  for(const p of grown){const z=pickHome(M,occ,(zz,i)=>(i===p.zone?6:1)/Math.max(0.2,zz.rentU));if(z===null)continue;
    if(left&&left.has(p))migIn+=0.5*aws;else p.savings-=0.5*aws;
    add({age:18+rnd()*7,skill:Math.max(0.25,p.skill*Math.exp(gauss()*0.3-0.045+(Z&&Z[p.zone].school!==undefined?(Z[p.zone].school-55)*0.004:0))),savings:0.5*aws,zone:z,car:p.car&&rnd()<0.7},'Moved out of their parents’ home'+(Z?(z===p.zone?' and stayed in ':' to ')+Z[z].name:''),true);M.formed=(M.formed||0)+1;}
  // newcomers: from abroad (more when firms are short of workers) and from other states
  const lf=laborForce(M),vacRate=M.firms.reduce((a,f)=>a+(f.vac||0),0)/lf,pull=clampv(0.6+10*vacRate,0.4,1.6);
  // Chelsea and East Boston are among the state's main gateways for immigrants, so the corridor draws more newcomers from abroad;
  // and empty homes draw movers from elsewhere (rents ease when vacancy is high)
  const gate=M.net==='corridor'?1.7:1,hv=Z?Math.max(0,1-M.hh.length/Z.reduce((a,z)=>a+z.units,0)):0;
  const intl=[0.002,0.007,0.016][P.arrivals===undefined?1:P.arrivals]*gate/12*M.nh0*pull,dom=((M.net==='corridor'?0.009:0.003)+0.06*Math.max(0,hv-0.06))/12*M.nh0*pull;
  const RG=M.region&&M.net==='corridor'?M.region:null,push=RG?clampv(Math.pow(RG.rr||1,-3),0.4,2.5):0,reg=RG?dom*0.8*push:0;
  for(const[kind,exp]of RG?[['intl',intl],['dom',dom],['reg',reg]]:[['intl',intl],['dom',dom]]){let n=Math.floor(exp+rnd());while(n-->0){
      const z=pickHome(M,occ,kind==='intl'?(zz=>(GATEWAY[zz.id]||0.3)/Math.max(0.2,zz.rentU)):kind==='reg'?(zz=>(zz.jobs*10+0.3)/Math.max(0.2,zz.rentU*zz.rentU)):(zz=>(zz.jobs*30+0.2)*(M.net==='corridor'?Math.pow(zz.rel||1,2):1)));if(z===null)break;
      const skill=kind==='intl'?Math.max(0.2,0.85*Math.exp(gauss()*0.6-0.18)):kind==='reg'?Math.max(0.3,0.95*Math.exp(gauss()*0.45-0.1)):Math.max(0.3,1.25*Math.exp(gauss()*0.4-0.08));
      const noCar=Z&&M.zoneNoCar?M.zoneNoCar[z]:0.1;
      let why=kind==='intl'?'Arrived from abroad'+(Z?' and settled in '+Z[z].name:''):'Moved here from another state'+(Z?', to '+Z[z].name:'');
      if(kind==='reg'){const T=regionTowns(M),o=T.length?T[pickW(T.map(x=>x.hh*Math.exp(-x.km/14)))]:null;why='Moved from '+(o?o.name:'elsewhere in Greater Boston')+' to '+Z[z].name+(RG.rr<0.97?', where rent costs less than back home':'');RG.in++;}
      {const nh=add({intl:kind==='intl',age:24+rnd()*14,skill,savings:(kind==='intl'?1:3)*aws*skill,zone:z,car:rnd()>noCar*(kind==='intl'?1.6:1)},why);if(Z&&ownGap&&ownGap[nh.zone]>0&&skill>(kind==='intl'?0.9:0.75)&&hu(nh.uid,5)<Math.min(0.85,ownGap[nh.zone]*14)&&Z[nh.zone].hp){/* homes that come up for sale mostly go to new owner-occupants, so a place keeps about its real share of owners */nh.renter=false;const pr=Z[nh.zone].hp*nh.size,mr=M.mortAvg||0.065;nh.mrate=mr;nh.mbal=pr*0.85;nh.mpay=annuity(nh.mbal,mr,MORT_YEARS*12);}}
      M.arrivals=(M.arrivals||0)+1;}}
  // a neighboring city is part of a far bigger market than the households simulated here: empty apartments there fill from that market within months
  if(Z&&M.net==='corridor')for(let i=0;i<Z.length;i++){const z=Z[i];if(!z.town)continue;const ex=(z.units-occ[i])/z.units-(z.v0||0.06);if(ex<=0.01)continue;
    let n=Math.floor(ex*z.units*0.12+rnd());while(n-->0&&occ[i]<z.units){const skill=Math.max(0.3,(z.factor||1)*Math.exp(gauss()*0.4-0.08));
      add({age:24+rnd()*16,skill,savings:3*aws*skill,zone:i,car:rnd()>(M.zoneNoCar?M.zoneNoCar[i]:0.1)},'Moved to '+z.name+' from elsewhere in Greater Boston');M.arrivals=(M.arrivals||0)+1;if(M.region)M.region.in++;}}
  M.hh.forEach((h,i)=>h.id=i);M.nh=M.hh.length;M.migIn=migIn;M.migOut=migOut;
  if(t%12===0)M.potential=M.hh.reduce((a,h)=>a+h.skill*(h.dis?0:h.ret?RETW:h.ptx||1),0)*0.95;}
// ---- colleges and universities: students need housing near campus; community colleges train adults ----
const DORM0={research:0.5,college:0.45,cc:0};
function initCampuses(M,ZD){M.campuses=[];if(!M.zones||typeof COLLEGES==='undefined')return;const key=isTowns(M)?'gb':'cz';
  COLLEGES.forEach((c,i)=>{const id=c[key];if(!id)return;const z=M.zones.findIndex(x=>x.id===id);if(z<0)return;M.campuses.push({i,zone:z,t:c.t,s0:c.s,s:c.s,dorm:DORM0[c.t],enr:0,grads:0});});
  M.zones.forEach((z,i)=>{z.hhReal=ZD[i].hh;z.off0=offCampus(M,i);});}
function offCampus(M,zi){let n=0;for(const c of M.campuses||[])if(c.zone===zi)n+=c.s*(1-c.dorm);return n;}
function nearestCC(M,h){let best=null,bt=1e9;for(const c of M.campuses||[]){if(c.t!=='cc')continue;const tt=M.tt&&h.zone>=0?ttFor(M,h.zone,c.zone,h.car):0;if(tt<bt){bt=tt;best=c;}}return best;}
function colleges(M,P,t,aws){const C=M.campuses||[];
  // enrollment drifts toward its target; more dorms move students out of neighborhood rentals
  for(const c of C){const goal=c.s0*(M.enrollMult||1);c.s+=(goal-c.s)*0.03;const dGoal=Math.min(0.9,DORM0[c.t]+(P.dorms&&c.t!=='cc'?0.25:0));c.dorm+=(dGoal-c.dorm)*(P.dorms?0.017:0.03);}
  if(M.zones)M.zones.forEach((z,i)=>{if(z.off0===undefined)return;if(z.rel0===undefined)z.rel0=z.rel||1;const d=(offCampus(M,i)-z.off0)/Math.max(1,(z.hhReal||1000)*2.4+z.off0);z.rel=z.rel0*clampv(1+0.6*d,0.85,1.15);z.stud=offCampus(M,i);});
  // community college: job training happens there, and free tuition draws working adults
  let enr=0;const freeCost=0.08*aws;for(const c of C)c.enr=0;
  for(const h of M.hh){if(h.ret)continue;
    if(P.freecc&&!(h.cc>0)&&h.age<55&&h.skill<0.9&&rnd()<0.004){h.cc=12;const cc=nearestCC(M,h);h.ccName=cc?COLLEGES[cc.i].n:'a community college';story(h,t,'Started classes at '+h.ccName+(P.freecc?', tuition-free':''));}
    if(h.cc>0){h.cc--;h.skill*=1.006;enr++;const cc=nearestCC(M,h);if(cc)cc.enr++;if(h.cc===0)story(h,t,'Finished a certificate at '+(h.ccName||'a community college'));}
    else if(h.trained>0){const cc=nearestCC(M,h);if(cc)cc.enr++;}}
  M.ccEnrolled=enr;M.ccSpend=P.freecc?enr*freeCost:0;}
// ---- offices and labs: firms need workspace; builders add towers when it fills up; remote work and cuts empty it ----
const OFFW=[0.25,0.3,1,0,0.05,0.1,0,0.35,0.05],WS_MONTHS=18;
function workspace(M,P,t,aws){const Z=M.zones,D=Z.map(()=>0),Dfull=Z.map(()=>0);
  for(const f of M.firms){if(f.zone<0)continue;const w=OFFW[f.sec||0]*f.workers.length;Dfull[f.zone]+=w;D[f.zone]+=w*(M.remoteOn?1-0.6*(REMOTE[f.sec||0]||0):1);}
  let dev=0,conv=[],open=[];
  Z.forEach((z,i)=>{if(z.ws===undefined||t===1){z.ws=Math.max(1,Dfull[i]*1.08);z.ws0=z.ws;z.wsD=D[i];z.wpipe=z.wpipe||[];z.wblds=z.wblds||[];z.cs=z.id==='boston'||z.id==='cambridge'?0.6:z.id==='downtown'||z.id==='backbay'?0.6:0.25;}
    z.wsD=0.9*z.wsD+0.1*D[i];z.ws=Math.max(1,z.ws*(1-0.0008-0.0015*Math.max(0,(z.wvac||0)-0.12)));z.wvac=clampv(1-z.wsD/z.ws,0,0.9);
    for(let k=z.wpipe.length-1;k>=0;k--){const b=z.wpipe[k];b.m--;dev+=b.seats*0.25*aws/WS_MONTHS;if(b.m<=0){z.wpipe.splice(k,1);z.ws+=b.seats;z.wblds.push({id:b.id,t,kind:b.kind,fl:b.fl,seats:b.seats});open.push(z.name);if(z.wblds.length>30)z.wblds.shift();}}
    if(z.wvac<0.04&&z.wpipe.length<3&&z.wsD>3&&rnd()<0.06){const seats=Math.max(4,0.06*z.ws),lab=rnd()<(LAB_SHARE[z.id]||0.05);
      z.wpipe.push({m:WS_MONTHS,id:M.bid=(M.bid||0)+1,t0:t,kind:lab?'lab':'office',fl:lab?4+Math.floor(rnd()*5):Math.round(clampv(seats/2,6,40)),seats});
      if(rnd()<0.3)logEv(M,(lab?'A new lab building':'A new office tower')+' breaks ground in '+z.name,'');}
    // empty offices can become homes
    if(P.convert&&z.ws0>=20&&z.wvac>0.15&&rnd()<1/12){const seats=Math.max(4,0.05*z.ws);z.ws=Math.max(1,z.ws-seats);z.units+=1;z.added=(z.added||0)+1;z.blds=z.blds||[];z.blds.push({id:M.bid=(M.bid||0)+1,t,conv:true,fl:8});dev+=seats*0.15*aws;conv.push(z.name);M.converted=(M.converted||0)+1;}});
  M.wsDev=dev;
  if(open.length&&rnd()<0.35)logEv(M,'New offices and labs open in '+[...new Set(open)].slice(0,3).join(', '),'good');
  if(conv.length)logEv(M,'An empty office building in '+conv[0]+' is turned into homes','good');}
// how tall new homes are: high-rises by the subway and downtown, mid-rise on commuter rail, low-rise elsewhere; zoning near transit adds floors
const TALL={downtown:[14,30],backbay:[10,24],westend:[10,20],charlestown:[5,10],eastboston:[4,9],chelsea:[4,9],southend:[5,10],fenway:[6,14],longwood:[6,12],northend:[4,6],beaconhill:[4,5],missionhill:[4,7],roxbury:[4,7]};
// multifamily by right: the MBTA Communities law on the town maps, or a city that chose by-right building (City Hall)
function byRight(M,z,P){return!!(z.byright||P.mbta3a&&isTowns(M)&&z.id!=='boston'&&(CAP3A[z.cat]||0)>0);}
function bldU(b){return typeof b==='object'&&(b.fl||4)>=12?2:1;}// a tower counts as two homes against zoning, as it does when it opens
function pickHu(w,u){let tot=0;for(const x of w)tot+=x;let x=u*tot;for(let i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return w.length-1;}
function storeys(M,z,P){const r=TALL[z.id]||(z.cat==='rapid'?[6,16]:z.cat==='rail'?[3,6]:z.cat==='adjacent'?[2,4]:[2,3]);let f=r[0]+Math.floor(rnd()*(r[1]-r[0]+1));if(P.mbta3a&&(z.cat==='rapid'||z.cat==='rail'))f+=2;return f;}
function medianOf(a){const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]||1;}
function newFirm(M,p,w){return{zone:-1,id:M.fid++,p:p*(0.97+rnd()*0.06),w:w*(0.97+rnd()*0.06),inv:0,cash:0,debt:0,workers:[],L:0,expD:0,lastSales:0,vac:0,unfilled:0,age:0,rev:0,revAvg:0,out:0,sold:0,unmet:0,wb:0,energyCost:0,story:[]};}
function story(o,t,txt){o.story.push({t,txt});if(o.story.length>8)o.story.shift();}
function hire(M,f,h,init){h.emp=f.id;h.firm=f;f.workers.push(h);h.hiredT=init?M.t-((h.id||0)*37%96):M.t;h.unemp=0;h.wage=payRate(M,f,h)*(h.pt||1)*(h.ptx||1);if(M.traits){h.cash=CASH_SEC.includes(f.sec)&&hu(h.uid,M.t*31+f.id)<cashChance(h)?1:0;if(h.cash)h.wage*=0.85;}if(!init){story(h,M.t,'Hired by '+firmLabel(f)+' at '+fmt$(h.wage)+' a month');}}
function fire(M,h,why){const f=h.firm;if(f){f.workers=f.workers.filter(x=>x!==h);}h.lastCash=h.cash?1:0;h.cash=0;h.lastWage=h.wage;h.emp=null;h.firm=null;h.wage=0;h.unemp=0;story(h,M.t,why);}
function avgWagePerSkill(M){let w=0,l=0;for(const f of M.firms){w+=f.w*f.L;l+=f.L;}return l?w/l:0.68;}
function avgMonthlyWage(M){let s=0,n=0;for(const h of M.hh)if(h.emp!==null){s+=h.wage;n++;}return n?s/n:0.68;}
// what a household is worth: its savings, the equity in its home (about 60% of the value, the rest owed on a mortgage), and, for the
// tenth who own the region's businesses, a share of those firms valued at about eight years of profit
function wealthAll(M){const own=M.hh.filter(h=>h.owner);const fv=M.firms.reduce((a,f)=>a+Math.max(0,96*((f.revAvg||0)-(f.wb||0)-(f.energyCost||0))+f.cash-f.debt),0),each=own.length?fv/own.length:0;
  return M.hh.map(h=>{const z=M.zones&&M.zones[h.zone];return Math.max(0,h.savings)+(z&&!h.renter?(z.hp||0)*0.6:0)+(h.owner?each:0);});}
function gini(arr){const a=arr.map(v=>Math.max(0,v)).sort((x,y)=>x-y);const n=a.length;let cum=0,s=0;for(let i=0;i<n;i++){cum+=a[i];s+=cum;}if(!cum)return 0;return(n+1-2*s/cum)/n;}
function logEv(M,txt,kind){if(!M.events)M.events=[];M.events.unshift({t:M.t,txt,kind:kind||''});if(M.events.length>60)M.events.pop();}

// labor-market calibration: how often a job seeker gets an offer each month, and how much more often low-wage jobs end
// calibrated to the September 2026 unemployment rates: Massachusetts 4.3%, Chelsea about 4.5-6% over the past year
const LM={skipCor:0.45,skipZ:0.5,lowSk:0.75,lowChurn:1.5,tail:2.2,ptx:0.45,spP:0.6,kDis:1,kSS:1,kPt:1};
function step(M,P){CUR=M;if(M.lawP)for(const k in M.lawP)P[k]=M.lawP[k];// laws passed in the Legislature game become policy
if(M.zones&&!M.traits)assignTraits(M);if(typeof econCycle==='function')econCycle(M);
  M.t++;const t=M.t;
  // ---- shocks ----
  const sh=M.shock;
  const energyMult=1+(sh.eAmp||2)*Math.max(0,sh.energy)/12*(sh.energy>0?1:0);
  if(sh.energy>0)sh.energy--;
  const pand=sh.pandemic>0;if(sh.pandemic>0)sh.pandemic--;
  // after a pandemic, people stay cautious for a year: they hold on to more of their savings (as in 2020-21), so relief money is spent slowly
  if(pand)M.wary=12;else if(M.wary>0)M.wary--;
  if(sh.boom>0){M.A*=1.008;sh.boom--;}
  if(sh.rentPush>0)sh.rentPush--;
  M.A*=1.0012;
  sectorShocks(M);M.remoteOn=!!P.remote;
  demography(M,P,t,avgWagePerSkill(M));if(M.lock)M.lock=M.lock.map(v=>Math.max(0,v-1));
  M.energy*=1+M.piE; // energy price follows inflation
  const energyPrice=M.energy*(sh.energyLevel=energyMult);
  if(M.zones&&M.transit){const tr=M.transit;let changed=false;for(const line in tr.out){if(tr.out[line]<=0){delete tr.out[line];tr.status[line]=1;changed=true;logEv(M,lineName(M,line)+' service restored','good');}else tr.out[line]--;}
    if(!!tr.policy.busLanes!==!!P.busLanes){tr.policy.busLanes=!!P.busLanes;changed=true;}if(!!tr.policy.cordon!==!!P.cordon){tr.policy.cordon=!!P.cordon;changed=true;}
    const big=M.net==='ma',every=big?6:3;// the statewide map has 351 towns: refresh routes and crowding less often
    // a shift in how many drive only changes the roads; the transit network is left as it was
    const roads=M.driveShare!==undefined&&Math.abs((M.driveShare||0)-(tr.jamAt||0))>(big?0.06:0.03);
    if(t%every===0||!M.crowd){crowding(M);changed=true;}if(tr.forceTT){tr.forceTT=false;changed=true;}
    if(changed||!M.tt)travelTimes(M);else if(roads)travelTimes(M,true);}
  const u=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]/100:0.05;
  const infl=M.hist.infl.length?M.hist.infl[M.hist.infl.length-1]/100:0.02;
  // ---- central bank ----
  if(P.auto){const H=M.hist.infl,ii=H.length>=3?(H[H.length-1]+H[H.length-2]+H[H.length-3])/300:infl;const target=Math.max(0,0.01+ii+0.5*(ii-0.02)+1.0*(uStar(M)-u));/* a neutral real rate of about 1%, as since the 2010s */M.r+=0.05*(target-M.r);}
  else M.r=P.rate/100;
  M.r=clampv(M.r,0,0.2);
  if(Math.abs(M.r-M.lastRateLogged)>=0.0075){logEv(M,(M.r>M.lastRateLogged?'Central bank raises':'Central bank cuts')+' rates to '+(M.r*100).toFixed(2)+'%','rate');M.lastRateLogged=M.r;}
  // expected inflation: anchored partly on the 2% target
  M.piE=(0.5*infl+0.5*0.02)/12;
  const aws=avgWagePerSkill(M);M.mw=P.minWage/100*aws*(M.mwScale||1);
  // ---- firms plan ----
  // wages are set in the whole region's labor market, not just on Chelsea's map: there, local unemployment counts for a bit under half
  const uW=M.region&&M.net==='corridor'?0.45*u+0.55*(uStar(M)+PH):u;
  for(const f of M.firms){f.age++;
    f.expD=0.55*f.expD+0.45*f.lastSales;
    const target=Math.max(0,f.expD+0.15*(0.3*f.expD-f.inv));// make what customers will want, closing a little of the gap to a stock of about ten days' sales each month (closing it fast causes boom-and-bust inventory cycles)
    const need=target/M.A;f.L=f.workers.reduce((a,h)=>a+h.skill*(h.pt||1)*(h.ptx||1),0);
    const locked=M.lock&&M.lock[f.sec||0]>0;
    // layoffs go last in, first out: the newest hires go first, as at most firms.
    // firms hoard labor: they staff to a smoothed view of demand, so a slow month doesn't mean layoffs and a good one doesn't mean a hiring spree.
    // Real US layoff rates run about 1% of workers a month; quits and retirements do much of the shrinking.
    f.needS=f.needS===undefined?need:0.85*f.needS+0.15*need;const nd=Math.max(need,f.needS);
    if(locked){f.vac=0;}else if(f.L<nd*0.96){f.vac=nd-f.L;}
    else{f.vac=0;const hi=Math.min(need,f.needS);f.ovr=f.L>hi*1.1?(f.ovr||0)+1:0;if(f.ovr>=2){const ws=f.workers.slice().sort((a,b)=>(b.hiredT||0)-(a.hiredT||0));const floor=Math.max(hi*1.03,f.L*0.95);for(const h of ws){if(f.L<=floor)break;f.L-=h.skill*(h.pt||1)*(h.ptx||1);fire(M,h,'Laid off by '+firmLabel(f));}}}
    // wages
    // wage Phillips curve: expected inflation + productivity + labor-market slack, plus pressure from unfilled jobs
    let g=M.piE+0.0012+0.005*(uStar(M)+PH-uW)/0.05;if(f.unfilled>0.15*Math.max(1,f.L))g+=0.0015;f.w*=1+clampv(g,-0.0025,0.012); // pay cuts are rare: wages fall slowly even in bad times
    // prices
    const unitCost=f.w/M.A+energyPrice;// normal cost: what a unit costs at normal staffing, so sick days and shutdowns don't spike prices
    // normal-cost pricing: a markup over unit cost, nudged by how fast stock is moving
    const invRatio=f.inv/Math.max(0.01,f.lastSales);
    const markup=clampv(1.18*(1+0.2*(0.3-invRatio)),1.08,1.3);
    if(!locked){f.p+=0.12*(unitCost*markup-f.p);}f.p*=1+(rnd()-0.5)*0.006;}// a shut-down business doesn't reprice: there are no sales to read
  // ---- parents of small children: some cut back to part-time when care would eat most of the pay ----
  for(const h of M.hh){const young=h.kids&&h.kids.some(a=>a<5);
    if(h.pt&&!young){h.pt=0;if(h.emp!==null){h.wage/=PT_SHARE;story(h,t,'The youngest started school: back to full-time');}continue;}
    if(h.emp===null||h.pt||!(h.ccNeed>0)||!h.kids.some(a=>a<3))continue;
    const pay=P.childcare?Math.min(h.ccNeed,0.07*(h.gross||0)):h.ccNeed,keep=h.wage*(1-P.incomeTax/100)-pay;
    if(keep<0.45*h.wage&&rnd()<0.03){h.pt=PT_SHARE;h.wage*=PT_SHARE;M.cutBack=(M.cutBack||0)+1;story(h,t,'Cut back to part-time to look after the children: full-time childcare would cost '+fmt$(h.ccNeed)+' a month');}}
  nurses(M,P,t,aws);
  // ---- separations (churn) ----
  for(const h of M.hh){if(h.rn&&h.emp!==null&&isHealth(h.firm)&&rnd()<0.025*(M.nurseGap||0)){fire(M,h,'Left '+firmLabel(h.firm)+', worn out by short-staffed shifts');continue;}
    // quitting is mostly a new hire's move: people who stay a year or two tend to stay for years (median US job tenure is about four years)
    if(h.emp!==null){const ten=M.t-(h.hiredT===undefined?M.t-60:h.hiredT);if(rnd()<(ten<12?0.035:ten<48?0.013:0.006)*(M.zones&&h.skill<LM.lowSk?LM.lowChurn:1)){fire(M,h,'Left '+firmLabel(h.firm)+' to look for something better');continue;}}
    if(M.zones&&h.emp!==null){const c=commute(M,h);if(c>maxC(M)+15&&rnd()<0.1)fire(M,h,'Quit '+firmLabel(h.firm)+(isFinite(c)?': the commute from '+M.zones[h.zone].name+' took '+Math.round(c)+' minutes':': there was no way to get there from '+M.zones[h.zone].name));}}
  // cash work: jobs that end without notice, and wages that sometimes never come (no pay stub, nobody to complain to)
  if(M.traits)for(const h of M.hh){if(!h.cash||h.emp===null)continue;if(hu(h.uid,t*7+3)<0.012){fire(M,h,'The cash job at '+firmLabel(h.firm)+' ended without notice');continue;}
    if(hu(h.uid,t*11+5)<0.005*(M.zones&&M.zones[h.zone]&&M.zones[h.zone].workerCtr?0.4:1)){const lost=h.wage*0.75;h.savings-=lost;h.firm.cash+=lost;/* the unpaid wages stay with the firm */M.wageTheft=(M.wageTheft||0)+lost;story(h,t,'A boss didn’t pay for three weeks of cash work: '+fmt$(lost)+' lost');}}
  // ---- labor market ----
  const benefitAmt=P.benefit/100*avgMonthlyWage(M)*(M.mwScale||1);// anchored like the minimum wage: a richer region's average doesn't raise benefits
  const hiring=M.firms.filter(f=>f.vac>0);for(const f of M.firms)f.unfilled=f.vac;
  const seekers=shuffle(M.hh.filter(h=>h.emp===null&&!h.ret));const reach={};
  // finding a job takes time: in a given month only some job seekers land an interview that turns into an offer (about a quarter to a third of unemployed Americans find work each month)
  for(const h of seekers){if(!hiring.length)break;if(pand&&rnd()<0.5)continue;if(h.lep&&hu(h.uid,t*13+7)<(M.zones&&M.zones[h.zone]&&(M.zones[h.zone].workerCtr||M.zones[h.zone].langAccess)?0.04:0.1))continue;if(rnd()<(M.net==='corridor'?LM.skipCor:M.zones?LM.skipZ:0.5))continue;
    h.res=Math.max(benefitAmt*0.9,(h.lastWage||aws*h.skill)*0.95*Math.pow(0.96,h.unemp));
    // people look at openings they can actually get to (a job board filtered by commute), not anywhere in the region
    let pool=hiring;if(M.zones&&h.zone>=0&&M.tt){const key=h.zone*2+(h.car?1:0);pool=reach[key]||(reach[key]=hiring.filter(f=>f.zone<0||ttFor(M,h.zone,f.zone,h.car)*remoteF(M,f.sec)<=maxC(M)));if(!pool.length)continue;}
    if(h.rn){const hp=pool.filter(isHealth);if(hp.length)pool=hp;}// nurses look for nursing jobs first
    for(let k=0;k<SEARCH;k++){const f=pool[Math.floor(rnd()*pool.length)];if(f.unfilled<=0)continue;
      // a nurse weighs a hospital's offer with the shortage pay it really pays: without it, a nurse laid off from a short-staffed hospital
      // asked for more than any hospital offered and sat out while hospitals went under for lack of nurses
      const offer=Math.max(f.w*h.skill,M.mw);let eff=offer*rnPrem(M,f,h);
      if(M.zones&&f.zone>=0&&h.zone>=0){const c=ttFor(M,h.zone,f.zone,h.car)*remoteF(M,f.sec);if(c>maxC(M))continue;eff*=1-Math.max(0,c-25)/400;}
      if(h.ccNeed>0&&eff-(P.childcare?Math.min(h.ccNeed,0.07*offer):h.ccNeed)<0.45*h.res)continue;// a job has to pay for the childcare it needs
      if(eff<h.res)continue;
      if(offer>f.p*M.A*h.skill*0.85)continue; // not productive enough at this wage
      if(isHealth(f)&&f.otherOpen!==undefined){if(h.rn&&f.rnOpen>=0.5)f.rnOpen--;else if(f.otherOpen>=0.5)f.otherOpen--;else continue;}
      hire(M,f,h);f.unfilled-=h.skill*(h.pt||1)*(h.ptx||1);break;}}
  // ---- production & wages ----
  const sick=pand?0.12:0;
  const hTot=M.firms.reduce((a,f)=>a+(isHealth(f)?f.workers.length:0),0)||1;
  let travelPaid=0;// what hospitals paid nurse agencies, which are mostly outside the region: money leaving the economy
  for(const f of M.firms){f.L=f.workers.reduce((a,h)=>a+h.skill*(h.pt||1)*(h.ptx||1)*(M.zones&&commute(M,h)>maxC(M)?0.8:1),0);const out=M.A*f.L*(1-sick)*(isHealth(f)?(M.healthCap||1):1);f.inv=f.inv*0.85+out;f.out=out;
    let wb=0;for(const h of f.workers){h.wage=payRate(M,f,h)*(h.pt||1)*(h.ptx||1)*rnPrem(M,f,h);wb+=h.wage;}if(isHealth(f)&&M.travelSpend){const x=M.travelSpend*f.workers.length/hTot;wb+=x;travelPaid+=x;}f.wb=wb;f.energyCost=energyPrice*out;f.cash-=wb+f.energyCost;f.rev=0;f.sold=0;f.unmet=0;}
  // energy is produced at home: half its revenue pays energy workers, half goes to owners
  {const en=M.firms.reduce((a,f)=>a+f.energyCost,0),own=M.hh.filter(h=>h.owner);for(const h of M.hh)h.div=(h.div||0)+en*0.5/M.nh;for(const h of own)h.div+=en*0.5/own.length;}
  // ---- household income ----
  const cf$=12*(M.money||1)/(M.cpi/(M.cpi0||M.cpi));// model units a month → today's dollars a year, at the prices the game started with
  const ubiAmt=P.ubi/100*avgMonthlyWage(M);let taxes=0,transfers=0,ssTot=0,spPay=0;const depRate=Math.max(0,M.r-0.02)*0.6/12;let depInt=0;
  for(const h of M.hh){let gross=0;h.bCc=0;h.bSit=0;h.bFa=0;h.bRt=0;h.bHo=0;h.bSp=0;/* this month's budget, for the household card */
    if(h.emp!==null)gross+=h.wage;else if(h.ret){const ss=h.dis||h.lowSS?tailSS(M,h):0.38*aws*Math.min(1.6,Math.max(0.6,h.skill));transfers+=ss;ssTot+=ss;h.savings+=ss;gross+=ss*0.85;h.savings-=ss*0.85;}else{h.unemp++;if(h.unemp<=12&&!h.inel&&!h.lastCash)transfers+=benefitAmt,h.savings+=benefitAmt;if(h.unemp===6)story(h,t,'Six months without work');}
    // the second adult’s pay or check: beside a retiree or someone on disability it is a benefit check the state pays; otherwise part-time pay from local employers
    if(h.sp>0){const x=h.sp*(M.mw||0);gross+=x;if(h.ret)transfers+=x;else spPay+=x;}
    if(P.eitc||P.snap){const x=antiPov(M,P,h,gross,cf$);if(x>0){gross+=x;transfers+=x;}}
    gross+=h.div||0;h.div=0;const di=h.savings>0?h.savings*depRate:0;depInt+=di;gross+=di;
    const ben=h.emp===null&&!h.ret&&h.unemp<=12&&!h.inel&&!h.lastCash?benefitAmt:0,tax=(gross-(h.cash?h.wage:0))*P.incomeTax/100;taxes+=tax;h.bTx=tax;h.gross=gross+ubiAmt+ben;h.inc=gross-tax+ubiAmt+ben;h.savings+=gross-tax+ubiAmt;transfers+=ubiAmt;}
  // the second adults' part-time pay comes out of employers' cash, in proportion to their payrolls (the state pays if no one is hiring at all)
  if(spPay>0){let wbT=0;for(const f of M.firms)wbT+=f.wb;if(wbT>0){for(const f of M.firms)f.cash-=spPay*f.wb/wbT;}else transfers+=spPay;}
  // Social Security and Medicare are pay-as-you-go: a payroll tax on today's workers covers today's retirees
  {let wb=0;for(const h of M.hh)if(h.emp!==null)wb+=h.wage;const need=ssTot+(M.medicare||0),rate=wb>0?Math.min(0.3,need/wb):0;M.payroll=rate;
    if(rate>0)for(const h of M.hh)if(h.emp!==null){const x=h.wage*rate;h.savings-=x;h.inc-=x;h.bTx=(h.bTx||0)+x;taxes+=x;}}
  // ---- childcare: working parents of children under five pay for care (half for part-timers); with the subsidy, no more than 7% of income ----
  {let spend=0,gov=0,inf=0;const sitter=new Map();// place → what families there paid informal sitters this month
    for(const h of M.hh){const c=h.kids&&h.kids.length?careCost(M,h):0;h.ccNeed=c;if(!c||h.emp===null)continue;const need=c*(h.pt||h.ptx?0.5:1);
      if(P.childcare){const pay=Math.min(need,0.07*Math.max(0,h.gross||0));h.savings-=pay;h.inc-=pay;h.bCc=pay;spend+=pay;gov+=need-pay;continue;}// the state pays the center the rest
      // without the subsidy, families on the lowest pay mostly lean on grandparents, neighbors and informal sitters rather than paying a center:
      // they pay what they can (15% of income) to people nearby, and no one else pays the rest
      const informal=(h.gross||0)<0.25*aws,pay=informal?Math.min(need,0.15*Math.max(0,h.gross||0)):need;h.savings-=pay;h.inc-=pay;h.bCc=pay;spend+=pay;
      if(informal&&pay>0){inf+=pay;const z=h.zone===undefined?-1:h.zone;sitter.set(z,(sitter.get(z)||0)+pay);}}
    // the sitters are neighbors who aren't working: households in the same place, or anywhere if no one nearby is free
    let paid=0;if(inf>0){const idle=M.hh.filter(h=>h.emp===null),byZ=new Map();for(const h of idle){const z=h.zone===undefined?-1:h.zone;if(!byZ.has(z))byZ.set(z,[]);byZ.get(z).push(h);}
      for(const [z,amt] of sitter){const who=byZ.get(z)||idle;if(!who.length)continue;for(const h of who){const x=amt/who.length;h.savings+=x;h.inc+=x;h.bSit=(h.bSit||0)+x;}paid+=amt;}}
    // careSpend is what families and the state pay for care; careInformal is the part paid to neighbors, the rest buys from childcare centers
    // (if no one at all is free to sit, the family's payment goes to a center instead)
    M.careSpend=spend+gov;M.careInformal=paid;M.careGov=gov;transfers+=gov;}
  if(M.zones&&M.transit){// who drives to work across places, and the congestion charge for those driving into the core
    const cord=new Set(P.cordon?CORDON[M.net||'corridor']:[]),fee=CORDON$*21/M.money*M.cpi/(M.cpi0||M.cpi);let drv=0,com=0,paid=0;
    for(const h of M.hh){if(h.emp===null||!h.firm||h.firm.zone<0||h.firm.zone===h.zone)continue;com++;if(byTransit(M,h))continue;drv++;
      if(cord.has(M.zones[h.firm.zone].id)&&!cord.has(M.zones[h.zone].id)){const f=fee*remoteF(M,h.firm.sec);h.savings-=f;h.inc-=f;h.bFa+=f;paid+=f;}}
    M.driveShare=com?drv/com:0;M.cordonPaid=paid;taxes+=paid;}
  if(M.zones){const fare=90/M.money*M.cpi;let n=0;for(const h of M.hh){h.rides=byTransit(M,h);if(h.rides)n++;}
    M.transitRiders=n;M.transitSpend=n*fare;// fares, or the state when fares are free, pay transit workers
    if(P.freeFares){M.fareCost=n*fare;}else{for(const h of M.hh)if(h.rides){h.savings-=fare;h.inc-=fare;h.bFa+=fare;}taxes+=n*fare;M.fareCost=0;}}
  colleges(M,P,t,aws);
  if(M.zones){workspace(M,P,t,aws);towns(M,P,t,aws);if(M.hall&&typeof hallMonth==='function')hallMonth(M,P,t);if(M.school&&typeof schoolMonth==='function')schoolMonth(M,P,t);if(M.gov2&&typeof govMonth==='function')govMonth(M,P,t);if(M.rep&&typeof repMonth==='function')repMonth(M,P,t);if(typeof roleTrack==='function')roleTrack(M,t);climate(M,P,t);}
  // ---- housing: renters pay rent, the overburdened move, better-off renters move up ----
  if(M.zones)housing(M,P,t);
  // ---- consumption ----
  const conf=clampv(1-2.2*(u-0.05),0.7,1.06),rateEff=clampv(1-1.1*(M.r-0.03),0.88,1.04),bufferMult=clampv(5+25*(M.r-0.03),3.5,8)+(M.wary>0?3*M.wary/12:0);
  const sellers=M.firms;let spentAll=0,imports=0,medBills=0;
  const bySec=SECTORS.map(()=>[]);for(const f of sellers)bySec[f.sec||0].push(f);
  // what the region's buyers want from each industry settles in over the first months, so that the jobs people start in match what's bought
  const DA=M.dAdj||(M.dAdj=SECTORS.map(()=>1));
  const hw=M.hshare.map((v,k)=>bySec[k].length?v*M.sx.hh[k]*DA[k]:0),hwT=sumv(hw);
  let shopW=null,shopT=0;if(M.zones&&bySec[RETAIL].length>1){const rho=M.remoteOn?0.65:0.4,J=M.zones.map(()=>0),R=M.zones.map(()=>0),n=M.zones.map(()=>0);for(const f of M.firms)if(f.zone>=0)J[f.zone]+=f.workers.length;for(const h of M.hh)R[h.zone]++;for(const f of bySec[RETAIL])if(f.zone>=0)n[f.zone]++;
    const tj=sumv(J)||1,tr=sumv(R)||1;shopW=bySec[RETAIL].map(f=>f.zone<0?0.01:((1-rho)*J[f.zone]/tj+rho*R[f.zone]/tr)/n[f.zone]+0.0005);shopT=sumv(shopW);for(let i=1;i<shopW.length;i++)shopW[i]+=shopW[i-1];}// running totals, for a fast pick
  // a firm sells from what it has on hand, and hears about every order it couldn't fill: that, not a guess, is its signal to make more
  const live=new Set(sellers);
  const buy=(f,amt)=>{if(amt<=0)return 0;const want=amt/f.p;const q=Math.max(0,Math.min(f.inv,want));f.inv-=q;f.sold+=q;f.rev+=q*f.p;if(want>q)f.unmet+=want-q;return q*f.p;};
  // big buyers (export customers, the government, town budgets) spread an order across a sector's firms roughly by size, the way contracts are let
  const spread=(k,amt)=>{const pool=bySec[k];if(!pool||!pool.length||amt<=0)return amt;let tot=0;for(const f of pool)tot+=f.Lw;let left=amt;for(const f of pool)left-=buy(f,amt*f.Lw/tot);
    if(left>0.0001){const byP=pool.slice().sort((a,b)=>a.p-b.p);for(const f of byP){if(left<=0.0001)break;const u0=f.unmet;left-=buy(f,left);f.unmet=u0;}}return left;};
  for(const f of M.firms)f.Lw=Math.max(0.5,f.L||0)*(0.9+0.2*rnd());
  for(const h of shuffle(M.hh.slice())){
    h.perm=h.perm===undefined?h.inc:0.88*h.perm+0.12*h.inc;
    let budget=(SPEND_K*h.perm+0.045*(h.savings-bufferMult*h.perm))*conf*rateEff*(pand?0.82:1);
    budget=Math.max(budget,Math.min(Math.max(0,h.savings),0.3*aws));budget=Math.min(budget,Math.max(0,h.savings));
    if(budget<=0){continue;}
    const imp=budget*IMPORT;imports+=imp;let left=budget-imp;const hm=h.age>=65?1.7:h.age>=45?1.1:0.75;
    for(let round=0;round<2&&left>0.0001;round++){let k=pickW(hw,hwT);if(hm>1&&k!==HEALTH&&rnd()<(hm-1)*M.hshare[HEALTH])k=HEALTH;else if(hm<1&&k===HEALTH&&rnd()<1-hm)k=pickW(hw,hwT);const pool=bySec[k].length?bySec[k]:sellers;const picks=[];for(let j=0;j<3;j++)picks.push(k===RETAIL&&shopW?pool[pickC(shopW)]:pool[Math.floor(rnd()*pool.length)]);picks.sort((a,b)=>a.p-b.p);
      // people are regulars: most of what they spend in a sector goes to the place they usually go, unless a rival is clearly cheaper or theirs closed;
      // the rest is split among a few others, leaning to the cheaper ones. That keeps a firm's sales from swinging wildly month to month.
      const SH=h.shop||(h.shop={});let reg=SH[k];if(reg&&(!live.has(reg)||reg.p>picks[0].p*1.12||rnd()<0.03))reg=null;
      if(!reg){const lw=picks.map(f=>f.Lw);let r=rnd()*sumv(lw),q=0;while(q<picks.length-1&&r>lw[q]){r-=lw[q];q++;}reg=picks[q];SH[k]=reg;}// a new regular: busier places win more of them
      const amt=left;left-=buy(reg,amt*0.6);const w=picks.map(f=>Math.pow(picks[0].p/f.p,4)),tw=sumv(w);for(let q=0;q<picks.length&&left>0.0001;q++)left-=buy(picks[q],Math.min(left,amt*0.4*w[q]/tw));
      // anything still unspent goes to whoever has stock, without counting twice as turned away
      for(const f of picks){if(left<=0.0001)break;const u0=f.unmet;left-=buy(f,left);f.unmet=u0;}
      for(let j=0;j<6&&left>0.0001;j++){const f=pool[Math.floor(rnd()*pool.length)];if(f.inv<=0)continue;const u0=f.unmet;left-=buy(f,left);f.unmet=u0;}}
    const spent=budget-left;h.savings-=spent;h.bSp=spent;spentAll+=spent;
    if(rnd()<(h.age>=65?0.003:0.0015)){const bill=(h.ret?0.4:1)*Math.max(0.3*aws,h.perm||0)*1.5*((h.gross||0)<0.2*aws?0.1:1);/* MassHealth covers most of a low-income family’s bill */medBills+=bill;h.savings-=bill;story(h,t,'A big medical bill: '+fmt$(bill));}
    if(h.savings<0.05*aws&&!h.broke){h.broke=true;story(h,t,'Savings ran out');}else if(h.savings>aws)h.broke=false;}
  // ---- exports: the rest of the world buys the region's services and goods, roughly paying for its imports ----
  M.expBase=M.expBase===undefined?imports:0.85*M.expBase+0.15*imports;
  const mo=(t-1)%12,summer=1+0.22*Math.cos(2*Math.PI*(mo-6.5)/12);// visitors and flights through Logan peak in July and August
  const xw=SECTORS.map((x,k)=>bySec[k].length?x.exp*M.sx.exp[k]*(x.id==='air'?summer:1):0),xT0=sumv(SECTORS.map((x,k)=>bySec[k].length?x.exp:0))||1;
  let X=M.expBase*sumv(xw)/xT0,xLeft=X;{const raw=sumv(xw);for(let k=0;k<xw.length;k++)xw[k]*=DA[k];const adj=sumv(xw)||1;for(let k=0;k<xw.length;k++)xw[k]*=raw/adj;}
  {const xT=sumv(xw)||1;xLeft=0;for(let k=0;k<xw.length;k++)if(xw[k]>0)xLeft+=spread(k,X*xw[k]/xT);}
  M.exports=X-xLeft;M.imports=imports;
  // ---- government purchases ----
  let G=P.gov/100*M.potential*M.A*M.cpi+(M.carry||0)+(M.transitSpend||0),gLeft=G;
  const gw=SECTORS.map((x,k)=>bySec[k].length?x.gov*M.sx.gov[k]:0);const gScale=sumv(gw)/(sumv(SECTORS.map((x,k)=>bySec[k].length?x.gov:0))||1);G*=gScale;gLeft=G;{const raw=sumv(gw);for(let k=0;k<gw.length;k++)gw[k]*=DA[k];const adj=sumv(gw)||1;for(let k=0;k<gw.length;k++)gw[k]*=raw/adj;}
  {const gT=sumv(gw)||1;gLeft=0;for(let k=0;k<gw.length;k++)if(gw[k]>0)gLeft+=spread(k,G*gw[k]/gT);}
  // ---- town services, job training, homebuilding, flood repairs and the seawall ----
  // these bills are already paid (by families, towns or the state), so the part providers can't fill from stock this month still reaches them,
  // as cash for work they owe (like a booked contract): it isn't counted as sales, so prices and output aren't changed by it
  let repPaid=0,repOwn=0;const outside=SECTORS.map(()=>0);
  {const spendOn=(w,amt)=>{const tot=sumv(w);if(tot<=0||amt<=0)return amt;let left=0;for(let k=0;k<w.length;k++)if(w[k]>0){const want=amt*w[k]/tot,l=spread(k,want),pool=bySec[k];
      if(l>0&&pool&&pool.length){let lw=0;for(const f of pool)lw+=f.Lw;for(const f of pool)f.cash+=l*f.Lw/lw;}else{left+=l;outside[k]+=l;}}return left;};
    // a bill for an industry with no firms here (say, no hospital left) is still paid, to providers outside the region
    // (patients go to a Boston hospital): what spendOn() can't place is counted as imports, money crossing the border
    const away=(left)=>{imports+=left;};
    if(M.townSpend)away(spendOn(TOWNW,M.townSpend));
    if(M.careSpend>(M.careInformal||0))away(spendOn(SECTORS.map(x=>x.id==='edu'?1:0),M.careSpend-(M.careInformal||0)));// childcare centers (informal sitters were paid directly)
    if(M.trainSpend||M.ccSpend||M.nurseSpend)away(spendOn(SECTORS.map(x=>x.id==='edu'?1:0),(M.trainSpend||0)+(M.ccSpend||0)+(M.nurseSpend||0)));
    const hwv=SECTORS.map(x=>x.id==='health'?1:0);M.medicare=M.hh.reduce((a,h)=>a+(h.ret?0.07*aws:0),0);away(spendOn(hwv,M.medicare+medBills));
    // flood repairs: this month's bill (one sixth of the full cost) goes to construction; flooded homeowners still here pay their
    // share of it, and business owners pay only what's left, so each repair dollar is charged once
    if(M.repairLeft>0&&M.repairSpend>0){repPaid=M.repairSpend;const owe=M.repairOwn||{};
      for(const h of M.hh){const x=owe[h.uid];if(x>0&&!h.gone){h.savings-=x;repOwn+=x;}}
      M.repairLeft--;if(!M.repairLeft){M.repairSpend=0;M.repairOwn=null;}}
    const bw=SECTORS.map(x=>x.id==='build'?1:0),cons=(M.devSpend||0)+(M.wsDev||0)+repPaid+(M.wallSpend||0);
    if(cons>0){away(spendOn(bw,cons));const priv=(M.devSpend||0)+(M.wsDev||0)+repPaid-repOwn;if(priv>0){const ow=M.hh.filter(h=>h.owner&&h.savings>0),tot=ow.reduce((a,h)=>a+h.savings,0)||1;for(const h of ow)h.savings-=priv*h.savings/tot;}}}
  const gSpent=G-gLeft+(M.trainSpend||0)+(M.ccSpend||0)+(M.nurseSpend||0)+(M.wallSpend||0)+(M.medicare||0);
  // ---- firm accounts, credit, bankruptcy ----
  const loans0=M.firms.reduce((a,f)=>a+f.debt,0);const capRatio=loans0?M.bank.capital/loans0:1;
  const approve=capRatio>=0.1?0.97:capRatio>=0.05?0.3+(capRatio-0.05)/0.05*0.67:0.08;
  let corp=0,bankIncome=0,losses=0,bankruptNow=[];const owners=M.hh.filter(h=>h.owner);
  if((M.t-(M.t0c===undefined?(M.t0c=M.t-1):M.t0c))<=18){const dm=SECTORS.map(()=>0),sp=SECTORS.map(()=>0);for(const f of M.firms){dm[f.sec||0]+=f.sold+f.unmet;sp[f.sec||0]+=f.out;}
    for(let k=0;k<DA.length;k++)if(sp[k]>0&&dm[k]>0)DA[k]=clampv(DA[k]*clampv(Math.pow(sp[k]/dm[k],0.7),0.8,1.25),0.25,4);}
  for(const f of M.firms){f.cash+=f.rev;f.lastSales=f.sold+f.unmet;f.revAvg=f.revAvg?0.8*f.revAvg+0.2*f.rev:f.rev;
    const rate=M.r+0.02+0.03*Math.min(2,f.debt/Math.max(0.01,f.revAvg*6));const interest=f.debt*rate/12;f.cash-=interest;bankIncome+=interest;
    const profit=f.rev-f.wb-f.energyCost-interest;if(profit>0){const ct=profit*P.corpTax/100;f.cash-=ct;corp+=ct;}
    const buffer=2*f.wb+0.01;
    if(f.cash>buffer*1.5){const div=0.4*(f.cash-buffer*1.5);f.cash-=div;const each=div/owners.length;for(const o of owners)o.div=(o.div||0)+each;}
    const debtTarget=f.revAvg*1.5;if(f.debt>debtTarget&&f.cash>buffer){const rp=Math.min(f.debt-debtTarget,0.05*(f.cash-buffer));f.debt-=rp;f.cash-=rp;}
    if(f.cash<0){const need=-f.cash+0.5*f.wb;const lev=(f.debt+need)/Math.max(0.01,f.revAvg*6);
      if(lev<1.6&&rnd()<approve){f.debt+=need;f.cash+=need;f.distress=0;if(need>f.wb*1.5)story(f,t,'Borrowed '+fmt$(need)+' to cover costs');}
      else{f.distress=(f.distress||0)+1;
        if(f.distress>=3)bankruptNow.push(f);
        else{story(f,t,'Refused credit; cutting staff');const ws=shuffle(f.workers.slice());const cut=Math.ceil(ws.length*0.2);for(const h of ws.slice(0,cut))fire(M,h,'Laid off as '+firmLabel(f)+' ran short of cash');f.w*=0.98;}}}
    else f.distress=0;}
  // a bankrupt firm's cash goes to the bank and the bank writes off the rest of the loan (there are no machines or buildings in the model to sell);
  // in the rare case cash covers the loan, what is left goes to the owners
  for(const f of bankruptNow){const gap=f.debt-f.cash;if(gap>=0)losses+=gap;else if(owners.length)for(const o of owners)o.div=(o.div||0)-gap/owners.length;else losses+=gap;for(const h of f.workers.slice())fire(M,h,firmLabel(f)+' went bankrupt');story(f,t,'Went bankrupt');M.firms=M.firms.filter(x=>x!==f);M.dead=(M.dead||[]);M.dead.push(f);if(M.dead.length>20)M.dead.shift();}
  M.bankrMonth=bankruptNow.length;
  if(bankruptNow.length>=3)logEv(M,bankruptNow.length+' firms went bankrupt this month','bad');
  // ---- entry ----
  // demand counts what local firms sold or turned away, plus what had to be bought outside the region because no firm here makes it
  // (outside[], from spendOn above): without that, an industry with no firms looked like one with no customers
  const secDem=SECTORS.map((_,k)=>outside[k]/Math.max(0.01,M.cpi)),secOut=SECTORS.map(()=>0);for(const f of M.firms){secDem[f.sec||0]+=f.lastSales;secOut[f.sec||0]+=f.out;}
  const found=(f)=>{const avgS=M.firms.reduce((a,x)=>a+x.lastSales,0)/Math.max(1,M.firms.length);
    f.expD=avgS*0.5;f.lastSales=f.expD;f.cash=aws*20;f.debt=f.cash;if(M.zones){const w=M.zones.map(z=>z.jobs*z.sj[f.sec]+0.0001);f.zone=pickW(w);}M.firms.push(f);story(f,t,'Founded with a bank loan ('+SECTORS[f.sec].name.toLowerCase()+')'+(M.zones?' in '+M.zones[f.zone].name:''));};
  // an industry the region has (say, health care) that lost its last firm while people still paid for it outside the region gets a new firm
  // right away, even when the region is at its firm limit M.nf: the limit only slows ordinary entry, and closings bring the count back down
  for(let k=0;k<NS;k++)if(outside[k]>0&&M.mix[k]>0&&capRatio>0.05&&!M.firms.some(f=>(f.sec||0)===k)){const f=newFirm(M,M.cpi,aws);f.sec=k;found(f);}
  for(let k=0;k<Math.ceil(3*M.nf/NF0);k++)if(M.firms.length<M.nf&&capRatio>0.05&&rnd()<0.25+0.02*(M.nf-M.firms.length)*NF0/M.nf){const f=newFirm(M,M.cpi,aws);
    // new firms open where demand is outrunning what existing firms make
    f.sec=pickW(SECTORS.map((_,j)=>Math.max(0.002,M.mix[j])*Math.pow(clampv(secDem[j]/Math.max(0.01,secOut[j]),0.5,2),3)));found(f);}
  // ---- bank ----
  M.bank.capital+=bankIncome-depInt-losses;
  const loans1=M.firms.reduce((a,f)=>a+f.debt,0);
  if(M.bank.capital>0.12*loans1){const ex=M.bank.capital-0.12*loans1;M.bank.capital-=ex*0.5;const each=ex*0.5/owners.length;for(const o of owners)o.div=(o.div||0)+each;}
  if(M.bank.capital<0.02*loans1){const need=0.08*loans1-M.bank.capital;M.bank.capital+=need;M.gov.debt+=need;logEv(M,'The bank is insolvent. The government steps in to rescue it','bad');}
  // ---- government ----
  const govInt=Math.max(0,M.gov.debt)*M.r/12;
  if(govInt>0){let tot=0;for(const h of M.hh)tot+=Math.max(0,h.savings);for(const h of M.hh)if(h.savings>0)h.div=(h.div||0)+govInt*h.savings/tot;}
  const surplus=taxes+corp-(gSpent+transfers+govInt);M.gov.debt-=surplus;
  // the month's money, for the flows picture (per simulated household; rent is added when it's paid)
  {let w=0;for(const h of M.hh)if(h.emp!==null)w+=h.wage;M.flow={t,wages:w,spend:spentAll,imports,exports:M.exports,migIn:M.migIn||0,migOut:M.migOut||0,travel:travelPaid,taxes,corp,transfers:transfers+(M.zones?(M.vchCost||0)+(M.raftMonth||0):0),gov:gSpent,govInt,bank:bankIncome,mort:M.mortPaid||0,rent:M.rentPool||0,repair:repPaid,repairOwn:repOwn,outside};}
  M.imports=imports;// households' imports plus bills placed outside the region
  {const ng=M.hist.ngdp.length?M.hist.ngdp.slice(-12).reduce((a,b)=>a+b,0)*12/Math.min(12,M.hist.ngdp.length):1;M.carry=(surplus>0&&M.gov.debt/ng<0.6)?surplus*0.8:0;}
  // ---- statistics ----
  let rev=0,q=0;for(const f of M.firms){rev+=f.rev;q+=f.sold;}
  if(q>0){const p=rev/q;M.cpi=0.5*M.cpi+0.5*p;}
  M.cpiHist.push(M.cpi);
  const c12=M.cpiHist.length>12?M.cpiHist[M.cpiHist.length-13]:M.cpiHist[0];
  const inflNow=(M.cpi/c12-1)*(M.cpiHist.length>12?1:12/Math.max(1,M.cpiHist.length-1));
  const unempNow=M.hh.filter(h=>h.emp===null&&!h.ret).length/laborForce(M);M.nh=M.hh.length;
  M.lastNGDP=rev;M.ngdpTrend=M.ngdpTrend*0.92+rev*0.08;
  const H=M.hist;H.gdp.push(q);H.ngdp.push(rev);H.infl.push(inflNow*100);H.unemp.push(unempNow*100);H.rate.push(M.r*100);
  H.gini.push(gini(wealthAll(M)));const ng12=H.ngdp.slice(-12).reduce((a,b)=>a+b,0)*(12/Math.min(12,H.ngdp.length));
  {const sj=SECTORS.map(()=>0);for(const f of M.firms)sj[f.sec||0]+=f.workers.length;SECTORS.forEach((x,k)=>{const key='s_'+x.id;(H[key]=H[key]||[]).push(sj[k]);});}
  if(M.zones){const un=M.zones.map(()=>0),nn=M.zones.map(()=>0);const lfz=M.zones.map(()=>0);for(const h of M.hh){nn[h.zone]++;if(!h.ret){lfz[h.zone]++;if(h.emp===null)un[h.zone]++;}}M.zones.forEach((z,i)=>{z.lE=z.lE===undefined?lfz[i]:0.8*z.lE+0.2*lfz[i];z.uE=z.uE===undefined?un[i]:0.8*z.uE+0.2*un[i];z.nE=z.nE===undefined?nn[i]:0.8*z.nE+0.2*nn[i];});}
  if(M.zones){let r=0,hp=0,w=0;for(const z of M.zones){const n=z.n0||1;r+=z.rentU*n;hp+=(z.hp||0)*n;w+=n;}(H.rent=H.rent||[]).push(r/w);(H.hprice=H.hprice||[]).push(hp/w);(H.own=H.own||[]).push(M.hh.filter(h=>!h.renter).length/M.hh.length*100);(H.mort=H.mort||[]).push(mortRate(M)*100);}
  (H.pop=H.pop||[]).push(M.hh.length);(H.ngap=H.ngap||[]).push((M.nurseGap||0)*100);if(M.zones)(H.evict=H.evict||[]).push(M.evictedNow||0);
  // the chronicle notes turns in the job market and the year's rents, not just the central bank
  if(H.unemp.length>4&&M.t-(M.lwT||-99)>=6){const du=H.unemp.at(-1)-H.unemp.at(-4);if(du>=1.5){M.lwT=M.t;logEv(M,'Layoffs spread: unemployment up '+du.toFixed(1)+' points in three months, to '+H.unemp.at(-1).toFixed(1)+'%','bad');}else if(du<=-1.5){M.lwT=M.t;logEv(M,'Hiring picks up: unemployment down '+(-du).toFixed(1)+' points in three months, to '+H.unemp.at(-1).toFixed(1)+'%','good');}}
  if(H.rent&&H.rent.length>13&&M.t%12===0){const g=(H.rent.at(-1)/H.rent.at(-13)-1)*100;logEv(M,'Rents '+(g>=0?'rose ':'fell ')+Math.abs(g).toFixed(1)+'% this year across the region',g>6?'bad':'');}
  H.debt.push(M.gov.debt/ng12*100);H.bankr.push(bankruptNow.length);H.wage.push(avgMonthlyWage(M)/M.cpi);H.credit.push(capRatio*100);
  // recession detection: 3-month real output vs 6 months earlier
  if(H.gdp.length>9){const a=H.gdp.slice(-3).reduce((x,y)=>x+y,0),b=H.gdp.slice(-9,-6).reduce((x,y)=>x+y,0);
    const fall=a<b*0.985;if(fall&&!M.inRec){M.inRec=true;M.recession.push([t,t]);logEv(M,'Recession: output is falling','bad');}
    else if(M.inRec){if(a>b*1.0){M.inRec=false;logEv(M,'Recession over: output growing again','good');}else M.recession[M.recession.length-1][1]=t;}
    if(M.inRec)M.recession[M.recession.length-1][1]=t;}
  if(inflNow>0.06&&!M.hotInfl){M.hotInfl=true;logEv(M,'Inflation above 6%','bad');}else if(inflNow<0.04)M.hotInfl=false;
  if(unempNow>0.1&&!M.hiU){M.hiU=true;logEv(M,'Unemployment above 10%','bad');}else if(unempNow<0.08)M.hiU=false;
}
// ---- owning a home: prices follow rents and mortgage rates; mortgages are fixed-rate, so a rate rise hits buyers, not people who already own ----
const MORT_SPREAD=0.017,MORT_YEARS=30;
function mortRate(M){return M.r+(M.mspread!=null?M.mspread:MORT_SPREAD);}
// a home's price is a year's rent divided by a yield that rises with mortgage rates (about 22 years' rent at a 6.5% mortgage)
function homeYield(M){return clampv(0.045+0.35*(mortRate(M)-0.065),0.03,0.07);}
function annuity(bal,rate,months){const r=rate/12;return r>0?bal*r/(1-Math.pow(1+r,-months)):bal/months;}
// start from today's numbers: the policy rate, a year of inflation, unemployment and the mortgage spread
function applyLive(M,L){CUR=M;if(!L)return;
  if(L.rate!=null){M.r=L.rate/100;M.lastRateLogged=M.r;}
  if(L.mort!=null&&L.rate!=null)M.mspread=Math.max(0.005,(L.mort-L.rate)/100);
  if(L.infl!=null){const g=Math.pow(1+L.infl/100,1/12);const c=M.cpi;M.cpiHist=[];for(let k=12;k>=0;k--)M.cpiHist.push(c/Math.pow(g,k));M.piE=(0.5*L.infl/100+0.5*0.02)/12;}
  if(L.unemp!=null){const lf=M.hh.filter(h=>!h.ret),want=Math.round(lf.length*L.unemp/100);let un=lf.filter(h=>h.emp===null);
    if(un.length<want){for(const h of shuffle(lf.filter(h=>h.emp!==null)).slice(0,want-un.length))fire(M,h,'Lost a job');}
    else if(un.length>want){const firms=M.firms;for(const h of shuffle(un).slice(0,un.length-want))hire(M,firms[Math.floor(rnd()*firms.length)],h,true);}
    for(const h of M.hh)h.story=[];}
  // oil up 10% or more over 90 days: start with energy costs raised by that much, fading over a year
  if(L.energy!=null&&L.energy>=10){M.shock.energy=12;M.shock.eAmp=Math.min(2,L.energy/100);}
  M.live=Object.assign({},L);}
function owning(M,P,t){if(M.mspread!=null)M.mspread+=(MORT_SPREAD-M.mspread)/36;const Z=M.zones,y=homeYield(M),mr=mortRate(M);
  for(const z of Z){const target=z.rentU*12/y;z.hp=z.hp===undefined?target:z.hp+(target-z.hp)/18;/* prices adjust over a year or two */if(z.hp0===undefined)z.hp0=z.hp;}
  if(!M.mortInit){M.mortInit=1;// existing owners: about two thirds of those under 65 still have a mortgage, taken out at the rates of the past 15 years
    for(const h of M.hh){if(h.renter||h.age>=65||rnd()>0.68)continue;const left=0.25+0.75*rnd(),rate=0.028+0.035*rnd();h.mrate=rate;h.mbal=Z[h.zone].hp*h.size*0.8*left;h.mpay=annuity(h.mbal,rate,Math.round(MORT_YEARS*12*left));}}
  // payments go to the lenders: savers, in proportion to what they hold
  let paid=0,bought=0,sold=0,sumR=0,nR=0;
  for(const h of M.hh){if(!(h.mbal>0))continue;const pay=Math.min(h.mpay,h.mbal*(1+h.mrate/12));h.mbal-=pay-h.mbal*h.mrate/12;h.savings-=pay;h.bHo=pay;h.inc-=pay;paid+=pay;sumR+=h.mrate;nR++;
    if(h.mbal<=1e-6){h.mbal=0;h.mpay=0;story(h,t,'Paid off the mortgage');}}
  // renters with a down payment buy when the monthly cost fits their income; higher rates price them out
  for(const h of M.hh){if(!h.renter||h.sub||h.ret||h.age<25||h.age>62||h.emp===null)continue;const z=Z[h.zone],price=z.hp*h.size,down=0.035*price;
    if(h.savings<down+(h.perm||0))continue;const pay=annuity(price-down,mr,MORT_YEARS*12)+price*0.012/12;// mortgage plus property tax
    if(pay>0.36*Math.max(0.01,h.gross||0))continue;if(rnd()>0.012)continue;
    h.renter=false;h.burden=0;h.bm=0;h.savings-=down;paid+=down;h.mbal=price-down;h.mrate=mr;h.mpay=annuity(h.mbal,mr,MORT_YEARS*12);bought++;
    story(h,t,'Bought a home in '+z.name+' for '+fmt$(price)+' with a '+(mr*100).toFixed(1)+'% mortgage');}
  // older owners sell and rent, or move in with family; the sale pays off what is owed
  let cashOut=0;for(const h of M.hh){if(h.renter||h.age<72||rnd()>0.002)continue;const price=Z[h.zone].hp*h.size,eq=Math.max(0,price-(h.mbal||0));
    h.renter=true;h.mbal=0;h.mpay=0;h.savings+=eq*0.5;cashOut+=eq*0.5;sold++;story(h,t,'Sold the house and moved to a rental');}
  // the buyers' cash (a down payment and a new loan) comes from savers, the same people mortgage payments go to below
  if(cashOut>0){let tot=0;for(const h of M.hh)if(h.savings>0)tot+=h.savings;if(tot>0)for(const h of M.hh)if(h.savings>0)h.savings-=cashOut*h.savings/tot;}
  if(paid>0){let tot=0;for(const h of M.hh)if(h.savings>0)tot+=h.savings;if(tot>0)for(const h of M.hh)if(h.savings>0)h.div=(h.div||0)+paid*h.savings/tot;}
  M.boughtNow=bought;M.soldNow=sold;M.bought=(M.bought||0)+bought;M.mortAvg=nR?sumR/nR:mr;M.mortPaid=paid;}
// ---- the rest of Greater Boston, beyond Chelsea's map: not simulated household by household, but felt ----
// Rents across the rest of the region start from each town's real rent (ACS) and grow a little faster than prices
// (an estimate: about 1% a year above inflation, roughly Greater Boston's long-run pace). When the map gets dear relative to the
// region, priced-out renters leave for cheaper towns by name and fewer movers arrive; when it's cheap, more come from elsewhere in the region.
const REGION_REAL=0;
function regionTowns(M){if(M._rt)return M._rt;if(M.net!=='corridor'||typeof GB_ZONES==='undefined'||!M.zones)return M._rt=[];const on=new Set(M.zones.map(z=>z.id).concat(['boston']));
  const c0=(GB_ZONES.find(z=>z.id==='chelsea')||{c:[-71.03,42.39]}).c,km=c=>Math.hypot((c[0]-c0[0])*82,(c[1]-c0[1])*111);// distance from Chelsea, km
  return M._rt=GB_ZONES.filter(z=>!on.has(z.id)&&z.rent&&z.hh>3000&&(z.cat==='rapid'||z.cat==='rail'||z.cat==='adjacent')).map(z=>Object.assign({km:z.c?km(z.c):40},z));}
function regionMonth(M){const Z=M.zones;if(!Z||M.net!=='corridor')return;const R=M.region=M.region||{idx:1,cpi:M.cpi,map0:0,out:0,in:0,where:{}};
  R.idx*=Math.max(0.97,Math.min(1.03,M.cpi/(R.cpi||M.cpi)))*(1+REGION_REAL/12);R.cpi=M.cpi;
  let w=0,v=0;for(const z of Z){if(!(z.rent0>0))continue;const n=Math.max(1,z.n0||1);w+=n;v+=n*z.rentU/z.rent0;}const map=w?v/w:1;
  R.rr=map/R.idx;// above 1: the map has grown dearer than the rest of the region since the start
}
// a cheaper town in the region for someone priced out of zone z, weighted by how many people live there (real rents, scaled by the regional index)
function regionDest(M,z,h){const T=regionTowns(M);if(!T.length)return null;const R=M.region||{idx:1};const now$=z.rent$*(z.rent0>0?z.rentU/z.rent0:1);
  // how much cheaper a town is decides how likely it is, smoothly: a town at about the same rent (Lynn next to Chelsea) still draws some
  // priced-out renters (a renewal at today's market rent vs. an older lease elsewhere), a clearly cheaper one draws many, a dearer one none
  const aff=x=>{const r=x.rent*R.idx/now$;return r>=1.03?0:1/(1+Math.exp((r-0.96)/0.025));};
  const ok=T.filter(x=>aff(x)>0.02);if(!ok.length)return null;const w=ok.map(x=>aff(x)*x.hh*Math.exp(-x.km/14)*(x.cat==='rapid'?1.6:x.cat==='rail'?1:0.7)*(GATEWAY[x.id]?1+GATEWAY[x.id]*0.25:1));return ok[pickW(w)];}// most moves are short: people keep their jobs, schools and family
function housing(M,P,t){regionMonth(M);M.raftMonth=0;if(M.zones)for(const z of M.zones)z.awayNow=null;const Z=M.zones;let pool=0,vchCost=0;const byRent=Z.map((_,i)=>i).sort((a,b)=>Z[a].rentU-Z[b].rentU||a-b);// places from cheapest: the first one that fits is the cheapest that fits
  // state rental vouchers (lever): renters paying over half their income get one as funding allows, lowest incomes first; up to 4% more of renters
  if(P.vouchers&&M.traits){const cap=Math.round(0.04*M.hh.filter(h=>h.renter).length);let have=0;for(const h of M.hh)if(h.vch)have++;
    if(have<cap){const R=M.hh.filter(h=>h.renter&&!h.sub&&!h.dbl&&h.burden>0.5).sort((a,b)=>(a.gross||0)-(b.gross||0));
      for(const h of R){if(have>=cap)break;if(hu(h.uid,t*29+3)<0.15){h.sub=true;h.vch=1;h.bm=0;have++;story(h,t,'Got a state rental voucher: rent is now 30% of income');}}}}const occ=Z.map(()=>0);for(const h of M.hh)occ[h.zone]++;
  owning(M,P,t);
  for(const z of Z){z.demand=0;z.leaving=0;}
  // what each tenant pays: the market rent when they moved in, raised each month; under the cap by no more than inflation (at most 5% a year), except in new buildings
  const ch0=M.cpiHist,c120=ch0.length>12?ch0[ch0.length-13]:ch0[0],capG=clampv(M.cpi/c120-1,0,0.05)/12;
  for(const h of M.hh){if(!h.renter)continue;const z=Z[h.zone];if(!(h.rentL>0)){h.rentL=z.rentU;h.newb=rnd()<Math.min(0.5,(z.added||0)/Math.max(1,z.units))?1:0;}
    h.rentL=(P.rentcap||z.rentcap)&&!h.newb?Math.min(z.rentU,h.rentL*(1+capG)):z.rentU;}
  // doubling up counts as one apartment in the market: the room they left is usually re-let, so it doesn't loosen rents or pull in movers
  const hostOf=new Map();if(M.traits)for(const h of M.hh)if(h.guests>0)hostOf.set(h.uid,h);
  for(const h of M.hh){if(!h.renter){h.burden=0;continue;}const z=Z[h.zone];
    if(h.dbl){const host=hostOf.get(h.dbl);const share=0.45*h.rentL*h.size;h.savings-=share;h.bRt=share;h.inc-=share;if(host)host.savings+=share;else pool+=share;/* no host left: it goes to the landlord */h.burden=share/Math.max(0.01,h.gross||0.01);h.bm=0;continue;}
    const rent=h.sub?0.3*Math.max(0,h.gross||0):h.rentL*h.size;
    h.savings-=rent;h.inc-=rent;h.bRt=rent;pool+=rent;if(h.vch){const g=Math.max(0,h.rentL*h.size-rent);pool+=g;vchCost+=g;}h.burden=rent/Math.max(0.01,h.gross||0.01);
    if(h.burden>0.5&&!(h.savings>18*rent)&&(!h.ret||rnd()<0.2))h.bm++;else if(h.burden<=0.5)h.bm=Math.max(0,h.bm-1);}// savings that cover a year and a half of rent buy time; older renters on fixed incomes hang on far longer before they're forced out
  // rent goes to landlords: half to shareholders, half spread over homeowners
  M.rentPool=pool;M.vchCost=vchCost;if(vchCost>0)M.gov.debt+=vchCost;// the state pays the landlord the rest of the rent
  const sh=M.hh.filter(h=>h.owner),ho=M.hh.filter(h=>!h.renter);for(const h of sh)h.div=(h.div||0)+pool*0.5/Math.max(1,sh.length);for(const h of ho)h.div=(h.div||0)+pool*0.5/Math.max(1,ho.length);
  const vac=i=>Z[i].units-occ[i];
  const move=(h,to,why,displaced)=>{const from=h.zone;h.rentL=Z[to].rentU;h.newb=rnd()<Math.min(0.5,(Z[to].added||0)/Math.max(1,Z[to].units))?1:0;h.arr=0;h.case=0;h.dbl=0;h.flooded=false;occ[from]--;occ[to]++;Z[from].leaving++;Z[from].movedOut++;Z[to].movedIn++;if(displaced){Z[from].displacedOut++;Z[from].yrDisplaced++;}h.zone=to;h.bm=0;
    M.moves.push({h:h.uid,from,to,t,displaced:!!displaced});if(M.moves.length>80)M.moves.shift();story(h,t,why);};
  for(const h of shuffle(M.hh.filter(x=>x.renter))){const z=Z[h.zone],inc=Math.max(0.01,h.gross||0.01);
    if(h.sub||h.dbl)continue;
    if(M.traits&&!(h.guests>0)&&((h.bm>=4||h.arr>=2)&&hu(h.uid,t*17+1)<(h.fb?0.75:0.4)||h.burden>0.55&&hu(h.uid,t*17+9)<(h.fb?0.012:0.004))){// doubling up: two households in one apartment, the most common answer to rents that outrun pay
      let host=null;for(let k=0;k<40;k++){const c=M.hh[Math.floor(hu(h.uid,t*19+k)*M.hh.length)];if(c&&c!==h&&c.renter&&!c.dbl&&!(c.guests>=2)&&c.zone===h.zone&&!c.sub&&(c.burden||1)<0.55&&(!h.fb||c.fb||k>25)){host=c;break;}}
      if(host){h.dbl=host.uid;host.guests=(host.guests||0)+1;h.bm=0;h.arr=0;h.case=0;z.doubled=(z.doubled||0)+1;story(h,t,'Moved in with another family in '+z.name+' to split the rent: two households in one apartment');story(host,t,'Took in another family to share the rent');continue;}}
    if(h.bm>=4||h.arr>=2&&hu(h.uid,t*17+3)<0.3){// priced out, or falling behind: most families who can't pay leave before a landlord goes to court: look for somewhere affordable with a vacancy
      // a family looking for somewhere cheaper weighs every cheaper place it can still get to work from, more likely where more homes are empty and the commute is shorter, rather than all piling into the single cheapest neighborhood
      let best=-1,bv=1e9;{const cand=[],w=[];for(const i of byRent){if(i===h.zone||vac(i)<=0)continue;const tt=h.firm&&h.firm.zone>=0&&M.tt?ttFor(M,i,h.firm.zone,h.car)*remoteF(M,h.firm.sec):0;if(tt>maxC(M))continue;if(best<0){best=i;bv=Z[i].rentU*h.size;}if(Z[i].rentU<h.rentL*0.97){cand.push(i);w.push(vac(i)/(1+tt/30));}}
        if(cand.length){const k=cand[pickHu(w,hu(h.uid,t*17+11))];best=k;bv=Z[k].rentU*h.size;}}
      const R=M.region,leave=R&&(best<0||bv>=h.rentL*h.size*0.97||rnd()<0.25*clampv(R.rr||1,0.5,2));
      if(leave){const d=regionDest(M,z,h);if(d){h.gone=1;z.leaving++;z.movedOut++;z.displacedOut++;z.yrDisplaced++;z.leftRegion=(z.leftRegion||0)+1;R.out++;R.where[d.name]=(R.where[d.name]||0)+1;(z.away=z.away||{})[d.name]=(z.away[d.name]||0)+1;(z.awayNow=z.awayNow||{})[d.name]=(z.awayNow[d.name]||0)+1;M.moves.push({h:h.uid,from:h.zone,to:-1,t,displaced:true,away:d.name,dc:d.c});if(M.moves.length>80)M.moves.shift();story(h,t,'Priced out of '+z.name+', where rent took '+Math.round(h.burden*100)+'% of income. Left for '+d.name+' to find a lease they could afford');continue;}}
      if(best>=0&&bv<h.rentL*h.size*0.97){move(h,best,'Priced out of '+z.name+', where rent took '+Math.round(h.burden*100)+'% of income. Moved to '+Z[best].name,true);}
      else if(!R&&!h.gone&&hu(h.uid,t*17+4)<0.15){h.gone=1;z.leaving++;z.movedOut++;z.displacedOut++;z.yrDisplaced++;story(h,t,'Priced out of '+z.name+', where rent took '+Math.round(h.burden*100)+'% of income, with nothing cheaper nearby. Moved in with family '+(M.net==='ma'?'out of state':'outside the area'));}
      continue;}
    const r=rnd()*(P.rentcap&&h.rentL<z.rentU*0.95?2:1);// a capped rent is worth keeping: fewer moves
    if(h.burden<0.22&&r<0.006){// moving up: wants a pricier, more central neighborhood
      const opts=[],want=[];for(let i=0;i<Z.length;i++){if(i===h.zone)continue;const rr=Z[i].rentU*h.size;if(rr>z.rentU*h.size*1.05&&rr/inc<0.33){want.push(i);if(vac(i)>0)opts.push(i);}}
      const dw=Math.min(1,6/Math.max(1,want.length));for(const i of want)Z[i].demand+=dw;
      if(opts.length){// bigger places offer more choices (including an upgrade without leaving); short commutes win
        const fz=h.firm&&h.firm.zone>=0&&M.tt?h.firm.zone:-1,kid=h.kids&&h.kids.some(a=>a<16),wf=i=>Z[i].units*(fz>=0?Math.exp(-ttFor(M,i,fz,h.car)*remoteF(M,h.firm.sec)/30):1)*(kid&&Z[i].school!==undefined?Math.exp((Z[i].school-55)/20):1);
        let tot=wf(h.zone)*0.5;const ws=opts.map(i=>{const w=wf(i);tot+=w;return w;});let x=rnd()*tot,to=-1;for(let k=0;k<opts.length;k++){x-=ws[k];if(x<0){to=opts[k];break;}}
        if(to>=0)move(h,to,'Moved up from '+z.name+' to '+Z[to].name,false);}}
    else if(r<0.009){const to=M.hh[Math.floor(rnd()*M.hh.length)].zone;// destinations in proportion to where people live
      if(to!==h.zone&&vac(to)>0&&Z[to].rentU*h.size/inc<0.4)move(h,to,'Moved from '+z.name+' to '+Z[to].name,false);}}
  if(M.traits){const byU=new Map();for(const h of M.hh)if(h.guests>0)byU.set(h.uid,h);
    for(const h of M.hh){if(!h.dbl)continue;const host=byU.get(h.dbl),z=Z[h.zone];
      if(!host||host.zone!==h.zone){h.dbl=0;if(host)host.guests=Math.max(0,host.guests-1);h.rentL=z.rentU;story(h,t,'The family they lived with moved; they had to find their own place in '+z.name);continue;}
      const own=h.rentL*h.size/Math.max(0.01,h.gross||0.01);if(own<0.4&&vac(h.zone)>0&&hu(h.uid,t*23+2)<0.05){h.dbl=0;host.guests=Math.max(0,host.guests-1);h.rentL=z.rentU;story(h,t,'Moved into an apartment of their own again in '+z.name);}}
    const cnt=new Map();for(const h of M.hh)if(h.dbl)cnt.set(h.dbl,(cnt.get(h.dbl)||0)+1);for(const h of M.hh)if(h.guests||cnt.has(h.uid))h.guests=cnt.get(h.uid)||0;}
  // ---- evictions: renters three months behind on rent are taken to housing court ----
  {let ev=0,nFiled=0;const cap7k=7000/M.money*(M.cpi/(M.cpi0||M.cpi));
    for(const h of M.hh){if(!h.renter||h.dbl||h.gone)continue;const owed=-h.savings/Math.max(1e-9,(h.sub?0.3*Math.max(0.01,h.gross||0):h.rentL*h.size));if(owed>=1)h.arr=(h.arr||0)+1;else{h.arr=0;h.case=0;continue;}if(h.arr<3)continue;
      const z=Z[h.zone];
      if(z.rentFund&&!(h.rfT>t-12)){const help=Math.min(-h.savings,cap7k*3/7);h.savings+=help;h.rfT=t;h.arr=0;z.rfSpent=(z.rfSpent||0)+help;story(h,t,'The city’s emergency rent fund paid '+fmt$(help)+' of back rent');continue;}// City Hall's rent fund (budget option): up to $3,000 once a year
      if(P.counsel&&!(h.raft>0)){// emergency rental help clears up to $7,000 of back rent once, and a lawyer buys time
        const help=Math.min(-h.savings,cap7k);h.savings+=help;M.gov.debt+=help;M.raftSpend=(M.raftSpend||0)+help;M.raftMonth=(M.raftMonth||0)+help;h.raft=1;h.arr=0;story(h,t,'Emergency rental help paid '+fmt$(help)+' of back rent');continue;}
      // the landlord files in housing court; most cases settle with a payment plan, and about one in five ends in an eviction, a few months after the filing
      if(!h.case){if(rnd()<FILE_P){h.case=t;z.filed=(z.filed||0)+1;nFiled++;}continue;}
      const pEv=EVICT*(P.counsel?0.35:1)*(z.evictHelp||1)*(M.evictHelpAll||1);// a lawyer, and a city's rental-help grants (City Hall), lower the odds
      const x=rnd();if(x>=pEv){if(x<pEv+SETTLE_P*(P.counsel?1.4:1)){h.case=0;h.arr=0;story(h,t,'Agreed to a payment plan in housing court');}continue;}
      // an evicted family goes where it can find an empty apartment, cheaper places much more likely, but not all to the same one
      let best=-1,bv=1e9;{const cand=[],w=[];const r0=Z[byRent[0]].rentU;for(const i of byRent){if(i===h.zone||vac(i)<=0)continue;cand.push(i);w.push(vac(i)*Math.pow(r0/Z[i].rentU,4));}if(cand.length){best=cand[pickHu(w,hu(h.uid,t*17+12))];bv=Z[best].rentU*h.size;}}
      ev++;z.evicted=(z.evicted||0)+1;z.evR=(z.evR||0)+1;
      if(best>=0)move(h,best,'Evicted from '+z.name+' after '+h.arr+' months behind on rent. Moved to '+Z[best].name,true);else{h.gone=1;story(h,t,'Evicted from '+z.name+' after '+h.arr+' months behind on rent, with nowhere to go nearby');}}
    for(const z of Z)z.evR=(z.evR||0)*(11/12);(M.filedM=M.filedM||[]).push(nFiled);if(M.filedM.length>12)M.filedM.shift();M.evictedNow=ev;M.evictions=(M.evictions||0)+ev;}
  // households that left the area this month (priced out, evicted, moved in with family) no longer hold a home
  occ.fill(0);for(const h of M.hh)if(!h.gone)occ[h.zone]++;
  // ---- builders: homes go up where rents have risen and few are vacant, within what zoning allows ----
  {let done=0,where={},dev=0;const started=[],cpi0=M.cpi0||1;
    let appealed=0,killed=0,killedAt='',filed=0;const salt=(M.salt||0)>>>0;
    for(let i=0;i<Z.length;i++){const z=Z[i];z.pipe=z.pipe||[];z.blds=z.blds||[];z.permits=z.permits||[];
      // permitting: zoning room is not a building. A project waits on review first; where it needs a special permit, abutters can appeal,
      // and the more that's proposed at once, the more pushback. Multifamily allowed by right (the MBTA Communities law, c. 40A § 3A,
      // or a city's own by-right rezoning) gets site-plan review only: quicker, and much harder to appeal.
      // each project is a building with a lasting id, so the map can show it rising and then standing
      for(let k=z.pipe.length-1;k>=0;k--){let b=z.pipe[k];if(typeof b==='number')b=z.pipe[k]={m:b,id:M.bid=(M.bid||0)+1,t0:t-(BUILD_MONTHS-b)};
        b.m--;if(b.m<=0){const u=(b.fl||4)>=12?2:1;z.pipe.splice(k,1);z.units+=u;z.added=(z.added||0)+u;done+=u;where[z.name]=1;z.blds.push({id:b.id,t,fl:b.fl||4});if(z.blds.length>60)z.blds.shift();}}
      for(let k=z.permits.length-1;k>=0;k--){const p=z.permits[k];p.m--;if(p.m>0)continue;z.permits.splice(k,1);
        if(p.ap===1){p.ap=2;if(hu(p.id^salt,91)<0.3){killed++;killedAt=z.name;z.killed=(z.killed||0)+1;continue;}}// an appeal that drags on long enough kills about 3 in 10 projects
        z.pipe.push({m:BUILD_MONTHS,id:p.id,t0:t,fl:p.fl});started.push(z.name);}
      dev+=z.pipe.length*120*z.rentU/BUILD_MONTHS;
      const cap=Math.round(z.n0*((z.cap0||0.04)+(P.mbta3a&&isTowns(M)&&z.id!=='boston'?CAP3A[z.cat]||0:0)+(z.upzone?0.06:0)));const left=cap-(z.added||0)-z.pipe.reduce((a,b)=>a+bldU(b),0)-z.permits.reduce((a,b)=>a+bldU(b),0);if(left<=0)continue;
      const realRent=z.rentU/Math.max(1e-9,z.rent0*M.cpi/cpi0),tight=(z.v0||0.06)-vac(i)/z.units,margin=(realRent-1)*2+tight*3+(z.demand>0?0.05:0);
      if(margin<=0)continue;const mo=(t-1)%12,winter=(mo<=1||mo===11?0.55:1)*(P.rentcap?0.85:1);// fewer starts in the coldest months; and some builders hold back under a rent cap, as in St. Paul in 2021-22// fewer starts in the coldest months
      if(rnd()<Math.min(0.6,0.03*left*margin*winter)){const id=M.bid=(M.bid||0)+1,fl=storeys(M,z,P),right=byRight(M,z,P);
        const busy=clampv((z.pipe.length+z.permits.length)/Math.max(1,z.units)/0.02,0,1);// 2% of the housing stock already in the works draws a crowd to the hearings (this project not counted)
        let m=right?3+Math.floor(hu(id^salt,92)*4):8+Math.floor(hu(id^salt,93)*10)+Math.round(6*busy),ap=0;
        if(hu(id^salt,94)<(right?0.03:0.12+0.12*busy)){ap=1;m+=12+Math.floor(hu(id^salt,95)*13);appealed++;z.appeals=(z.appeals||0)+1;}
        z.permits.push({m,id,t0:t,fl,ap,right:right?1:0});filed++;}}
    M.devSpend=dev;M.builtAll=(M.builtAll||0)+done;if(P.mbta3a)M.built3a=(M.built3a||0)+done;
    M.lastBuilt={t,done,started:started.length,filed,appealed,killed};M.appealsAll=(M.appealsAll||0)+appealed;M.killedAll=(M.killedAll||0)+killed;
    if(killed&&hu(t,96)<0.5)logEv(M,'An appeal by neighbors ends a housing project in '+killedAt+' after more than a year in court','bad');
    if(done&&rnd()<0.25)logEv(M,'New homes open in '+Object.keys(where).slice(0,3).join(', '),'good');
    else if(started.length&&rnd()<0.12)logEv(M,'Construction starts on new homes in '+[...new Set(started)].slice(0,3).join(', '),'');}
  // ---- flooded-out renters must find somewhere else ----
  for(const h of M.hh){if(!h.flooded||h.gone)continue;h.flooded=false;const z=Z[h.zone];let best=-1,bv=1e9;for(let i=0;i<Z.length;i++){if(i===h.zone||vac(i)<=0||(Z[i].fr||0)>0.1)continue;const r=Z[i].rentU*h.size*(1+0.5*rnd());if(r<bv){bv=r;best=i;}}
    if(best>=0)move(h,best,'Flooded out of '+z.name+'. Moved to '+Z[best].name,true);
    else{h.gone=1;occ[h.zone]--;z.leaving++;z.movedOut++;z.displacedOut++;z.yrDisplaced++;story(h,t,'Flooded out of '+z.name+', with no empty apartment anywhere nearby. Moved in with family outside the area');}}
  // rents respond to vacancy and to people trying to get in
  const avgR=Z.reduce((a,z)=>a+z.rentU,0)/Z.length;const ch=M.cpiHist,c12=ch.length>12?ch[ch.length-13]:ch[0];
  // rents track actual prices (a blend of the last year's inflation and expectations)
  const piR=0.5*M.piE+0.5*(Math.pow(M.cpi/c12,1/Math.max(1,Math.min(12,ch.length-1)))-1);
  // and renters' incomes: over years, rents keep pace with what renters earn, not just with prices (otherwise housing gets steadily more affordable, which it hasn't)
  const wH=M.wH=M.wH||[];{const g=[];for(const h of M.hh)if(h.renter&&!h.sub&&!h.dbl&&h.gross>0)g.push(h.gross);g.sort((a,b)=>a-b);wH.push(g.length?g[g.length>>1]:avgMonthlyWage(M));}if(wH.length>13)wH.shift();const wg=wH.length>=7?clampv(Math.pow(wH[wH.length-1]/wH[0],1/(wH.length-1))-1,-0.004,0.009):null;
  const base=wg===null?piR+0.0006:0.5*piR+0.5*wg;
  for(let i=0;i<Z.length;i++){const z=Z[i],v=vac(i)/z.units,press=(z.demand-z.leaving*0.3)/z.units,wt=Math.min(1,z.units/25);// small places lean on the regional anchor
    // rents follow incomes, which grow with productivity as well as prices (recently about 1 point a year faster than inflation: Boston-area rents rose roughly 1.5–2.5% a year in 2025–26), plus local pressure
    // a whole neighboring city is a market far bigger than the slice simulated here: its rents follow the region more than its own few dozen moves
    const loc=z.town?0.4:1,anc=z.town?0.03:0.025;
    let g=base+loc*wt*(0.0015*((z.v0||0.06)-v)/0.06+0.08*press)+anc*((z.rel||1)*avgR/z.rentU-1)+(M.shock.rentPush>0?0.0055:0);z.rentU*=1+clampv(g,-0.01,M.shock.rentPush>0?0.016:0.012);z.occ=occ[i];z.vacancy=v;}
  if(t%12===0){const top=Z.slice().sort((a,b)=>b.yrDisplaced-a.yrDisplaced)[0];const tot=Z.reduce((a,z)=>a+z.yrDisplaced,0);
    if(tot>0)logEv(M,tot+' households were priced out of their neighborhood this year'+(top.yrDisplaced?', most from '+top.name:''),tot>=10*M.nh/NH?'bad':'');
    for(const z of Z)z.yrDisplaced=0;}}
function applyShock(M,kind){CUR=M;const t=M.t;
  if(kind==='energy'){M.shock.energy=12;M.shock.eAmp=2;logEv(M,'Energy price triples','shock');}
  {const m=/^energy:([\d.]+)$/.exec(kind);if(m){M.shock.energy=12;M.shock.eAmp=+m[1];logEv(M,'Energy prices jump '+Math.round(+m[1]*100)+'%','shock');}}
  {const m=/^stim:([\d.]+)$/.exec(kind);if(m){const amt=+m[1]*avgMonthlyWage(M);for(const h of M.hh)h.savings+=amt;M.gov.debt+=amt*M.nh;logEv(M,'Relief checks sent to every household','shock');}}
  if(kind==='covid'){M.shock.pandemic=5;M.lock=SECTORS.map(x=>({retail:4,other:3,make:2,build:2,sea:3,air:5}[x.id]||2));const cut={retail:0.3,other:0.12,make:0.1,build:0.1,prof:0.05,health:0.08,edu:0.06,sea:0.15,air:0.4};
    for(const f of M.firms){const r=cut[SECTORS[f.sec||0].id]||0.05;const ws=shuffle(f.workers.slice());for(const h of ws.slice(0,Math.round(ws.length*r)))fire(M,h,'Laid off when COVID-19 shut things down');
      const ppp=2.5*f.workers.reduce((a,h)=>a+h.wage,0);f.cash+=ppp;M.gov.debt+=ppp;}addSectorShock(M,'retail',['hh'],0.55,4);addSectorShock(M,'retail',['hh'],0.85,14,'Restaurants and shops are back to normal');addSectorShock(M,'retail',['exp'],0.4,15);addSectorShock(M,'other',['exp'],0.7,12);addSectorShock(M,'air',['exp'],0.3,15,'Travel is recovering');
    logEv(M,'COVID-19: offices, restaurants and travel shut down; many cannot work','shock');}
  if(kind==='travel'){addSectorShock(M,'air',['exp'],0.35,12,'Flights and visitors are back');addSectorShock(M,'air',['hh'],0.7,12);addSectorShock(M,'retail',['exp'],0.7,12);logEv(M,'Travel slump: flights into Logan and visitors fall by two thirds for a year','shock');}
  if(kind==='tourboom'){addSectorShock(M,'air',['exp'],1.5,8,'The visitor surge is over');addSectorShock(M,'retail',['exp'],1.2,8);logEv(M,'Tourism boom: a big year of events brings half again as many visitors for eight months','shock');}
  if(kind==='flood')coastalFlood(M,0.6,true);
  if(kind==='pandemic'){M.shock.pandemic=8;logEv(M,'Pandemic: people stay home, many cannot work','shock');}
  if(kind==='bank'){M.bank.capital*=0.25;logEv(M,'Bank loses most of its capital','shock');}
  if(kind==='stimulus'){const amt=1.5*avgMonthlyWage(M);for(const h of M.hh){h.savings+=amt;}M.gov.debt+=amt*M.nh;logEv(M,'Stimulus checks sent to every household','shock');}
  if(kind==='slump'){M.wary=6;addSectorShock(M,'prof',['exp','hh'],0.76,16,'Business services are recovering');addSectorShock(M,'build',['exp','hh'],0.6,18,'Construction is picking up again');addSectorShock(M,'make',['exp'],0.72,14,'Factory orders are back');addSectorShock(M,'retail',['hh','exp'],0.82,14,'Shoppers are back');addSectorShock(M,'air',['exp'],0.75,12,'Travel has recovered');addSectorShock(M,'other',['hh','exp'],0.9,14);addSectorShock(M,'sea',['exp'],0.85,12);logEv(M,'National recession: demand falls across the economy for about a year','shock');}
  if(kind==='plant'){if(typeof cycPlant!=='function'||!cycPlant(M))logEv(M,'No plant here is big enough to close','info');}
  if(kind==='rentpush'){M.shock.rentPush=12;logEv(M,'Investors bid up rents across the region for a year','shock');}
  if(kind==='boom'){M.shock.boom=12;logEv(M,'New technology lifts productivity','shock');}
  if(kind==='techbust'){addSectorShock(M,'prof',['exp','hh'],0.6,18,'Tech and finance demand is back to normal');logEv(M,'Tech downturn: demand for the region’s tech, finance and professional services falls 40% for 18 months','shock');}
  if(kind==='research'){addSectorShock(M,'health',['exp','gov'],0.9,24,'Research funding restored');addSectorShock(M,'edu',['exp','gov'],0.88,24);logEv(M,'Federal research funding cut: hospitals and universities lose about a tenth of their outside and public funding for two years','shock');}
  if(kind==='fish'){addSectorShock(M,'sea',['exp','hh'],0.35,24,'Fishing limits eased; seafood sales recover');logEv(M,'Fishing limits cut the catch: seafood and fishing sales fall by two thirds for two years','shock');}
  if(kind==='wind'){addSectorShock(M,'sea',['exp'],1.8,Infinity);addSectorShock(M,'build',['exp'],1.3,24);logEv(M,'An offshore wind port opens: lasting new work for the port and two years of construction','shock');}
  if(kind==='storm'){addSectorShock(M,'sea',['exp','hh'],0.25,3,'Harbor reopened after the storm');addSectorShock(M,'retail',['exp'],0.6,3);
    if(M.transit){const tr=M.transit;for(const l of Object.keys(netOf(M).lines))if(netOf(M).lines[l].kind==='ferry'){tr.status[l]=0;tr.out[l]=1;}if(netOf(M).lines.Blue){tr.status.Blue=1.6;tr.out.Blue=1;}travelTimes(M);}
    logEv(M,'Nor’easter storm surge: the harbor closes, ferries stop, and coastal businesses lose most of three months','shock');}
  if(kind==='cliff'){M.enrollMult=0.85;addSectorShock(M,'edu',['exp','hh'],0.88,48,'College enrollment has settled at its new level');logEv(M,'Enrollment cliff: fewer 18-year-olds, so colleges enroll 15% fewer students over the next few years','shock');}
  if(kind==='labboom'){addSectorShock(M,'prof',['exp'],1.25,24,'The biotech boom cools');addSectorShock(M,'health',['exp'],1.15,24);logEv(M,'Biotech boom: drug and research companies expand for two years and need lab space','shock');}
  // ---- world events (Corridor Pulse flags these when the real world looks like them) ----
  // their sector hits are queued and added together, so adding one doesn't shorten the others
  const wq=[];
  // energy shocks fade over their length: peak rise = eAmp*months/12
  if(kind==='redsea'){M.shock.energy=9;M.shock.eAmp=0.25*12/9;wq.push(['make',['exp'],0.85,9,'Factory supply chains have caught up']);wq.push(['sea',['exp'],0.9,9]);wq.push(['retail',['hh'],0.96,6]);
    logEv(M,'Red Sea closed to shipping: ships go around Africa, freight and fuel costs climb, factory parts run late for most of a year','shock');}
  if(kind==='coldsnap'){M.shock.energy=3;M.shock.eAmp=0.6*12/3;wq.push(['other',['hh'],0.95,3]);wq.push(['retail',['hh'],0.95,3,'Shoppers are back after the cold']);
    logEv(M,'Cold snap and a gas squeeze: pipelines run full, New England burns oil for power, and energy costs jump 60% for a winter','shock');}
  if(kind==='lng'){M.shock.energy=6;M.shock.eAmp=0.3*12/6;wq.push(['sea',['exp'],0.9,6,'LNG cargoes are arriving again']);
    logEv(M,'The Everett LNG terminal goes offline: New England loses its winter gas backstop and energy costs rise 30%, fading over six months','shock');}
  if(kind==='portstrike'){wq.push(['sea',['exp','hh'],0.3,3,'The port is working again']);wq.push(['make',['exp'],0.85,4]);wq.push(['retail',['hh'],0.95,3]);wq.push(['build',['exp'],0.92,4]);
    logEv(M,'Port strike: Conley Terminal and the fuel docks close for two months; goods and building materials back up','shock');}
  if(kind==='warrisk'){M.shock.energy=12;M.shock.eAmp=0.4;M.wary=Math.max(M.wary||0,3);wq.push(['prof',['exp'],0.92,12,'Business confidence has recovered']);wq.push(['air',['exp'],0.85,9,'Travel is back to normal']);wq.push(['make',['exp'],0.9,9]);
    logEv(M,'A wider war abroad: oil up 40%, travel and business investment pull back for most of a year','shock');}
  if(wq.length){for(const [id,what,mult,months,end] of wq)(M.sshock=M.sshock||[]).push({k:SECTORS.findIndex(x=>x.id===id),what,mult,months,end});rebuildShocks(M);}
  if(kind==='bailout'){const loans=M.firms.reduce((a,f)=>a+f.debt,0);const need=Math.max(0,0.13*loans-M.bank.capital);M.bank.capital+=need;M.gov.debt+=need;logEv(M,'Government recapitalizes the bank','shock');}
  if(M.zones&&M.transit){const tr=M.transit,N=netOf(M),gb=isTowns(M);const has=l=>!!N.lines[l];
    const shut=(ls,months,why,f)=>{ls=ls.filter(has);if(!ls.length)return;for(const l of ls){tr.status[l]=f===undefined?SHUTTLE:f;tr.out[l]=months;}logEv(M,why,'shock');};
    const SH='shut down for three months; shuttle buses replace trains';
    if(kind==='blue')shut(['Blue'],3,'Blue Line '+SH);
    if(kind==='greene')shut(gb?Object.keys(N.lines).filter(l=>/^Green/.test(l)):['Green-E'],3,(gb?'Green Line ':'Green Line E ')+SH);
    if(kind==='red')shut(['Red','Mattapan'],3,'Red Line '+SH);
    if(kind==='orange')shut(['Orange'],3,'Orange Line '+SH);
    if(kind==='buses')shut(Object.keys(N.lines).filter(l=>isBus(M,l)),3,'MBTA bus service cut back for three months: fewer buses on every route',1.6);
    if(kind==='rail')shut(Object.keys(N.lines).filter(l=>/^CR-/.test(l)),2,'Commuter rail strike: no trains for two months',0);
    const m=/^line:([^:]+):(shut|slow):(\d+)$/.exec(kind);if(m){const l=N.lines[m[1]]?m[1]:(N.alias&&N.alias[m[1]])||m[1];if(has(l)){tr.status[l]=m[2]==='shut'?SHUTTLE:1.6;tr.out[l]=+m[3];logEv(M,(m[2]==='shut'?'Simulating a shutdown of the ':'Simulating delays on the ')+lineName(M,l)+', from a real MBTA alert','shock');}}
    travelTimes(M);}
  M.marks.push({t,kind});}

// ---- save / restore ----
const HH_OPT=['hiredT','bCc','bSit','bFa','bRt','bHo','bSp','bTx','rides','townMood','gone'],F_OPT=['needS','ovr','rnOpen','otherOpen','Lw'];
const HH_KEYS=['fb','lep','inel','dis','lowSS','ptx','tail','tailE','tailP','sp','vch','rfT','cash','lastCash','dbl','guests','case','rn','rentL','newb','arr','raft','pt','ccNeed','mbal','mrate','mpay','cc','uid','age','size0','skill','savings','wage','unemp','lastWage','perm','div','inc','res','zone','size','burden','bm','gross'];
const F_KEYS3=['sec'];
const F_KEYS=['zone','id','p','w','inv','cash','debt','L','expD','lastSales','vac','unfilled','age','rev','revAvg','out','sold','unmet','wb','energyCost','distress'];
const M_KEYS=['salt','appealsAll','killedAll','zoneNoCar','wallSpend','rentPool','vchCost','lastBuilt','flow','migIn','migOut','_rt','cyc','traits','filedM','wH','lawP','pmarks','wageTheft','wary','dAdj','t0c','mwScale','region','hall','school','gov2','rep','stateAid','evictHelpAll','roadPen','healthInit','nstud','nurseGap','nursesWorking','nursesNeeded','rnAll','travelNurses','travelSpend','healthCap','govHealth','newRN','nclexPass','nclexFail','nurseSpend','crowd','loads','driveShare','driveShare0','cordonPaid','realHH','mspread','live','cutBack','careSpend','careGov','careInformal','evictedNow','evictions','raftSpend','mortInit','bought','boughtNow','soldNow','mortAvg','mortPaid','enrollMult','ccEnrolled','ccSpend','wsDev','converted','campuses','bid','payroll','nh0','uid','departures','arrivals','formed','births','deaths','bz','dz','medicare','remoteOn','lock','cpi0','sea','wallStart','wallDone','repairSpend','repairLeft','repairOwn','devSpend','builtAll','townSpend','trainSpend','trainees','nh','nf','expBase','exports','imports','built3a','net','transitRiders','transitSpend','fareCost','carry','seed','sigma','place','money','t','t0','A','fid','r','cpi','energy','piE','lastRateLogged','mw','ngdpTrend','lastNGDP','potential','inRec','hotInfl','hiU','bankrMonth'];
function serialize(M,compact){const R=compact?(v=>v==null||!isFinite(v)?0:+(+v).toPrecision(6)):(v=>v==null?0:v);
  const o={v:4};const dc=v=>v!==null&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v;for(const k of M_KEYS)o[k]=M[k]===undefined?null:dc(M[k]);
  if(M.wallStart===undefined)delete o.wallStart;// an unset seawall start stays unset (null would read as "already started")
  o.cpiHist=M.cpiHist.slice(-13);o.shock=Object.assign({},M.shock);o.bank=Object.assign({},M.bank);o.gov=Object.assign({},M.gov);
  o.hh={};for(const k of HH_KEYS)o.hh[k]=M.hh.map(h=>R(h[k]));
  o.hh.emp=M.hh.map(h=>h.emp===null?-1:h.emp);o.hh.owner=M.hh.map(h=>h.owner?1:0);o.hh.broke=M.hh.map(h=>h.broke?1:0);o.hh.renter=M.hh.map(h=>h.renter?1:0);o.hh.sub=M.hh.map(h=>h.sub?1:0);o.hh.car=M.hh.map(h=>h.car?1:0);o.hh.ret=M.hh.map(h=>h.ret?1:0);o.hh.kids=M.hh.map(h=>(h.kids||[]).map(a=>Math.round(a*10)/10));o.hh.trained=M.hh.map(h=>h.trained||0);if(M.zones)o.zones=M.zones.map(z=>Object.assign({},z));if(M.transit)o.transit=JSON.parse(JSON.stringify(M.transit));
  o.hhx={};for(const k of HH_OPT)o.hhx[k]=M.hh.map(h=>h[k]===undefined?null:typeof h[k]==='number'?R(h[k]):dc(h[k]));o.shop=M.hh.map(h=>{if(!h.shop)return null;const r={};for(const k in h.shop)if(h.shop[k])r[k]=h.shop[k].id;return r;});o.fx={};for(const k of F_OPT)o.fx[k]=M.firms.map(f=>f[k]===undefined?null:R(f[k]));
  o.hh.rfT=M.hh.map(h=>h.rfT==null?-1:R(h.rfT));// -1: the rent fund never helped this household (0 would mean "helped in month 0")
  o.fname=M.firms.map(f=>f.name?[f.name,f.short||null,f.beds||0]:null);// hospital names; other firms get theirs from firmLabel
  o.firms=M.firms.map(f=>F_KEYS.concat(F_KEYS3).map(k=>R(f[k])));o.mix=M.mix;o.hshare=M.hshare;o.sshock=(M.sshock||[]).map(x=>Object.assign({},x,{months:isFinite(x.months)?x.months:-1}));
  o.hist={};for(const k in M.hist)o.hist[k]=M.hist[k].map(compact?(v=>+(+v).toPrecision(5)):(v=>v));
  o.events=M.events.slice(0,compact?30:60).map(e=>Object.assign({},e));o.marks=M.marks.map(m=>Object.assign({},m));o.recession=M.recession.map(r=>r.slice());
  if(!compact)o.stories={hh:M.hh.map(h=>h.story.map(s=>Object.assign({},s))),firms:M.firms.map(f=>f.story.map(s=>Object.assign({},s)))};
  return o;}
function deserialize(o){const M={hh:[],firms:[],dead:[],hist:{}};const dc=v=>v!==null&&typeof v==='object'?JSON.parse(JSON.stringify(v)):v;for(const k of M_KEYS)M[k]=dc(o[k]);
  if(M.wallStart==null)M.wallStart=undefined;// older saves wrote an unset seawall start as null: load it as "not started"
  M.cpiHist=o.cpiHist.slice();M.shock=Object.assign({},o.shock);M.bank=Object.assign({},o.bank);M.gov=Object.assign({},o.gov);
  const n=o.hh.skill.length;for(let i=0;i<n;i++){const h={id:i,emp:null,firm:null,owner:!!o.hh.owner[i],broke:!!o.hh.broke[i],renter:!!(o.hh.renter&&o.hh.renter[i]),sub:!!(o.hh.sub&&o.hh.sub[i]),car:!!(o.hh.car&&o.hh.car[i]),ret:!!(o.hh.ret&&o.hh.ret[i]),kids:o.hh.kids&&o.hh.kids[i]?o.hh.kids[i].slice():[],trained:o.hh.trained?o.hh.trained[i]:0,story:o.stories?o.stories.hh[i].map(s=>Object.assign({},s)):[]};for(const k of HH_KEYS)h[k]=o.hh[k]?o.hh[k][i]:undefined;M.hh.push(h);}
  M.firms=o.firms.map((arr,j)=>{const f={workers:[],story:o.stories&&o.stories.firms[j]?o.stories.firms[j].map(s=>Object.assign({},s)):[]};(o.v>=3?F_KEYS.concat(F_KEYS3):o.v>=2?F_KEYS:F_KEYS.slice(1)).forEach((k,i)=>f[k]=arr[i]);if(f.zone===undefined)f.zone=-1;if(f.sec===undefined)f.sec=j%NS;return f;});
  M.nh=M.nh||n;M.nf=M.nf||NF0;const pad=a=>{a=(a||[]).slice();while(a.length<NS)a.push(0);return a;};M.mix=o.mix?pad(o.mix):US_MIX.slice();M.hshare=o.hshare?pad(o.hshare):normv(M.mix);M.sshock=(o.sshock||[]).map(x=>Object.assign({},x,{months:x.months<0?Infinity:x.months}));rebuildShocks(M);// rebuild only: loading or cloning must not take a month off
  if(o.hhx)for(const k in o.hhx)o.hhx[k].forEach((v,i)=>{if(v!==null&&M.hh[i])M.hh[i][k]=dc(v);});if(o.shop){const fid=new Map(M.firms.map(f=>[f.id,f]));o.shop.forEach((r,i)=>{if(!r||!M.hh[i])return;const m={};for(const k in r){const f=fid.get(r[k]);if(f)m[k]=f;}M.hh[i].shop=m;});}if(o.fx)for(const k in o.fx)o.fx[k].forEach((v,j)=>{if(v!==null&&M.firms[j])M.firms[j][k]=v;});
  const byId=new Map(M.firms.map(f=>[f.id,f]));
  o.hh.emp.forEach((id,i)=>{if(id>=0){const f=byId.get(id);if(f){const h=M.hh[i];h.emp=id;h.firm=f;f.workers.push(h);}}});
  for(const k in o.hist)M.hist[k]=o.hist[k].slice();
  M.events=o.events.map(e=>Object.assign({},e));M.marks=o.marks.map(m=>Object.assign({},m));M.recession=o.recession.map(r=>r.slice());
  if(o.zones)M.zones=o.zones.map(z=>Object.assign(JSON.parse(JSON.stringify(z)),{sj:z.sj?z.sj.slice():US_MIX.slice()}));M.moves=[];
  if(M.zones){M.transit=o.transit?JSON.parse(JSON.stringify(o.transit)):{status:{},out:{},policy:{}};travelTimes(M);}
  for(const k of ['zone','size','burden','bm'])for(const h of M.hh)if(h[k]===undefined||h[k]===null)h[k]=k==='zone'?-1:k==='size'?1:0;
  // rent fund: -1 means never helped; saves before v4 wrote "never helped" as 0, so their 0 counts as never helped too
  for(const h of M.hh)if(h.rfT==null||h.rfT<0||(!(o.v>=4)&&h.rfT===0))h.rfT=undefined;
  // hospital names: restore them; older saves lack them, so name them again the way initHealth does (no random numbers)
  if(o.fname)o.fname.forEach((x,j)=>{const f=M.firms[j];if(x&&f){f.name=x[0];if(x[1]!=null)f.short=x[1];if(x[2])f.beds=x[2];}});else if(M.healthInit)nameHospitals(M);
  // saves from before ages existed: give everyone a plausible age, deterministically
  M.hh.forEach((h,i)=>{if(h.uid==null)h.uid=i;if(h.age==null)h.age=25+(i*37)%50;if(h.size0==null)h.size0=h.size;});M.uid=Math.max(M.uid||0,...M.hh.map(h=>h.uid+1));M.nh=M.hh.length;M.nh0=M.nh0||M.nh;
  return M;}
const cloneModel=M=>deserialize(serialize(M,false));
if(typeof module!=='undefined')module.exports={applyLive,transitGraph,dijkstraPrev,crowding,careCost,FLOOD,floodShare,SECTORS,newModel,step,applyShock,DEFAULTS,NH,serialize,deserialize,cloneModel,commute,travelTimes,LINES,EDGES,MAXCOMMUTE,NETS,byTransit,ttFor,lineName,maxC};
