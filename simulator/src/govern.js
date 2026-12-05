// ===== City Hall: run one city or town =====
// You take the job the town's charter gives its chief executive (a city manager, a mayor, or a town administrator working for a select board),
// write a budget each spring that must balance under Proposition 2½, and get it through the council, select board or town meeting.
// Households in the town feel the results (taxes, schools, streets, rents) and vote; councillors answer to their districts.
// Much of what residents want belongs to someone else: the state's roads, the MBTA's buses, the Legislature's laws. Those you can only ask for.
// The rules and real figures come from data/ma-gov.js (forms of government) and the notes below; everything else is modeled.

const DEPTS=[
  {k:'schools',name:'Schools',g:0.036,note:'teachers, special education, buses; the state sets a floor (net school spending)'},
  {k:'safety',name:'Police and fire',g:0.040,note:'mostly union contracts and overtime'},
  {k:'works',name:'Streets and public works',g:0.035,note:'local streets, sidewalks, signals, snow, trash; state highways are MassDOT’s'},
  {k:'housing',name:'Housing and human services',g:0.030,note:'affordable-housing funds, rental help, libraries, elders, youth'},
  {k:'admin',name:'City hall and services',g:0.035,note:'permits, inspections, assessing, IT, 311'}];
// fixed costs no budget can skip: health insurance, pensions, debt, and assessments (charter tuition, the regional vocational school)
const FIXED_G=0.065;
// on Easy, fixed costs grow like Chelsea’s non-negotiables did in FY2027 (about 5%); on Normal and Hard, at the long-run 6.5%
function fixedG(H){return H&&H.diff==='story'?0.04:H&&H.diff==='easy'?0.05:FIXED_G;}
// free cash certified each year, as a share of revenue: real cities budget conservatively and end most years with some left over
function freeCashRate(H){return H&&H.diff==='story'?0.024:H&&H.diff==='easy'?0.016:H&&H.diff==='normal'?0.011:0.006;}
// real figures for Chelsea: the City Manager's proposed FY2027 budget (April 28, 2026) as published on the city's OpenGov site:
// $272,378,292 in all; by function: education $159,438,491 (the school department $156,248,491 plus the Northeast Metro regional
// vocational school), public safety $35,177,296, public works $10,722,689, health & human services $3,722,384, general government
// $9,479,844, other $2,416,224, employee benefits $21,614,901, debt service $3,005,226, state assessments $26,801,237 (charter tuition, MBTA).
// Revenue: taxes $104,591,189 (the Proposition 2½ levy plus motor-vehicle excise and other taxes), cherry sheet $146,596,708,
// federal Medicaid $675,000, charges $3,828,244, licenses $1,733,290, fines $3,250,000, interfund $2,558,861, miscellaneous $4,650,000,
// free cash $4,495,000. FY2026 final: $261,701,228 ($110,809,868 city, $150,891,360 schools). DLS: FY2026 levy limit $87,747,162,
// levy $87,716,694 (excess capacity 0.03%), levy ceiling $161,315,617 on $6.45 billion of assessed value; the FY2016 levy was $48.3 million.
const HALL_REAL={chelsea:{fy:'FY2027 proposed',total:272.378,schools:156.248,city:116.130,reserveDraw:4.495,
  split:{safety:35.177,works:10.723,housing:3.722,admin:11.896,fixed:54.612},rev:{levy:92.1,aid:147.272,local:28.511},reserves:24,
  lines:[['Education',159.438,153.791],['Public safety',35.177,33.608],['State assessments',26.801,24.002],['Employee benefits',21.615,20.926],['Public works',10.723,10.386],['General government',9.480,9.476],['Health & human services',3.722,3.671],['Debt service',3.005,3.161],['Other',2.416,2.680]],
  revLines:[['Cherry sheet (state aid)',146.597,144.865],['Taxes',104.591,100.855],['Miscellaneous',4.650,4.650],['Free cash',4.495,1.711],['Charges for services',3.828,3.828],['Fines',3.250,3.250],['Interfund transfers',2.559,2.559],['Licenses & permits',1.733,1.733],['Federal Medicaid',0.675,0.675]],
  notes:['The City Manager proposed a $272.4 million FY2027 budget: $156.2 million for the schools (up 3.55%) and $116.1 million for the city (up 4.80%, the smallest increase since FY22; 0.92% without the non-negotiables).',
    'Fixed costs drove most of the city’s increase: health insurance (+$1.05 million, against +$25,000 in FY22), charter school tuition (+$2.6 million) and the regional vocational school ($3.2 million, from $1.4 million in FY24, including $1.57 million of debt on the new Northeast Metro Tech in Wakefield).',
    'The city drew $4.5 million of free cash to close the school gap; DESE says Chelsea spends 5.6% above its required net school spending, and enrollment fell by nearly 350 students in a year.',
    'The fire department grows from 98 to 108 firefighters, the biggest public-safety investment since receivership, after 14 large fires in 2024 and the loss of Engine 4.',
    'The levy sits $30,000 under its Proposition 2½ limit (0.03% excess capacity); at 1.36% of assessed value it is far below the 2.5% ceiling, so new growth, not an override, is the way out.',
    'Under Chelsea’s charter the City Council can cut the manager’s budget but cannot add to it without the manager’s approval, must act within 45 days, and gets a five-year projection with every budget.']}};
// who owns what: named roads and assets where we are sure; elsewhere the rule of thumb
const OWNERS={
  chelsea:[['MassDOT','Route 1 and the Tobin Bridge'],['DCR','Route 16, the Revere Beach Parkway'],['MBTA','the Silver Line (SL3), the Newburyport/Rockport commuter rail, and the buses'],['City of Chelsea','Broadway, Everett Avenue and the other local streets, sidewalks, signals and parking']],
  boston:[['MassDOT','I-93, the Mass Pike (I-90) and the harbor tunnels'],['DCR','Storrow Drive, Morrissey Boulevard and the Jamaicaway'],['Massport','Logan Airport and the port'],['MBTA','the subway, buses, commuter rail and ferries'],['City of Boston','its local streets, sidewalks, signals, bike lanes and parking']],
  cambridge:[['DCR','Memorial Drive and the Fresh Pond Parkway'],['MBTA','the Red and Green Lines and the buses'],['City of Cambridge','its local streets, sidewalks, signals, bike lanes and parking']]};
const OWN_WHO={MassDOT:'the state highway department',DCR:'the state parks department, which runs the old parkways',MBTA:'the state transit authority, run by the governor’s appointees',Massport:'an independent state authority'};
const FIRST=['Maria','José','Ana','Luis','Rosa','Kevin','Linda','Ahmed','Fatima','Tom','Grace','Daniel','Carmen','Mike','Joanne','Samuel','Nadia','Peter','Yolanda','Chris','Leticia','Brian','Hector','Diane','Omar','Patricia','Victor','Ellen','Ricardo','Sharon'];
const LAST=['Rodríguez','Murphy','Nguyen','Santos','Walsh','Haddad','García','O’Brien','Pérez','Kelly','Mejía','Sullivan','Ramos','Doherty','Torres','Flynn','Mendoza','Callahan','Reyes','Byrne','Morales','Lynch','Castillo','Shea','Vargas','Brennan'];
const FOCUS=[['env','clean air and green space'],['tax','a homeowners’ voice on taxes'],['schools','schools first'],['housing','a renters’ advocate'],['safety','public safety'],['roads','streets and traffic'],['jobs','jobs and small business']];
const MOOD_K=['tax','schools','safety','roads','housing','jobs','env'];

// the council's own random stream, so its stories don't change what else happens in the city
function cRnd(H){let a=H.cseed=((H.cseed===undefined?(H.seed^0x9e3779b9):H.cseed)+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function hallRnd(H){let a=H.seed=(H.seed+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
function hallRole(F){if(!F)return{who:'administrator',title:'town administrator',boss:'select board'};
  if(F.ex==='mayor')return{who:'mayor',title:'mayor',boss:'voters'};
  if(F.ex==='mgr'||F.ex==='mayormgr')return{who:'manager',title:'city manager',boss:'city council'};
  if(F.board==='council')return{who:'manager',title:'town manager',boss:'town council'};
  return{who:'administrator',title:F.ex==='tm'?'town manager':F.ex==='none'?'chair of the select board':'town administrator',boss:'select board'};}
// what the form of government means, in plain words
function govDescribe(id){const F=typeof MA_GOV!=='undefined'?MA_GOV[id]:null;if(!F)return null;const n=F.n;
  const exec=F.ex==='mayor'?'an elected mayor runs the city'+(F.plan==='A'?' with strong powers (Plan A: the mayor proposes the budget and appoints department heads)':F.plan==='B'?' (Plan B: a weaker mayor, with a council that shares appointments)':'')
    :F.ex==='mgr'?'a professional city manager hired by the council runs the city; there is no elected mayor'
    :F.ex==='mayormgr'?'a city manager hired by the council runs the city; the mayor is a councillor who chairs the council and the school committee'+(F.plan==='E'?' (Plan E: councillors elected citywide by ranked-choice proportional representation)':'')
    :F.ex==='tm'?'a town manager runs day-to-day operations':F.ex==='tc'?'a town coordinator helps the select board':F.ex==='none'?'the elected select board runs the town itself, with no full-time administrator':'a town administrator runs day-to-day operations';
  const an=n===8||n===11||n===18?'an ':'a ',board=F.board==='council'?an+n+'-member '+(F.city?'city':'town')+' council writes local laws and approves the budget':an+n+'-member select board sets policy and hires the '+(F.ex==='tm'?'manager':'administrator');
  const leg=F.leg==='otm'?'an open town meeting, where any registered voter can come and vote, passes the budget and bylaws':F.leg==='rtm'?'a representative town meeting of elected members passes the budget and bylaws':'';
  const county=(F.charter?'Its charter dates from '+F.charter+'. ':'')+(COUNTY_NOTE[F.county]||'');
  return{F,exec,board,leg,county,kind:F.city?'City':'Town',form:F.city?(F.ex==='mayor'?'Mayor and council':'Council and manager'):(F.board==='council'?'Town council':F.leg==='rtm'?'Representative town meeting':'Open town meeting')};}
const COUNTY_NOTE={Barnstable:'Barnstable County still has a county government (the Cape Cod Regional Government).',Bristol:'Bristol County keeps a county government with elected commissioners.',Dukes:'Dukes County keeps a county government on Martha’s Vineyard.',Norfolk:'Norfolk County keeps a county government with elected commissioners.',Plymouth:'Plymouth County keeps a county government with elected commissioners.',
  Nantucket:'Nantucket is both a town and a county; the town does the county’s work.',Suffolk:'Suffolk County’s government was taken over by the state and Boston; the county is now mostly a court and sheriff’s district.'};
['Berkshire','Essex','Franklin','Hampden','Hampshire','Middlesex','Worcester'].forEach(c=>COUNTY_NOTE[c]=c+' County’s government was abolished around 1997–2000; the state took over its jobs, and the county lives on as a court and sheriff’s district.');

function hallStart(M,zi,opts){opts=opts||{};const z=M.zones[zi],F=typeof MA_GOV!=='undefined'?MA_GOV[z.id]:null;if(!F)return null;
  if(z.levy===undefined){// the corridor has no town finances of its own: set this town's up
    let inc=0;for(const h of M.hh)if(h.zone===zi)inc+=(h.wage||0.68*h.skill)*1.08+(h.div||0);z.levy0=0.045*inc;z.levy=z.levy0;z.cost=1;z.svc=1;z.lastAdded=0;z.school0=schoolStart(z);z.school=z.school0;}
  const src=(M.net==='ma'?MA_ZONES:M.net==='gb'?GB_ZONES:CORRIDOR).find(x=>x.id===z.id)||{hh:z.n0*400};const mine=M.hh.filter(h=>h.zone===zi);
  const real=HALL_REAL[z.id],f=Math.max(0.3,z.factor||1);
  const H={z:zi,id:z.id,name:z.name,F,role:hallRole(F),seed:(M.seed^0x5eed+zi*7919)>>>0,t0:M.t,year:0,realHH:src.hh,scale:src.hh/Math.max(1,mine.length),
    cpi0:M.cpi,levy0z:z.levy,rent0:z.rentU,inbox:[],hist:[],req:[],over:null,pending:null,honey:12,lastVote:null,real:!!real,builtAff:0,
    q:{schools:z.school||50,safety:60,works:55,housing:40,admin:60}};
  H.q0=Object.assign({},H.q);
  let B0,sp,rv;if(real){B0=real.total;sp=Object.assign({schools:real.schools},real.split);rv=Object.assign({},real.rev);H.reserves=real.reserves;}
  else{B0=src.hh*13000*(0.85+0.15*f)/1e6;sp={schools:0.52*B0,fixed:0.17*B0,safety:0.13*B0,works:0.06*B0,housing:0.03*B0,admin:0.09*B0};
    const aid=clampv(0.32-0.3*Math.log(f),0.06,0.6);rv={aid:aid*B0,local:0.1*B0,levy:(0.9-aid)*B0};H.reserves=0.07*B0;}
  if(opts.diff==='normal')H.reserves*=0.5;H.diff=opts.scenario==='1991'?'hard':opts.diff||'easy';
  const FIN=typeof MA_FIN!=='undefined'?MA_FIN[z.id]:null;H.fin=FIN||null;const LV=typeof MA_LEVY!=='undefined'?MA_LEVY[z.id]:null;H.levyData=LV||null;
  if(LV&&!real){// the real Proposition 2½ levy (DLS) sets the size of the budget; DESE's school figures set the school share; the rest is estimated
    rv.levy=LV.levy;rv.aid=(FIN?FIN.ch70:0.08*LV.levy)+0.05*LV.levy;rv.local=0.14*LV.levy;B0=rv.levy+rv.aid+rv.local;
    sp.schools=FIN?clampv(Math.max(FIN.nss*1.08,0.42*B0),0.3*B0,0.68*B0):0.5*B0;/* wealthy towns spend well above the state's foundation budget */const rest=B0-sp.schools;sp.fixed=0.17/0.48*rest;sp.safety=0.13/0.48*rest;sp.works=0.06/0.48*rest;sp.housing=0.03/0.48*rest;sp.admin=0.09/0.48*rest;
    H.reserves=(opts.diff==='normal'?0.04:0.08)*B0;H.realSchools=!!FIN;}
  else if(FIN&&!real){// DESE's figures replace the estimate: schools spend a bit above the state's floor; Chapter 70 is most of state aid
    sp.schools=Math.max(sp.schools,FIN.nss*1.12);rv.aid=FIN.ch70+0.06*B0;rv.local=0.1*B0;const tot=sp.schools+sp.fixed+sp.safety+sp.works+sp.housing+sp.admin;rv.levy=Math.max(0.25*tot,tot-rv.aid-rv.local);H.realSchools=true;}
  H.spend=sp;H.need=Object.assign({},sp);H.rev=rv;H.rev0=Object.assign({},rv);H.limit=LV&&!real?Math.max(LV.limit,rv.levy):rv.levy*(real?1.001:1.004);H.excl=0;
  // the levy ceiling: 2.5% of assessed value, which no override can pass (Springfield and other poor cities sit near it; wealthy towns are far below)
  H.ceiling=LV?LV.ceiling*(real?1.03:1):Infinity;H.value=LV?LV.value*(real?1.03:1):0;
  // the state's floor on school spending (net school spending): Chelsea's FY2027 budget sits 5.6% above it
  H.nssFloor=real?sp.schools/1.056:FIN?Math.min(FIN.nss,sp.schools/1.03):sp.schools/1.03;H.votesHist=typeof MA_VOTES!=='undefined'?MA_VOTES[z.id]||null:null;H.sc={name:FIRST[Math.floor(hallRnd(H)*FIRST.length)]+' '+LAST[Math.floor(hallRnd(H)*LAST.length)],mood:0};H.enrol0=H.enrol=M.hh.filter(h=>h.zone===zi&&h.kids&&h.kids.length).length;
  // tax classification: cities may shift the levy onto commercial property, up to 175% of its share (Chelsea, like most cities, uses the shift)
  H.cls={shift:F.city?1.5:1,res0:F.city?0.6:0.85};H.opt={meals:F.city,cpa:z.id==='chelsea',resex:false};
  // the council or select board: districts and at-large seats; their concerns come from the households they represent
  const n=F.board==='council'?F.n:F.n,nd=F.board!=='council'||F.plan==='E'?0:z.id==='chelsea'?8:z.id==='boston'?9:Math.round(n*0.6);H.nd=nd;
  H.board=[];for(let i=0;i<n;i++){const seat=i<nd?'District '+(i+1):F.board==='council'?'At-large':'Select board';H.board.push(newMember(M,H,i,seat,null));}
  H.term=F.ex==='mayor'?(z.id==='boston'?4:2):0;
  z.governed=true;H.W=H.W0=hallWage(M);hallMood(M,H);H.approval0=H.approval;
  hallNote(H,M.t,'You took office as '+H.role.title+' of '+z.name+'. '+(H.role.boss==='voters'?'Voters decide whether you stay.':'The '+H.role.boss+' decides whether you stay.')+' The first budget is due in April.','good');
  if(real)hallNote(H,M.t,real.notes[0],'info');
  if(typeof civicStart==='function')civicStart(M,H);H.flags={};H.seen=[];H.paper=[];
  if(opts.scenario==='1991'&&typeof scenario1991==='function')scenario1991(M,H);
  M.hall=H;return H;}
function newMember(M,H,i,seat,grievance){const r=()=>hallRnd(H);let name;const taken=(H.board||[]).filter(b=>b.i!==i).map(b=>b.name),lasts=taken.map(n=>n.split(' ').slice(1).join(' '));// no two members share a name, or a surname
  for(let k=0;k<30;k++){const rr=k?()=>cRnd(H):r,f0=rr(),l0=rr();const l=LAST[Math.floor(l0*LAST.length)];name=FIRST[Math.floor(f0*FIRST.length)]+' '+l;if(!taken.includes(name)&&(k>20||!lasts.includes(l)))break;}
  const hh=hallDistrict(M,H,i,seat);const own=hh.filter(h=>h.owner).length/Math.max(1,hh.length),kids=hh.filter(h=>h.kids&&h.kids.length).length/Math.max(1,hh.length),car=hh.filter(h=>h.car).length/Math.max(1,hh.length);
  const w={tax:0.5+1.5*own,schools:0.5+2*kids,safety:0.8,roads:0.3+0.8*car,housing:0.4+1.4*(1-own),jobs:0.6,env:0.4+0.6*kids};
  for(const k of MOOD_K)w[k]*=0.6+r();if(grievance)w[grievance]*=1.8;
  const top=MOOD_K.slice().sort((a,b)=>w[b]-w[a])[0];return{name,seat,w,mem:[],tie:null,fis:+(r()*2-1).toFixed(2),focus:(FOCUS.find(x=>x[0]===top)||FOCUS[0])[1],trust:0.55+0.15*r(),since:M.t,mood:0,i};}// fis: -1 spend more, +1 fiscal hawk
// neighborhoods differ: some districts are blocks of owner-occupied homes, others mostly rentals (citywide shares stay as they are)
const DIST_TILT=[0.5,0.38,0.3,0.24,0.18,0.14,0.11,0.08,0.2];
function distOf(H,h){const nd=H.nd;if(!nd)return 0;const w=[];let tot=0;for(let i=0;i<nd;i++){const t=DIST_TILT[i%DIST_TILT.length];const x=h.renter?(1-t):t*2.2;w.push(x);tot+=x;}
  let r=(((h.uid*2654435761)>>>0)%10000)/10000*tot;for(let i=0;i<nd;i++){r-=w[i];if(r<=0)return i;}return nd-1;}
function distOwners(M,H,i){const hh=M.hh.filter(h=>h.zone===H.z&&distOf(H,h)===i);return hh.length?hh.filter(h=>!h.renter).length/hh.length:0;}
function hallDistrict(M,H,i,seat){const zi=H.z;const hh=M.hh.filter(h=>h.zone===zi);if(!/^District/.test(seat)||hh.length>=H.nd*25)return /^District/.test(seat)?hh.filter(h=>distOf(H,h)===i):hh;
  // a small simulated town: each district is everyone, weighted toward a stable slice, so a handful of households can't swing a seat
  return hh.filter(h=>((h.uid*2654435761+i*40503)>>>0)%1000<650);}
// what share of the levy homes pay: commercial property can be made to pay up to 175% of its share of value, and homes pay the rest
function resShareOf(cls){return clampv(1-cls.shift*(1-cls.res0),0.2,1);}
// typical full-time pay: part-timers count at what their hours would pay full-time, so a shift in who works part-time doesn't read as a raise or a pay cut
function hallWage(M){let s=0,n=0;for(const h of M.hh)if(h.emp!==null){s+=(h.wage||0)/((h.pt||1)*(h.ptx||1));n++;}return n?s/n:1;}
// who a councillor answers to: a district, or (at-large and select-board seats) the whole city or town
function seatWhole(H,b){return /^District/.test((b&&b.seat)||'')?'':(H&&H.F&&H.F.city===false?'town':'city');}
// one inbox line per thing that happened: two notes the same month with the same key (a 311 case that stalled, then went viral) become one
function hallNote(H,t,txt,kind,key){if(key)for(let i=0;i<H.inbox.length&&H.inbox[i].t===t;i++)if(H.inbox[i].key===key){if(String(H.inbox[i].txt).length>=String(txt).length)return;H.inbox.splice(i,1);break;}// the fuller of the two stays
  const n={t,txt,kind:kind||'info'};if(key)n.key=key;H.inbox.unshift(n);if(H.inbox.length>40)H.inbox.length=40;}
// cut text to n characters on a whole word, with an ellipsis
function clipW(s,n){s=String(s);if(s.length<=n)return s;const c=s.slice(0,n-1),k=c.lastIndexOf(' ');return(k>n*0.6?c.slice(0,k):c).replace(/[\s,;:–—-]+$/,'')+'…';}

// how each household in town feels, from what it has lived through since you took office
function moodParts(M,H,h,sc){const z=M.zones[H.z],q=sc&&sc.q||H.q,lev=sc&&sc.levy||H.rev.levy,infl=M.cpi/H.cpi0*(sc?1.025:1);// a proposal is judged against next year's prices
  // people get used to things: they judge against what they've grown used to (refs drift toward the present over a couple of years)
  // taxes and rents are felt against pay: a levy rising 2.5% while wages rise 3% is a smaller bite
  const W=H.W||1,R=H.ref||{levy:H.rev0.levy/W,rent:H.rent0/W,q:H.q0,env:50},Q0=R.q;
  const cls=H.cls||{shift:1,res0:0.8},resShare=resShareOf(cls),own=!h.renter,ex=k=>k?(own?0.85:1.1):1,resEx=ex(H.opt&&H.opt.resex)/ex(H.resex0),cpa=(H.opt&&H.opt.cpa&&own?1.015:1)/(H.cpa0&&own?1.015:1);// owner-occupants feel the exemption; landlords (and their tenants) pay for it; what was already in place at the start is the baseline
  const levyReal=lev/W/(sc?1.03:1)/R.levy*Math.pow(resShare/(R.res||resShare),0.3)*resEx*cpa,rentReal=z.rentU/W/R.rent;
  const kids=h.kids&&h.kids.length>0,renter=!!h.renter;
  const sr=(H.effUsed||[]).includes('seniorrelief')&&own&&h.ret?0.12:0,rf=H.opt&&H.opt.rentfund&&renter&&!h.sub?0.03:0;// senior tax relief (a savings-and-revenue option) is felt by older owners; renters know there's help if they fall behind
  return{tax:-(levyReal-1)*(renter?1:5)+sr,schools:(q.schools-Q0.schools)/30*(kids?1.5:0.6),safety:(q.safety-Q0.safety)/40,roads:(q.works-Q0.works)/45*(h.car?1:0.5)-(typeof c311Feel==='function'?c311Feel(H,h):Math.min(0.15,(H.backlog||0)*0.012))-(H.parkP||0)*(h.car?1:0.3)-(H.trafP||0)*(h.car?1:0.4)+(H.lanes&&!h.car?0.04:0)-(H.lanes&&h.car?0.015:0),
    housing:renter?-clampv(rentReal-1,-0.3,0.5)*0.8+(q.housing-Q0.housing)/40+rf:(q.housing-Q0.housing)/90,jobs:(h.emp===null&&!h.ret?-0.3:0)+(h.lep?(H.langAccess?0.03*H.langAccess:-0.02):0),env:((H.env||50)-(R.env||50))/40*(kids?1.2:0.7)};}
const approve=m=>1/(1+Math.exp(-m*3.5));// how likely a household is to approve, given how it feels
const squash=v=>0.8*Math.tanh(v/0.8);// grievances pile up, but with diminishing effect: even a disastrous year leaves some supporters// how likely a household is to approve, given how it feels
function lean(h){return(((h.uid*2654435761)>>>0)%1000/1000-0.5)*0.6;}
// how residents feel with nothing changed: set so a realistic economy (unemployment near 4-5%, pay rising about as fast as rents) leaves a steady city manager near half approval
const MOOD0=0.05,MOOD0_BOS=-0.01;// Boston: set so a steady mayor stays near half approval; its economy runs hot, and pay outpacing the levy would otherwise flatter any mayor
function hallMood(M,H){const zi=H.z;let w=0,yes=0;const hh=M.hh.filter(h=>h.zone===zi);
  const mp={};for(const k of MOOD_K)mp[k]=0;// what residents feel about each part of city life, averaged the way approval is (for "why did this move?")
  const DB=(H.dBoost||[]).filter(x=>M.t-x.t<24);H.dBoost=DB;const dB=h=>{let v=0;for(const x of DB){const f=1-(M.t-x.t)/24;v+=x.i<0?0.04*f:distOf(H,h)===x.i?0.15*f:0;}return v;};// a councillor's order delivered: the district notices for a couple of years
  for(const h of hh){const p=moodParts(M,H,h);let s=0;for(const k of MOOD_K){const c=clampv(p[k],-0.5,0.5);s+=c;}const m=lean(h)+(H.era==='boston'?MOOD0_BOS:MOOD0)+(H.honey>0?0.1:0)+(H.buzz||0)+squash(s)+(DB.length?dB(h):0);h.townMood=m;const wt=(h.renter?0.8:1.4)*((h.age||40)>55?1.3:1);w+=wt;yes+=wt*approve(m);const sl=wt*3.5*approve(m)*(1-approve(m))*(1-Math.pow(Math.tanh(s/0.8),2));for(const k of MOOD_K)mp[k]+=sl*clampv(p[k],-0.5,0.5);mp.hb=(mp.hb||0)+wt*3.5*approve(m)*(1-approve(m))*((H.honey>0?0.1:0)+(H.buzz||0));}
  H.approval=w?yes/w:0.5;if(w){for(const k of MOOD_K)mp[k]/=w;mp.hb=(mp.hb||0)/w;}H.mp=mp;
  for(const b of H.board){const d=hallDistrict(M,H,b.i,b.seat);let s=0;for(const h of d){const p=moodParts(M,H,h);let m=lean(h)+(DB.length?dB(h):0);for(const k of MOOD_K)m+=p[k]*b.w[k]/1.2;s+=m;}b.mood=d.length?s/d.length:0;}
  H.conf=H.board.reduce((a,b)=>a+b.trust,0)/Math.max(1,H.board.length);}

// ---- the budget ----
function hallBase(H){// a starting proposal: keep every department where it is; raise the levy 2.5% plus new growth, never past the limit
  // (a town with unused taxing room keeps it: most do, on purpose; spending it is the player's choice)
  const lim=hallLimitNext(H),d={};for(const x of DEPTS)d[x.k]=+(x.g*100).toFixed(1);// each department keeps up with its costs
  const target=lim===Infinity?H.rev.levy*1.1:Math.min(lim,H.rev.levy*1.025+(H.newGrowth||0));// before Proposition 2½ there is no limit: the old default of 10% stands
  return{levy:Math.floor(clampv((target/H.rev.levy-1)*100,0,10)*100)/100,d,draw:0,upzone:!!H.upzone,lanes:!!H.lanes,grants:Object.assign({},H.grants||{}),deals:[],shift:H.cls?H.cls.shift:undefined,resex:H.opt?!!H.opt.resex:undefined,rentfund:!!(H.opt&&H.opt.rentfund)};}
// level services if the money is there; otherwise reserves, then equal cuts: what happens when no one decides
function hallAuto(M,H){const p=hallBase(H);let pr=hallProject(M,H,p);
  // a scene can leave schools under the state's floor (a school merger, say): top them up first, as the finance director's plans do
  let f=0;while(pr.belowFloor&&f<60){p.d.schools=+(p.d.schools+0.25).toFixed(2);pr=hallProject(M,H,p);f++;}
  if(pr.gap>0&&!H.overseer)p.draw=+Math.min(pr.gap+0.001,H.reserves*0.5).toFixed(3);cutToFit(M,H,p,null);return p;}
function hallLimitNext(H){return H.noLimit?Infinity:Math.min(H.limit*1.025+(H.newGrowth||0),H.ceiling||Infinity);}
// savings and new revenue: real tools Massachusetts cities use, each once; they lower what it costs to hold services, or add money
const EFFS=[
  {id:'gic',name:'Move city workers to the state health plan (GIC)',note:'Premiums fall, but only once the unions sign: the law requires bargaining, talks take months, and they can say no',fixed:-0.03,org:['unions',-0.2],bargain:5,deal:'moving city workers to the state health plan'},
  {id:'dispatch',name:'Regional 911 dispatch with neighboring cities',note:'Same response, fewer dispatchers, once the dispatchers’ union and the neighboring cities agree',need:{safety:-0.02},org:['unions',-0.08],bargain:4,deal:'regional 911 dispatch'},
  {id:'energy',name:'LED streetlights and energy upgrades',note:'Costs reserves up front; lower bills for good',need:{works:-0.03,admin:-0.01},cost:0.6},
  {id:'shared',name:'Share IT, payroll and buildings staff with the schools',note:'One back office instead of two',need:{admin:-0.04,schools:-0.004}},
  {id:'taxtitle',name:'Collect back taxes on long-delinquent properties',note:'A one-time boost to reserves; a few owners lose property',once:1.2},
  {id:'fees',name:'Set permit and inspection fees at what they cost',note:'More revenue every year; builders and businesses grumble',local:0.6,org:['chamber',-0.08]},
  {id:'grants',name:'Hire a grants writer',note:'State and federal grants for things you already do',local:0.4,need:{admin:0.002}},
  // more tools open up as the term goes on (yr: the budget year they first appear), so the first budget stays simple
  {id:'overtime',yr:1,name:'Cap overtime in police and fire',note:'Real savings; the unions file grievances and response times may slip',need:{safety:-0.025},org:['unions',-0.12]},
  {id:'pilot',yr:1,name:'Ask hospitals and colleges for payments in lieu of taxes',note:'Tax-exempt institutions pay something toward city services; the talks take political capital',local:0.5},
  {id:'str',yr:1,not:['boston'],name:'Tax short-term rentals at the local rate the state allows',note:'Airbnb-style stays pay what hotels do; a few owners complain',local:0.2},
  {id:'meters',yr:2,name:'Raise meter rates and parking fines',note:'Steady revenue; shoppers and shop owners grumble',local:0.4,org:['chamber',-0.06]},
  {id:'surplus',yr:2,name:'Sell surplus city land for housing',note:'A one-time boost to reserves, and homes on the lots; neighbors may object',once:2,homes:12,org:['builders',0.05]},
  {id:'retire',yr:2,name:'Offer an early-retirement incentive',note:'Fewer senior salaries in City Hall; pension costs rise a little',need:{admin:-0.03},fixed:0.003},
  // policies and local options (shown under Policies, not Savings)
  {id:'speed25',kind:'policy',yr:1,name:'20 mph safety zones on side streets',note:'The city already treats 25 as the default, and 20 in school zones. State law lets it post 20 elsewhere: signs cost a little, drivers complain, crashes hurt less',cost:0.05,org:['greenroots',0.05]},
  {id:'busfree',kind:'policy',yr:2,name:'Pay the MBTA to run a city bus route fare-free',note:'Riders save about $70 a month; the city pays the MBTA every year',add:{works:0.6},org:['colab',0.06]},
  {id:'workoff',kind:'local',yr:1,name:'Senior work-off abatement',note:'Older homeowners volunteer for the city and earn up to $1,500 off their tax bill',local:-0.05},
  {id:'deferral',kind:'local',yr:2,name:'Tax deferral for older homeowners',note:'Seniors can put off their tax bill until the house is sold; the city waits for its money',local:-0.04},
  {id:'transfer',kind:'local',yr:2,name:'Ask the Legislature for a tax on high-end home sales',note:'A home-rule petition; if the state says yes, sales over $2 million pay a fee for affordable housing',ask:'transfer'},
  {id:'inclusion',yr:3,name:'Require more affordable units in new buildings',note:'More affordable homes over time; developers say fewer buildings will pencil out',homes:20,org:['devs',-0.1]}];
function effActive(H,p){const used=H.effUsed||[];return(p.eff||[]).map(id=>EFFS.find(e=>e.id===id)).filter(e=>e&&!used.includes(e.id)&&(!e.ideo||[].concat(e.ideo).includes(H.ideo)));}
function effAvail(H){const used=H.effUsed||[];return EFFS.filter(e=>!used.includes(e.id)&&(!e.ideo||[].concat(e.ideo).includes(H.ideo))&&(!e.yr||(H.year||0)>=e.yr)&&!(e.not&&e.not.includes(H.id)));}
function hallProject(M,H,p){const effs=effActive(H,p).filter(e=>!e.bargain);// tools that need a union deal save nothing until it is signed (laterMonth, civic.js)
const g=DEPTS.reduce((o,d)=>{let n=H.need[d.k]*(1+d.g);for(const e of effs)if(e.need&&e.need[d.k])n*=1+e.need[d.k];o[d.k]=n;return o;},{});let fixed=H.spend.fixed*(1+fixedG(H));for(const e of effs)if(e.fixed)fixed*=1+e.fixed;
  const spend={};let tot=fixed;for(const d of DEPTS){spend[d.k]=H.spend[d.k]*(1+(p.d[d.k]||0)/100)+(p.deals||[]).filter(x=>x.k===d.k).reduce((s,x)=>s+x.amt,0)+effs.reduce((s,e)=>s+(e.add&&e.add[d.k]&&typeof S$==='function'?S$(H,e.add[d.k]):0),0);tot+=spend[d.k];}
  const grants=typeof grantCost==='function'?grantCost(H,p):0;tot+=grants+(H.carry||0);
  let levy=H.rev.levy*(1+p.levy/100);const lim=hallLimitNext(H);if(levy>lim&&levy-lim<Math.max(0.001,0.0001*lim))levy=lim;// rounding, not an override
  const over=Math.max(0,levy-lim);
  const aidG=H.aidG===undefined?(M.gov2?M.gov2.aidG:H.aidGuess===undefined?0.035:H.aidGuess):H.aidG;
  const aid=H.rev.aid*(1+aidG),local=H.rev.local*1.025+(p.meals&&H.opt.meals===false?0.003*H.rev.levy*10:0)+effs.reduce((s,e)=>s+(e.local?S$(H,e.local):0),0);const relief=p.rentfund?S$(H,0.35):0;// the rent fund comes out of local receipts
  const rev=levy+aid+local-relief+(H.grant||0);
  const floor=(H.nssFloor||0)*(1+0.025),belowFloor=floor>0&&spend.schools<floor-0.0005;
  const draw=Math.min(p.draw||0,H.reserves);const gap=tot-rev-draw;
  const q={};for(const d of DEPTS){const ratio=spend[d.k]/g[d.k];q[d.k]=clampv(H.q[d.k]+0.5*(qTarget(H,d.k,ratio)-H.q[d.k]),2,99);}
  const perHH=(levy-H.rev.levy)*1e6/H.realHH;
  return{spend,fixed,tot,levy,lim,over,aid,local,rev,draw,gap,q,need:g,perHH,grants,floor,belowFloor,aidG};}
function qTarget(H,k,ratio){return clampv(H.q0[k]+120*(ratio-1),3,98);}
// how a group of households would feel about a proposal: the change in each concern
function hallDelta(M,H,hh,pr){const sc={q:pr.q,levy:pr.levy};const d={};for(const k of MOOD_K)d[k]=0;if(!hh.length)return d;
  for(const h of hh){const a=moodParts(M,H,h),b=moodParts(M,H,h,sc);for(const k of MOOD_K)d[k]+=b[k]-a[k];}for(const k of MOOD_K)d[k]/=hh.length;return d;}
// a councillor's vote, in parts, so the roll call can say why
function memberParts(M,H,b,pr,p,ref){const hh=hallDistrict(M,H,b.i,b.seat),d=hallDelta(M,H,hh,pr),d0=ref?hallDelta(M,H,hh,ref):null;const sal=H.sal||{},P={dist:{}};for(const k of MOOD_K)P.dist[k]=(d[k]-(d0?d0[k]:0))*b.w[k]*(1+(sal[k]||0));
  if(typeof civicParts==='function'&&H.orgs)Object.assign(P,civicParts(M,H,b,p));
  P.draw=-b.w.tax*0.15*(p.draw||0)/Math.max(1,H.reserves);// fiscal caution: draining reserves
  let pol=0;if(p.upzone&&!H.upzone)pol+=0.06*(b.w.housing-b.w.tax);if(H.cls&&p.shift!==undefined){const dd=p.shift-H.cls.shift;pol+=dd*(0.12*b.w.tax-(b.tie==='chamber'||b.tie==='port'||b.tie==='devs'?0.35:0.05));}if(p.resex&&H.opt&&!H.opt.resex)pol+=0.05*(b.w.tax-b.w.housing*0.5);if(p.rentfund&&H.opt&&!H.opt.rentfund)pol+=0.05*b.w.housing-0.02*b.w.tax;if(p.lanes&&!H.lanes)pol+=0.04*(b.w.roads<1?1:-1);P.policy=pol;
  P.fis=ref?(b.fis||0)*0.06*((ref.levy-pr.levy)/H.rev.levy*100/2.5+(ref.tot-pr.tot)/ref.tot*100/2):0;// hawks reward restraint, spenders the opposite
  P.elec=H.elecSoon&&b.mood<-0.02?-0.08:0;// worried about re-election, they bargain harder
  P.fac=typeof facVote==='function'?facVote(H,b):0;
  const pres=presOf(H);P.pres=pres&&pres!==b&&H.presT?clampv((pres.trust-0.5)*0.06,-0.012,0.02):0;// the president runs the agenda, and some members follow
  P.trust=(b.trust-0.5)*0.6;P.base=0.08;// most councils pass most budgets
  return P;}
function partsSum(P){let s=0;for(const k in P)s+=k==='dist'?Object.values(P.dist).reduce((a,c)=>a+c,0):P[k];return s;}
function memberScore(M,H,b,pr,p,ref){return partsSum(memberParts(M,H,b,pr,p,ref));}
function presOf(H){return H&&H.board?H.board[H.pres||0]||H.board[0]:null;}
function hallWhip(M,H,p){const pr=hallProject(M,H,p);if(H.F.board!=='council'&&H.F.leg!=='council')return{pr,yes:null,n:0,members:[]};
  const ref=hallProject(M,H,hallAuto(M,H)),members=H.board.map(b=>{const P=memberParts(M,H,b,pr,p,ref);return{b,P,s:partsSum(P)};});
  // political capital spent on holdouts wins over the ones closest to yes
  if(p.pcVotes>0){members.filter(x=>x.s<=-0.05).sort((a,c)=>c.s-a.s).slice(0,p.pcVotes).forEach(x=>{x.s=0;x.won=true;});}
  // when the budget passes comfortably, members from unhappy districts cast protest votes; more of them in an election year
  {const yes=members.filter(x=>x.s>-0.05).length,need=Math.floor(members.length/2)+1,room=yes-need-1;if(room>0&&!(p.pcVotes>0)){const lim=H.elecSoon?0.4:0.3,cap=H.elecSoon?4:2;
    members.filter(x=>x.s>-0.05&&x.s<lim&&x.b.mood<-0.05&&!x.won&&!(p.deals||[]).some(d=>d.who===x.b.name)).sort((a,c)=>a.b.mood-c.b.mood).slice(0,Math.min(room,cap)).forEach(x=>{x.protest=true;x.s=-0.06;});}}
  return{pr,members,yes:members.filter(x=>x.s>-0.05).length,n:members.length};}
// town meeting: those who turn up skew older and toward homeowners
function hallMeeting(M,H,pr,p){const hh=M.hh.filter(h=>h.zone===H.z);let w=0,yes=0;const ref=hallProject(M,H,hallAuto(M,H));
  for(const h of hh){const wt=(h.renter?0.6:1.8)*((h.age||40)>55?1.5:1);const a=moodParts(M,H,h,{q:ref.q,levy:ref.levy}),b=moodParts(M,H,h,{q:pr.q,levy:pr.levy});let s=lean(h)*0.3+0.08;for(const k of MOOD_K)s+=b[k]-a[k];w+=wt;if(s>0)yes+=wt;}
  return w?yes/w:0.5;}
function hallBallot(M,H,pr,p){const hh=M.hh.filter(h=>h.zone===H.z);let w=0,yes=0;const p0=JSON.parse(JSON.stringify(p));p0.levy=(pr.lim/H.rev.levy-1)*100;cutToFit(M,H,p0,null);const ref=hallProject(M,H,p0);
  const VH=H.votesHist,hist=(VH&&VH.n>=3?(VH.yes/VH.n-0.6)*0.15:0)+(H.ovrBoost||0);
  for(const h of hh){const wt=(h.renter?0.7:1.4)*((h.age||40)>55?1.4:1);const a=moodParts(M,H,h,{q:ref.q,levy:ref.levy}),b=moodParts(M,H,h,{q:pr.q,levy:pr.levy});let s=lean(h)*0.5-0.05+hist;for(const k of MOOD_K)s+=b[k]-a[k];w+=wt;if(s>0)yes+=wt;}
  return w?yes/w:0.5;}

// submit: the vote, any cuts, an override ballot if the levy goes past the limit; returns what happened
function hallSubmit(M,H,p0,force){const p=JSON.parse(JSON.stringify(p0)),log=[];let pr=hallProject(M,H,p);
  if(pr.gap>0.0005&&force){log.push('The year starts '+fmtM(pr.gap)+' in deficit; state law makes the city raise it on next year’s tax rate.');H.carryNext=pr.gap;}
  else if(pr.gap>0.0005)return{ok:false,msg:'The budget doesn’t balance: spending is '+fmtM(pr.gap)+' more than revenue and reserves. Massachusetts towns must pass balanced budgets.'};
  if(pr.belowFloor&&!force)return{ok:false,msg:'Schools are '+fmtM(pr.floor-pr.spend.schools)+' below the state’s required net school spending. DESE would withhold aid; the school committee would sue. Raise the schools line to at least '+fmtM(pr.floor)+'.'};
  if(H.overseer&&(p.draw>0||pr.over>0.0005)&&!force)return{ok:false,msg:'The state’s fiscal overseer won’t approve this: no reserve draws and no levy past the limit while the city is under oversight.'};
  if(H.ceiling&&pr.levy>H.ceiling+0.0005&&!force)return{ok:false,msg:'The levy would pass the Proposition 2½ ceiling of '+fmtM(H.ceiling)+' (2.5% of assessed value). No override can go past the ceiling; only new growth in the tax base raises it.'};
  const town=H.F.leg==='otm'||H.F.leg==='rtm';let amended=false,roll=null;
  // the override comes first: if voters say no, the levy stops at the limit and the budget is cut to fit
  let ballot=null;if(pr.over>0.0005){let yes=hallBallot(M,H,pr,p);const LB=H.lastBallot;
    // a second try often passes: towns that lose an override and come back within a year or two with a smaller ask usually win (Georgetown 2024–25, Melrose 2024–25)
    if(LB&&!LB.pass&&M.t-LB.t<=24&&pr.over<=LB.amt*1.05)yes+=0.08;else if(LB&&!LB.pass&&M.t-LB.t<=12)yes-=0.05;
    ballot={yes,pass:yes>=0.5,amt:pr.over};if(ballot.pass)H.overridePassed=(H.overridePassed||0)+1;H.lastBallot={t:M.t,amt:pr.over,pass:ballot.pass};
    log.push('Proposition 2½ override for '+fmtM(pr.over)+' a year: '+Math.round(yes*100)+'% yes — '+(ballot.pass?'it passed.':'it failed.'));
    if(!ballot.pass){p.levy=(pr.lim/H.rev.levy-1)*100;amended=true;pr=hallProject(M,H,p);cutToFit(M,H,p,log);pr=hallProject(M,H,p);}}
  let res;if(town){const share=hallMeeting(M,H,pr,p);res={body:H.F.leg==='otm'?'Town meeting':'Representative town meeting',yes:share,pass:share>=0.5};
    log.push(res.body+' voted '+Math.round(share*100)+'% in favor'+(res.pass?'.':'; it amended the budget.'));
    if(!res.pass){amendBy(M,H,p,log,(pp)=>hallMeeting(M,H,hallProject(M,H,pp),pp)>=0.5);amended=true;}}
  else{const wh=hallWhip(M,H,p);res={body:H.F.board==='council'?(H.F.city?'City council':'Town council'):'Select board',yes:wh.yes,n:wh.n,pass:wh.yes>wh.n/2};
    log.push(res.body+' vote: '+wh.yes+' to '+(wh.n-wh.yes)+(res.pass?' — passed as proposed.':' — not enough votes; the council cut it.'));
    if(!res.pass){amendBy(M,H,p,log,(pp)=>{const w2=hallWhip(M,H,pp);return w2.yes>w2.n/2;});amended=true;}
    roll=typeof cAfterVote==='function'?cAfterVote(M,H,wh,p):null;for(const x of wh.members)if(!x.protest)x.b.trust=clampv(x.b.trust+(x.s>0?0.03:-0.04),0,1);}
  if(p.pcVotes>0){H.pc=Math.max(0,(H.pc||0)-p.pcVotes*(typeof PC_PER_VOTE!=='undefined'?PC_PER_VOTE:8));log.push('You spent political capital to win over '+p.pcVotes+' holdout'+(p.pcVotes>1?'s':'')+'.');}
  pr=hallProject(M,H,p);for(const e of effActive(H,p)){(H.effUsed=H.effUsed||[]).push(e.id);(H.effT=H.effT||{})[e.id]=M.t;if(e.ask&&typeof hallAsk==='function')hallAsk(M,H,e.ask);if(typeof pcCost==='function')H.pc=Math.max(0,(H.pc||0)-pcCost(e));if(e.org&&typeof fxOrg==='function')fxOrg(H,e.org[0],e.org[1]);if(e.cost)H.reserves=Math.max(0,H.reserves-S$(H,e.cost));if(e.once)H.reserves+=S$(H,e.once);if(e.homes)H.builtAff+=Math.round(e.homes*(H.gscale||1));if(e.flag&&H.flags){H.flags[e.flag]=1;(H.ft=H.ft||{})[e.flag]=M.t;}
    if(e.bargain){(H.later=H.later||[]).push({id:'bargain',e:e.id,t:M.t+e.bargain});log.push(e.name+': talks open with the unions. The savings start only if they agree.');}else log.push(e.name+'.');}
  H.adopted={p,pr,t:M.t};H.adoptedLast=H.adopted;H.gapLeft=Math.max(0,pr.gap);H.lastVote={log,amended,ballot,res,t:M.t,roll};
  if(ballot&&ballot.pass){H.excl+=ballot.amt;}
  if(p.shift!==undefined&&H.cls){const old=H.cls.shift;H.cls.shift=clampv(p.shift,1,1.75);if(Math.abs(old-H.cls.shift)>0.01)log.push('Tax classification set: commercial property pays '+Math.round(H.cls.shift*100)+'% of its share.');}
  if(p.meals&&H.opt.meals===false){H.opt.meals=true;H.rev.local+=0.003*H.rev.levy*10;log.push('The local meals tax (0.75%) was adopted.');}
  if(p.rentfund!==undefined&&!!H.opt.rentfund!==!!p.rentfund){H.opt.rentfund=!!p.rentfund;M.zones[H.z].rentFund=H.opt.rentfund?1:0;log.push(H.opt.rentfund?'An emergency rent fund opened with community groups: tenants who fall behind can get up to $3,000 once a year.':'The emergency rent fund was closed.');}
  if(p.resex!==undefined&&H.opt.resex!==!!p.resex){H.opt.resex=!!p.resex;log.push(H.opt.resex?'A residential exemption was adopted: owner-occupants pay less, landlords and second homes more.':'The residential exemption was repealed.');}
  if(p.cpa&&H.opt.cpa===false){const yes=hallBallot(M,H,pr,p)+0.12;if(yes>=0.5){H.opt.cpa=true;log.push('Voters adopted the Community Preservation Act surcharge ('+Math.round(yes*100)+'% yes): 1.5% on tax bills, matched in part by the state, for housing, open space and historic sites.');}else log.push('Voters rejected the Community Preservation Act surcharge ('+Math.round(yes*100)+'% yes).');}
  H.pending=null;H.upzone=!!p.upzone;H.lanes=!!p.lanes;if(typeof civicAdopted==='function')civicAdopted(M,H,p,log);if(typeof logBudget==='function')logBudget(H,p,pr,force);
  hallNote(H,M.t,'Budget adopted for the year starting in July: '+fmtM(pr.tot)+'. '+log.join(' '),amended?'warn':'good');
  H.budSnap={t:M.t,q:Object.assign({},H.q),ap:H.approval,res:H.reserves,d:Object.assign({},p.d),levy:p.levy,hold:Object.fromEntries(DEPTS.map(d=>[d.k,d.g*100]))};// for the card that shows what this budget did
  return{ok:true,log,amended};}
// the council (or town meeting) may cut but not add: trim the tax increase first, then the departments members care least about
function amendBy(M,H,p,log,passes){const cuts=[];for(let i=0;i<12&&!passes(p);i++){if(p.levy>0.5){p.levy=Math.max(0,p.levy-0.5);cuts.push('the tax increase');}
  else{const care=k=>H.board.reduce((a,b)=>a+(b.w[k==='works'?'roads':k==='admin'?'jobs':k]||0.5),0);const k=DEPTS.map(d=>d.k).filter(k=>(p.d[k]||0)>-10).sort((a,b)=>care(a)-care(b))[0];if(!k)break;p.d[k]=(p.d[k]||0)-2;cuts.push(DEPTS.find(d=>d.k===k).name.toLowerCase());}
    cutToFit(M,H,p,null);}
  if(cuts.length)log.push('Cuts made: '+[...new Set(cuts)].join(', ')+'.');}
// the finance director's plans: balanced budgets with different politics, built from this year's numbers
function hallPlans(M,H){const base=()=>{const p=hallBase(H);p.eff=[];return p;},used=H.effUsed||[],plans=[];
  const balance=(p,order,maxDraw)=>{let pr=hallProject(M,H,p);
    // schools never go below the state's required net school spending
    let f=0;while(pr.belowFloor&&f<60){p.d.schools=+(p.d.schools+0.25).toFixed(2);pr=hallProject(M,H,p);f++;}if(pr.gap>0&&maxDraw>0&&!H.overseer){p.draw=+Math.min(pr.gap+0.001,H.reserves*maxDraw).toFixed(3);pr=hallProject(M,H,p);}
    // no department loses more than 10% in one year while others can give; past that, everyone gives
    let n=0;while(pr.gap>0.0005&&n<240){const ok=order.filter(k=>!(k==='schools'&&pr.spend.schools<=pr.floor+0.05));const open=ok.filter(k=>p.d[k]>(k==='works'?-4:-10));// public works is held near even: past that, crews fall behind and 311 piles up
      const rest=['admin','housing','safety','schools'].filter(k=>!(k==='schools'&&pr.spend.schools<=pr.floor+0.05)&&p.d[k]>-12);const go=open.length?open:rest.length?rest:ok.length?ok:order;for(const k of go)p.d[k]=+(p.d[k]-0.25).toFixed(2);pr=hallProject(M,H,p);n++;}return pr;};
  const sum=(p,pr)=>{const slip=DEPTS.filter(d=>pr.spend[d.k]/pr.need[d.k]<0.985).map(d=>d.name.toLowerCase());const w=H.F.board==='council'?hallWhip(M,H,p):null;return{slip,yes:w?w.yes:null,n:w?w.n:null,resLeft:H.reserves-(p.draw||0),over:pr.over>0.0005};};
  // 1: protect schools and safety; the rest gives
  {const p=base();const pr=balance(p,['admin','works','housing'],0.25);plans.push({id:'protect',name:'Protect schools and safety',p,why:'Streets, City Hall and housing programs take the cuts; a quarter of the reserves fills part of the gap.',...sum(p,pr)});}
  // 2: savings first
  {const p=base();const avail=effAvail(H).filter(e=>!e.once&&!e.add&&!(e.fixed>0)).map(e=>({e,v:(e.fixed?-e.fixed*H.spend.fixed:0)+Object.entries(e.need||{}).reduce((s,[k,x])=>s-x*H.need[k],0)+(e.local?S$(H,e.local):0)})).sort((a,b)=>b.v-a.v).slice(0,2);
    p.eff=avail.map(x=>x.e.id);const pr=balance(p,['admin','works','housing','safety','schools'],0.35);plans.push({id:'savings',name:'Savings first',p,why:avail.length?'Switches on '+avail.map(x=>x.e.name.replace(/^./,c=>c.toLowerCase())).join(' and ')+'; reserves cover most of the rest.':'Every savings tool is used; reserves cover what they can.',...sum(p,pr)});}
  // 3: ask for more (an override), unless the state is watching or there is no limit
  if(!H.overseer&&!H.noLimit){const p=base();let pr=hallProject(M,H,p);if(pr.gap>0){p.levy=+(p.levy+pr.gap/H.rev.levy*100+0.05).toFixed(2);pr=hallProject(M,H,p);}const odds=pr.over>0.0005?hallBallot(M,H,pr,p):null;
    plans.push({id:'override',name:'Ask voters for more',p,why:pr.over>0.0005?'Holds every service and puts a '+fmtM(pr.over)+' override on the ballot. Today it would get about '+Math.round(odds*100)+'% yes'+(H.id==='chelsea'?'; Chelsea voters turned down the last one, in 1991':'')+'.':'No override needed this year.',...sum(p,pr)});}
  // the philosophies' own plans: each keeps faith with its platform and protects what its voters can't do without
  const mine=ids=>effAvail(H).filter(e=>ids.includes(e.id)).map(e=>e.id);
  if(H.ideo==='rep'){const p=base();p.levy=+Math.min(p.levy,1.5+(H.newGrowth||0)/H.rev.levy*100).toFixed(2);p.eff=mine(['privatize','zbb','freeze','gic','dispatch','shared']);p.d.safety=+(p.d.safety+1).toFixed(2);const pr=balance(p,['admin','admin','works','housing','schools'],0.3);plans.unshift({id:'lean',name:'Lean: hold tax growth under 2%',p,why:'The tax on existing property grows 1.5%, well under the limit; new construction adds the rest. Police, fire and schools are protected; contracting out, a hiring freeze and a line-by-line review pay for it, and City Hall and streets trim the rest.',...sum(p,pr)});}
  if(H.ideo==='lib'){const p=base();p.levy=+Math.min(p.levy,1+(H.newGrowth||0)/H.rev.levy*100).toFixed(2);p.eff=mine(['privatize','zbb','landsale','byright','parkmin','freeze','gic','dispatch','shared']);const pr=balance(p,['admin','admin','works','safety','housing','schools'],0.3);plans.unshift({id:'lean',name:'Smaller government: hold tax bills flat, sell what we don’t need',p,why:'The tax on existing property grows just 1%; new construction adds the rest. Contract out, sell surplus land, end parking minimums and cut City Hall hardest; schools, safety and housing keep up with their costs as long as the money lasts.',...sum(p,pr)});}
  if(H.ideo==='ind'){const p=base();p.eff=mine(['opendata','commission','zbb','gic','dispatch','shared','energy']);const pr=balance(p,['admin','works','housing','safety','schools'],0.05);plans.unshift({id:'steady',name:'Steady hands: savings first, cuts shared, numbers public',p,why:'The levy rises to the limit, every savings tool that works is switched on, and what remains is shared across departments, with the books online for anyone to check.',...sum(p,pr)});}
  if(H.ideo==='dsa'){const p=base();p.d.housing+=6;p.eff=mine(['social','pb','gic']);if(H.cls)p.shift=1.75;const pr=balance(p,['admin','works'],0.35);plans.unshift({id:'invest',name:'Invest in housing, tax property to the limit',p,why:'Housing grows, social housing and participatory budgeting start, commercial property pays the most allowed, and reserves cover the rest.',...sum(p,pr)});}
  if(H.ideo==='biz'){const p=base();p.eff=mine(['bid','parkmin','byright','gic','dispatch']);p.upzone=true;if(H.cls)p.shift=Math.max(1,H.cls.shift-0.1);p.d.works=+(p.d.works+1).toFixed(2);const pr=balance(p,['admin','admin','works'],0.3);plans.unshift({id:'grow',name:'Grow the tax base',p,why:'Rezone for growth, ease the commercial tax, a business district on Broadway, and put the new money into streets and parking so growth doesn’t choke the city; City Hall trims to make room.',...sum(p,pr)});}
  if(H.ideo==='dem'){const p=base();p.eff=mine(['housingtrust','gic','dispatch']);const pr=balance(p,['admin','works'],0.3);plans.unshift({id:'core',name:'Protect the core, grow housing',p,why:'Schools and safety hold, the housing trust grows, the health plan switch saves money, and reserves bridge the rest.',...sum(p,pr)});}
  // 4: share the pain evenly, keep the reserves
  {const p=base();const pr=balance(p,['schools','safety','works','housing','admin'],0);plans.push({id:'even',name:'Everyone trims, keep the reserves',p,why:'Every department gives a little; the reserves stay whole for a bad year.',...sum(p,pr)});}
  return plans;}
// why level services don't balance, in one sentence
function hallGapStory(M,H){const p=hallBase(H);p.draw=0;p.eff=[];const pr=hallProject(M,H,p);const cur=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed),rev0=H.rev.levy+H.rev.aid+H.rev.local;
  const dFixed=pr.fixed-H.spend.fixed,dSch=pr.spend.schools-H.spend.schools,dRest=pr.tot-cur-dFixed-dSch,dLevy=pr.levy-H.rev.levy,dAid=pr.aid-H.rev.aid,dLoc=pr.local-H.rev.local;
  return{gap:pr.gap,txt:'To hold every service next year, spending rises '+fmtM(pr.tot-cur)+': fixed costs '+fmtM(dFixed)+', schools '+fmtM(dSch)+', everything else '+fmtM(dRest)+'. Revenue rises '+fmtM(pr.rev-rev0)+': property tax '+fmtM(dLevy)+', state aid '+fmtM(dAid)+', local fees '+fmtM(dLoc)+'. '+(pr.gap>0.0005?'That leaves a gap of '+fmtM(pr.gap)+'.':'That balances, with '+fmtM(-pr.gap)+' to spare.')+(pr.lim<Infinity&&pr.lim-pr.levy>0.0005?' The town also holds '+fmtM(pr.lim-pr.levy)+' of taxing room unused; raising the levy into it needs no override, but it is still a tax increase.':''),room:pr.lim<Infinity?Math.max(0,pr.lim-pr.levy):0};}
function cutToFit(M,H,p,log){let pr=hallProject(M,H,p);let n=0,held=false;
  // schools can't go below required net school spending: once they reach it, the other departments carry the cuts
  const floorPct=pr=>{const extra=pr.spend.schools-H.spend.schools*(1+(p.d.schools||0)/100);return Math.ceil(((pr.floor-extra)/H.spend.schools-1)*10000)/100+0.01;};
  while(pr.gap>0.0005&&n<40){for(const d of DEPTS){if(d.k==='schools'&&held)continue;p.d[d.k]=(p.d[d.k]||0)-0.5;}pr=hallProject(M,H,p);
    if(pr.belowFloor){p.d.schools=Math.max(p.d.schools,floorPct(pr));pr=hallProject(M,H,p);held=true;}n++;}
  if(n&&log)log.push(held?'Departments were cut up to '+(n*0.5).toFixed(1)+'% to fit the limit; schools were held at the state’s required spending.':'Every department was cut '+(n*0.5).toFixed(1)+'% to fit the limit.');}
const fmtM=v=>Math.abs(v)<0.0005?'$0':Math.abs(v)>=1000?'$'+(v/1000).toFixed(2)+' billion':Math.abs(v)>=1?'$'+v.toFixed(1)+' million':'$'+Math.round(v*1000).toLocaleString('en-US')+',000';

// ---- requests to the state, the MBTA and the Legislature: you can ask; they decide ----
const ASKS=[
  {id:'busfreq',owner:'MBTA',txt:'More frequent buses through town',wait:9,p:0.3,why:'Bus schedules and drivers are the MBTA’s. Cities can lobby, pay for extra service, or build bus lanes on their own streets.'},
  {id:'statelane',owner:'MassDOT',txt:'A bus-only lane on the state highway through town',wait:12,p:0.35,why:'Numbered routes and highways belong to MassDOT. The city can’t repaint them.'},
  {id:'ch90',owner:'MassDOT',txt:'Extra Chapter 90 money for local streets',wait:6,p:0.5,why:'The state shares Chapter 90 road money with every town by a formula of road miles, population and jobs, a few hundred million dollars a year statewide; extra comes only when the Legislature adds it.'},
  {id:'ch70',owner:'Legislature',txt:'More Chapter 70 school aid',wait:6,p:0.4,why:'School aid is set in the state budget each July by a formula the Legislature controls. FY2026: $7.36 billion statewide, up 6.7%, with at least $150 more per student for every district; aid follows enrollment and local wealth.'},
  {id:'loan',owner:'Legislature',txt:'A state fiscal-stability loan, with oversight',wait:4,p:0.55,why:'What Lawrence got in 2010: borrowing authority to close its deficit, in return for a state-appointed fiscal overseer who must approve its budgets. Only worth asking when the books won’t balance.'},
  {id:'transfer',owner:'Legislature',txt:'A home-rule petition for a tax on high-end home sales',wait:12,p:0.2,why:'Boston, Somerville and others have asked for years; the Legislature has not passed one. A city needs its permission to tax property sales.'},
  {id:'rentcap',owner:'Legislature',txt:'A home-rule petition for rent stabilization',wait:12,p:0.12,why:'Rent control has been banned statewide since a 1994 ballot question; a city can only ask the Legislature to let it act.'}];
function hallAsk(M,H,id){const a=ASKS.find(x=>x.id===id);if(!a||H.req.some(r=>r.id===id&&r.status==='waiting'))return;if(id==='rentcap'&&H.rentcap)return;
  H.req.push({id,status:'waiting',due:M.t+a.wait,t:M.t});hallNote(H,M.t,'You asked '+a.owner+': '+a.txt.toLowerCase()+'. An answer is expected in about '+a.wait+' months.','info');}
// the odds an ask comes back yes (shown on the card, used for the answer)
function askOdds(M,H,a){let p=a.p;if((a.id==='busfreq'||a.id==='statelane')&&H.lanes)p+=0.15;
  if(a.id==='loan'){const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);p=H.reserves<0.02*tot?0.7:0.1;}return p;}
const ASK_GET={busfreq:'Buses through town come more often.',statelane:'Buses on the state highway through town run faster.',ch90:'Extra road money this budget year, about 15% of public works.',ch70:'School aid grows about 6% more this budget year.',
  transfer:'About $1.5 million a year for affordable housing, from sales over $2 million.',loan:'Reserves grow by about 6% of the budget. A state overseer must approve your budgets, and repayments add to fixed costs.',rentcap:'The city may cap rent increases for tenants who stay.'};
function askTip(M,H,a){if(a.id==='busfreq'||a.id==='statelane')return H.lanes?'Your bus lanes already improve the odds.':'Bus lanes on your own streets improve the odds.';return'';}
function hallAnswer(M,H,r){const a=ASKS.find(x=>x.id===r.id),z=M.zones[H.z];let p=askOdds(M,H,a);
  const yes=hallRnd(H)<p;r.status=yes?'yes':'no';
  if(yes){if(r.id==='busfreq'){z.busBoost=0.75;M.transit.forceTT=true;}if(r.id==='statelane'){z.stateLanes=true;M.transit.forceTT=true;}
    if(r.id==='loan'){const tot=DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed);H.reserves+=0.06*tot;H.spend.fixed+=0.006*tot;H.overseer=true;H.overseerT=M.t;H.distress=Math.min(H.distress||0,1);}
    if(r.id==='transfer'){H.rev.local+=S$(H,1.5);}if(r.id==='ch90'){H.grant=(H.grant||0)+0.15*H.spend.works;}if(r.id==='ch70'){H.aidG=0.06;}if(r.id==='rentcap'){H.rentcap=true;z.rentcap=true;}}
  else if(r.id==='ch70')H.aidG=0.02;
  const own=typeof ownerName==='function'?ownerName(H,a.owner):a.owner;hallNote(H,M.t,own[0].toUpperCase()+own.slice(1)+' '+(yes?'said yes':'said no')+': '+a.txt.toLowerCase()+'.'+(yes?(r.id==='loan'?' Reserves are refilled; the loan is repaid over ten years; the overseer now approves your budgets.':''):' You can ask again.'),yes?'good':'warn');}

// ---- each month: departments drift toward what they're funded for; the town's numbers feed the economy; the calendar of votes ----
function hallMonth(M,P,t){const H=M.hall;if(!H||H.over)return;const z=M.zones[H.z],mo=(t-1)%12;(H.evHist=H.evHist||[]).push(z.evicted||0);if(H.evHist.length>120)H.evHist.shift();
  if(H.honey>0)H.honey--;
  const ratio=k=>H.spend[k]/H.need[k];for(const d of DEPTS){const tg=qTarget(H,d.k,ratio(d.k));H.q[d.k]+=(tg-H.q[d.k])*0.06;}
  // the economy feels it: property tax on households, schools, services, and slow local streets
  z.levy=H.levy0z*H.rev.levy/H.rev0.levy;
  if(!isTowns(M)){let gi=0,tot=0;const hh=M.hh.filter(h=>h.zone===H.z);for(const h of hh)gi+=Math.max(0,h.gross||0);if(gi>0)for(const h of hh){const tax=z.levy*Math.max(0,h.gross||0)/gi;h.savings-=tax;h.inc-=tax;tot+=tax;}M.townSpend=tot;}z.school=H.q.schools;z.svc=clampv((H.q.safety/H.q0.safety+H.q.works/H.q0.works+H.q.housing/H.q0.housing+H.q.admin/H.q0.admin)/4,0.4,1.6);
  const pen=clampv((H.q0.works-H.q.works)/H.q0.works*8,0,8);if(!M.roadPen)M.roadPen={};if(Math.abs((M.roadPen[H.z]||0)-pen)>0.75){M.roadPen[H.z]=pen;M.transit.forceTT=true;}
  z.upzone=!!H.upzone;z.byright=!!(H.flags&&H.flags.byright);z.lanes=!!H.lanes;if(z.lanes!==!!H.lanesOn){H.lanesOn=z.lanes;M.transit.forceTT=true;}
  for(const r of H.req)if(r.status==='waiting'&&t>=r.due)hallAnswer(M,H,r);
  H.W=hallWage(M);if(!H.ref)H.ref={levy:H.rev0.levy/H.W0,rent:H.rent0/H.W0,q:Object.assign({},H.q0)};const R=H.ref,a=0.03;
  R.levy+=(H.rev.levy/H.W-R.levy)*a;R.rent+=(z.rentU/H.W-R.rent)*a;if(H.cls){const rs=resShareOf(H.cls);const r0=R.res==null||!isFinite(R.res)?rs:R.res;R.res=r0+(rs-r0)*a;}R.env=(R.env===undefined?50:R.env)+((H.env||50)-(R.env===undefined?50:R.env))*a;for(const d of DEPTS)R.q[d.k]+=(H.q[d.k]-R.q[d.k])*a;
  hallMood(M,H);for(const b of H.board)b.trust=clampv(b.trust+(b.mood>0.05?0.006:b.mood<-0.1?-0.006:0),0,1);
  if(mo===3&&H.pending&&H.pending.kind==='event'&&typeof eventChoose==='function')eventChoose(M,H,0);
  // the calendar: budget in spring, the fiscal year in July, elections
  if(mo===3&&!H.adopted)H.pending={kind:'budget',t};
  if(mo===5&&H.pending&&H.pending.kind==='budget'){// no budget by June: the council or town meeting passes a level-funded one ("1/12th budgets" until it does)
    hallSubmit(M,H,hallAuto(M,H),true);hallNote(H,t,'No budget was filed in time, so a level-service budget, balanced with reserves and across-the-board cuts, was adopted for you.','warn');}
  if(mo===6)hallNewYear(M,H,t);
  if(mo===10&&H.F.board==='council'&&H.F.city&&(Math.floor((t-1)/12)%2===0))hallElection(M,H,t);
  if(mo===10&&H.role.who==='mayor'&&Math.floor((t-1)/12)%2===1&&t-H.t0>=6)hallRival(M,H,t);
  if(mo===0&&H.aidGuess!==undefined)hallNote(H,t,'The governor’s January budget pencils in state aid '+(H.aidGuess>=0?'up ':'down ')+Math.abs(Math.round(H.aidGuess*100))+'% for '+H.name+'. The House and Senate will rewrite it before July.','info');// city elections in odd-numbered years: every other November here
  if(mo===4&&H.F.board==='select')hallTownElection(M,H,t);
  if(mo===8&&hallRnd(H)<0.5)hallIssue(M,H,t);
  if(typeof civicMonth==='function')civicMonth(M,H,t);
  if(typeof storyMonth==='function')storyMonth(M,H,t);
  if(typeof neighborsMonth==='function'&&!H.over)neighborsMonth(M,H,t);
  if(typeof councilMonth==='function'&&!H.over){councilMonth(M,H,t);orderMonth(M,H,t);}
  if(typeof ledgerMonth==='function'&&!H.over){ledgerMonth(M,H,'hall',t);if(!H.pending&&pressPick(M,H,t))H.pending={kind:'event',id:'press',t};else if(!H.pending&&H.nd&&M.t-H.t0>=8&&M.t-(H.petT||H.t0)>=9&&(t-1)%12>5&&ldH(t,91)<0.35&&petitionPrep(M,H)){H.petT=M.t;H.pending={kind:'event',id:'petition',t};}}// the council's own business, in months the story leaves free
  if(mo===0||mo===6)H.hist.push({t,ap:H.approval,conf:H.conf,res:H.reserves,levy:H.rev.levy,q:Object.assign({},H.q)});}
function hallNewYear(M,H,t){H.year++;const a=H.adopted;
  // what was built last year adds to the levy limit ("new growth"), as in the real formula
  const z=M.zones[H.z],built=(z.added||0)-(H.added0===undefined?(H.added0=z.added||0):H.added0);H.added0=z.added||0;H.newGrowth=Math.max(0,built)*H.rev.levy/Math.max(1,z.n0)*0.8+(H.growthBonus||0)+(H.ngBase||0)*H.rev.levy+(H.upzone&&typeof S$==='function'?S$(H,0.8):0);H.ngCum=(H.ngCum||0)+H.newGrowth;H.growthBonus=0;// rezoning brings permits, renovations and new value onto the rolls
  if(H.ceiling<Infinity){const g=1.03+Math.max(0,built)/Math.max(1,z.n0)*0.8;H.ceiling*=g;H.value*=g;}
  H.nssFloor*=1.025;if(a&&a.pr&&H.sc){H.sc.mood=clampv((a.pr.spend.schools/a.pr.need.schools-1)*10,-1,1);}
  if(a&&a.pr){const pr=a.pr;for(const d of DEPTS){H.spend[d.k]=pr.spend[d.k];H.need[d.k]=pr.need[d.k];}H.spend.fixed=pr.fixed;H.rev.levy=pr.levy;H.rev.aid=pr.aid;H.rev.local=pr.local;H.reserves-=pr.draw;
    H.limit=Math.max(pr.lim,pr.levy);}// an override that passed raises the limit for good
  else{for(const d of DEPTS){H.need[d.k]*=1+d.g;}H.spend.fixed*=1+fixedG(H);H.limit=hallLimitNext(H);H.rev.levy=Math.min(H.rev.levy*1.025,H.limit);H.rev.aid*=1.03;H.rev.local*=1.025;}
  // the final state budget (July): aid comes in near the January guess, sometimes better or worse, and Chapter 70 follows enrollment
  {const en=M.hh.filter(h=>h.zone===H.z&&h.kids&&h.kids.length).length;const dEn=H.enrol?(en-H.enrol)/H.enrol:0;H.enrol=en;
    const guess=H.aidGuess===undefined?0.035:H.aidGuess,actual=clampv(guess+(hallRnd(H)-0.5)*0.01+0.3*clampv(dEn,-0.03,0.03),-0.02,0.1);// a simulated town has few families, so enrollment swings are damped
    if(a&&a.pr){const diff=H.rev.aid/(1+a.pr.aidG)*(1+actual)-H.rev.aid;H.rev.aid+=diff;H.reserves+=diff;if(Math.abs(diff)>0.0005)hallNote(H,t,'The final state budget set aid '+(diff>0?'higher':'lower')+' than the spring estimate: '+fmtM(Math.abs(diff))+(diff>0?' more.':' less, taken from reserves.')+(Math.abs(dEn)>0.02?' School enrollment '+(dEn>0?'rose':'fell')+' '+Math.round(Math.abs(dEn)*100)+'%, and Chapter 70 follows students.':''),diff>0?'good':'warn');}
    H.aidGuess=clampv(0.035+(hallRnd(H)-0.5)*0.03,0.01,0.06);}
  if(H.opt&&H.opt.cpa){const f=0.015*H.rev.levy*1.25;H.cpaFund=(H.cpaFund||0)+f;const homes=Math.round(f*0.6*1e6/350000*4);H.builtAff+=homes;H.env+=1.5;if(homes)hallNote(H,t,'Community Preservation funds: '+fmtM(f)+' (with the state match), about '+homes+' affordable homes and new open space.','good');}
  H.carry=H.carryNext||0;H.carryNext=0;H.aidG=undefined;H.adopted=null;H.grant=0;
  // free cash: money left over at the end of the year goes back into reserves
  const leftover=Math.max(0,H.rev.levy+H.rev.aid+H.rev.local-DEPTS.reduce((s,d)=>s+H.spend[d.k],H.spend.fixed)-(typeof grantCost==='function'?grantCost(H,{grants:H.grants}):0)-(H.carry||0));const fc=leftover*0.5+freeCashRate(H)*(H.rev.levy+H.rev.aid+H.rev.local);// free cash: revenue above estimates and money departments didn’t spend
  // the state certifies free cash in the fall (outsideMonth, civic2.js); until then it is counted, but not yet in reserves. Elsewhere it lands now.
  if(typeof outsideMonth==='function'&&M.hall===H&&!M.school&&!H.ai){if(H.fcPend)H.reserves+=H.fcPend;H.fcPend=fc;if(fc>0.05)hallNote(H,t,'The fiscal year closed with about '+fmtM(fc)+' left over. Once the state certifies it as free cash this fall, it goes into reserves.','info');}
  else H.reserves+=fc;
  // affordable homes from the housing budget above its baseline
  const extra=Math.max(0,H.spend.housing-H.need.housing);const homes=Math.round(extra*1e6/350000);if(homes>0){H.builtAff+=homes;const u=Math.round(homes/H.scale*1)||0;if(u>0){z.units+=u;}hallNote(H,t,'Your housing fund helped build or preserve '+homes+' income-restricted homes this year.','good');}
  // the boss's verdict
  if(H.role.boss!=='voters'){hallMood(M,H);if(H.conf<0.33){H.over={t,why:'The '+H.role.boss+' voted not to renew your contract. Their confidence in you had fallen to '+Math.round(H.conf*100)+'%.'};hallNote(H,t,H.over.why,'bad');}
    else if(H.conf<0.45)hallNote(H,t,'Your annual review with the '+H.role.boss+' was rocky: confidence '+Math.round(H.conf*100)+'%. Another bad year could cost you the job.','warn');
    else hallNote(H,t,'The '+H.role.boss+' renewed your contract (confidence '+Math.round(H.conf*100)+'%).','good');}}
function hallElection(M,H,t){if(H.era==='1908')return;// the Board of Control was appointed, not elected
  const lost=[],slates=typeof facElection==='function'?facElection(H,t):[];
  for(let i=0;i<H.board.length;i++){const b=H.board[i];const ally=b.tie&&H.orgs?(H.orgs.find(o=>o.id===b.tie)||{power:0}).power:0;const pLose=clampv(0.12-b.mood*0.8-0.05*ally+(slates.length&&!slates.includes(b.fac)?0.08:0),0.04,0.8);if(hallRnd(H)<pLose){const g=worst(M,H,b);H.board[i]=newMember(M,H,b.i,b.seat,g);H.board[i].newT=t;H.board[i].owners=b.owners;H.board[i].fac=typeof facWinner==='function'&&H.fac?facWinner(M,H,H.board[i],slates):b.fac;challengerTie(H,H.board[i],g);lost.push(b.name+' ('+b.seat+') lost to '+H.board[i].name+', who ran on '+H.board[i].focus+(H.board[i].bg?' ('+H.board[i].bg+')':''));}}
  hallNote(H,t,'City election: '+(lost.length?lost.join('; ')+'.':'every councillor kept their seat.'),lost.length>2?'warn':'info');
  H.elections=(H.elections||0)+1;
  if(H.role.who==='mayor'&&!H.noMayorVote&&M.t-H.t0>=18&&(H.term===2||H.elections%2===0)){/* a new mayor isn't on the ballot in the first weeks */const c=H.rival;const str=c?0.5+0.3*c.str:0.4;const v=clampv(H.approval+0.08+(0.5-str)*0.3+(hallRnd(H)-0.5)*0.08+(H.era==='boston'&&typeof bosElectShift==='function'?bosElectShift(H):0),0,1);// incumbents start ahead
    if(v<0.5){H.over={t,why:'You lost the mayoral election to '+(c?c.name+' ('+c.focus+')':'a challenger')+' with '+Math.round(v*100)+'% of the vote.'};hallNote(H,t,H.over.why,'bad');}else hallNote(H,t,'Re-elected mayor with '+Math.round(v*100)+'% of the vote'+(c?' over '+c.name:'')+'.','good');H.rival=null;}}
// a year before a mayoral election, a rival steps forward from the council, running on the city's worst grievance
function hallRival(M,H,t){if(H.role.who!=='mayor'||H.rival)return;const b=H.board.slice().sort((a,c)=>a.mood-c.mood)[0];if(!b)return;const k=worst(M,H,b);
  H.rival={name:b.name,seat:b.seat,focus:(FOCUS.find(x=>x[0]===k)||FOCUS[0])[1],str:clampv(0.5-H.approval+0.3,0,1)};
  hallNote(H,t,'Councillor '+b.name+' ('+b.seat+') is running against you for mayor next year, on '+H.rival.focus+'.','warn');}
function hallTownElection(M,H,t){const n=Math.max(1,Math.round(H.board.length/3)),order=H.board.map((b,i)=>i).sort((a,b)=>((a+H.year)%H.board.length)-((b+H.year)%H.board.length)).slice(0,n);const lost=[];
  for(const i of order){const b=H.board[i];const pLose=clampv(0.12-b.mood*0.8,0.04,0.8);if(hallRnd(H)<pLose){const g=worst(M,H,b);H.board[i]=newMember(M,H,b.i,b.seat,g);challengerTie(H,H.board[i],g);lost.push(b.name+' lost to '+H.board[i].name+' ('+H.board[i].focus+')');}}
  hallNote(H,t,'Annual town election: '+(lost.length?lost.join('; ')+'.':'the select board members up this year were re-elected.'),lost.length?'warn':'info');}
function challengerTie(H,b,g){if(!H.orgs||typeof applyTie!=='function')return;const by={env:'env',housing:hallRnd(H)<0.5?'housing':'services',tax:'biz',jobs:'industry',schools:'unions',safety:'unions',roads:'biz'};const role=by[g];
  const o=H.orgs.find(x=>orgDef(H,x.id).role===role)||H.orgs.find(x=>orgDef(H,x.id).role==='biz');if(o&&hallRnd(H)<0.7){b.tie=o.id;applyTie(H,b);}}
function worst(M,H,b){const d=hallDistrict(M,H,b.i,b.seat);const s={};for(const k of MOOD_K)s[k]=0;for(const h of d){const p=moodParts(M,H,h);for(const k of MOOD_K)s[k]+=p[k];}return MOOD_K.slice().sort((a,c)=>s[a]-s[c])[0];}
// a councillor speaks up about what their district is feeling
function hallIssue(M,H,t){const b=H.board.slice().sort((a,c)=>a.mood-c.mood)[0];if(!b||b.mood>0)return;const k=worst(M,H,b);
  const say={tax:'says property tax bills are driving out longtime homeowners',schools:'says the schools are short of teachers',safety:'wants more police and fire coverage',roads:'is fielding complaints about potholes and broken sidewalks',housing:'says rents are pushing families out',jobs:'says people in the district can’t find work'}[k];
  hallNote(H,t,'Councillor '+b.name+' ('+b.seat+') '+say+'.','warn');}

// a summary for the page and for tests
function hallSummary(M){const H=M.hall;if(!H)return null;return{approval:H.approval,conf:H.conf,reserves:H.reserves,levy:H.rev.levy,limit:H.limit,q:H.q,over:H.over,year:H.year,pending:!!H.pending};}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{hallStart,hallMonth,hallSubmit,hallBase,hallProject,hallWhip,hallAsk,govDescribe,hallSummary,hallAuto,moodParts});

// one line for the log after a scene: spoken replies are quoted, decisions are named
function recapLine(who,l){const W=String(who||'').replace(/^./,c=>c.toUpperCase());if(/^“/.test(l))return W+': you said, '+l+(/[.!?]”$/.test(l)?'':'');return W+' asked. You chose: '+l.replace(/[.]$/,'')+'.';}
// where a scene happens, from who is in it (a scene can name its own place with where:)
function sceneWhere(s,who,dflt){if(s&&s.where)return s.where;const w=String(who||'').toLowerCase();
  if(/public comment|council meeting/.test(w))return'Public comment';if(/crowd outside|on the steps/.test(w))return'Outside City Hall';
  if(/calling|6 a\.m\./.test(w))return'A phone call';if(/ledger|gazette|news service|reporter/.test(w))return'An interview';
  if(/moderator|forum/.test(w))return'Candidates’ forum';if(/hallway/.test(w))return'A State House hallway';if(/office hours|at your district office/.test(w))return'District office hours';
  if(/campaign manager|field director|ballot committee|volunteer/.test(w))return'Campaign headquarters';if(/chief of staff/.test(w)&&dflt)return dflt;return dflt;}
