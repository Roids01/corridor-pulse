// ===== The Corner Office: govern Massachusetts =====
// You are the governor, on the statewide map. You file a budget each January; the House and Senate rewrite it by July;
// you veto lines and they override. Revenue follows the simulated economy and a forecast that can be wrong. You appoint,
// you sign or veto bills, you face the voters every four years. What you decide reaches every one of the 351 towns:
// school aid, local aid, the MBTA, the income tax, housing law. Real figures are FY2026 (sources in the README); where a
// line is estimated it says so. The people who talk to you are invented.

// FY2026, in billions. real: the signed budget and the consensus revenue agreement; est: our split of the published totals
const ST_SPEND=[
  {k:'masshealth',name:'MassHealth',v:22.0,g:0.045,real:false,note:'health coverage for about one in three residents; Washington reimburses roughly half (est.)',floor:0.97},
  {k:'ch70',name:'Chapter 70 school aid',v:7.362,g:0.03,real:true,note:'aid to every school district by formula; $150 per student minimum (real)',floor:0.995},
  {k:'localaid',name:'Local aid to cities and towns',v:1.363,g:0.02,real:true,note:'unrestricted general government aid, $1.363 billion on the FY2027 cherry sheets (real); cities and towns also pay $203 million back in MBTA assessments'},
  {k:'humansvc',name:'Human services and shelter',v:9.0,g:0.03,real:false,note:'children and families, disability, mental health, elders, emergency shelter ($276 million, real)'},
  {k:'transport',name:'Transportation and the MBTA',v:2.5,g:0.025,real:false,note:'MassDOT, Chapter 90, regional transit, and $470 million of surtax money for the MBTA (real)'},
  {k:'highered',name:'Higher education',v:1.64,g:0.02,real:true,note:'UMass, state universities, community colleges; free community college $120 million (real)'},
  {k:'housing',name:'Housing',v:1.0,g:0.025,real:false,note:'rental vouchers ($253 million, real), housing authorities, homelessness prevention'},
  {k:'safety',name:'Public safety and courts',v:3.3,g:0.02,real:false,note:'state police, corrections, the trial court, district attorneys (est.)'},
  {k:'pensions',name:'Pensions and debt service',v:7.9,g:0.035,real:false,fixed:true,note:'the pension schedule (up $432 million this year, real) and debt payments: not negotiable'},
  {k:'other',name:'Everything else',v:4.837,g:0.015,real:false,note:'environment, labor, economic development, administration, the Legislature itself (est.)'}];
const ST_REV=[
  {k:'income',name:'Income tax',v:21.6,real:false,note:'5% on most income (est. share of the $41.2 billion baseline)'},
  {k:'surtax',name:'Fair Share surtax',v:2.4,real:true,note:'4% on income over about $1 million, for education and transportation (real)'},
  {k:'sales',name:'Sales tax',v:9.6,real:false,note:'6.25% (est.)'},
  {k:'corp',name:'Corporate and business taxes',v:5.3,real:false,note:'volatile (est.)'},
  {k:'othertax',name:'Other taxes',v:4.7,real:false,note:'motor fuels, estate, rooms, meals, cannabis, lottery (est.)'},
  {k:'federal',name:'Federal reimbursements and other',v:17.3,real:false,note:'mostly Medicaid matching funds; set in Washington (est.)'}];
const ST_REAL={total:60.9,rainy:8.165,consensus:43.614,baseline:41.214,surtax:2.4,capgains:2.327,capTransfer:0.666,house:{d:132,r:25,u:1},senate:{d:35,r:5}};
// the Legislature's leaders: what each chamber tends to want (invented people; real institutional tendencies)
const CHAMBERS={house:{name:'the House',leader:'Speaker Ruth Caldeira',seats:160,d:132,likes:{localaid:1.2,ch70:1,safety:0.6,other:0.5},dislikes:{incomeUp:1.5,surtaxUp:0.6},note:'local aid, schools, no broad-based tax increase'},
  senate:{name:'the Senate',leader:'Senate President Marcus Oyelaran',seats:40,d:35,likes:{humansvc:1.2,housing:1.2,highered:0.8,masshealth:0.6},dislikes:{incomeUp:0.9,cutsHuman:1.5},note:'human services, housing, higher education'}};
const GCAST={anf:'Secretary Priya Natarajan, Administration and Finance',gm:'Elena Marsh, General Manager of the MBTA',dcf:'Commissioner Dale Okafor, Children and Families',rep:'Sam Pickett of the State House News Service',mayor:'The mayor of Boston',edu:'Secretary Grace Whitaker, Education',chelsea:'Chelsea’s city manager',doctor:'Dr. Helen Oduya, Secretary of Health and Human Services'};
const stRnd=G=>hallRnd(G);
const fmtB=v=>Math.abs(v)>=1?'$'+v.toFixed(v<10?2:1)+' billion':'$'+Math.round(v*1000)+' million';
const GMON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function govDate(G,t){const mo=(t-1)%12,y=G.year0+Math.floor((t-1)/12)-Math.floor((G.t0-1)/12);return GMON[mo]+' '+y;}

// ---- start ----
function govStart(M,opts){opts=opts||{};if(!M.zones||M.net!=='ma')return null;
  const G={t0:M.t,year0:opts.year||2027,seed:(M.seed^0x60ff)>>>0,inbox:[],paper:[],hist:[],log:[],flags:{},seen:[],events:[],lastEvent:M.t,pending:null,over:null,honey:12,buzz:0,
    spend:{},need:{},rev:{},rainy:ST_REAL.rainy,tax:{income:5.0,surtax:4.0,sales:6.25},leg:{house:{trust:0.55,leader:CHAMBERS.house.leader},senate:{trust:0.55,leader:CHAMBERS.senate.leader}},
    bills:[],approval:0.5,aidG:0.04,fund:1,policy:{},term:48,uninsured:0.03,cpi0:M.cpi,W0:0,ctrl:{masshealth:1,ch70:1,localaid:1,humansvc:1,transport:1,highered:1,housing:1,safety:1,other:1}};
  for(const s of ST_SPEND){G.spend[s.k]=s.v;G.need[s.k]=s.v;}for(const r of ST_REV)G.rev[r.k]=r.v;G.rev0=Object.assign({},G.rev);G.spend0=Object.assign({},G.spend);
  G.W=G.W0=hallWage(M);G.unemp0=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:4;G.rent0=avgRent(M);
  G.scen=opts.scenario||null;M.gov2=G;govMood(M,G);G.approval0=G.approval;
  govNote(G,M.t,'You took the oath as Governor of Massachusetts in '+govDate(G,M.t)+'. The House is '+ST_REAL.house.d+'–'+ST_REAL.house.r+' and the Senate '+ST_REAL.senate.d+'–'+ST_REAL.senate.r+': your party, or not, the Legislature can override any veto. Your first budget is due in January.','good');
  gpaper(G,M.t,'A new governor takes office','The House '+ST_REAL.house.d+'–'+ST_REAL.house.r+', the Senate '+ST_REAL.senate.d+'–'+ST_REAL.senate.r);
  if(G.scen&&typeof govScenario==='function')govScenario(M,G,G.scen);
  G.pending={kind:'intro',t:M.t};return G;}
function avgRent(M){let s=0,n=0;for(const z of M.zones){s+=z.rentU*z.n0;n+=z.n0;}return n?s/n:1;}
function govNote(G,t,txt,kind){G.inbox.unshift({t,txt,kind:kind||'info'});if(G.inbox.length>40)G.inbox.length=40;}
function gpaper(G,t,head,sub){if(G.paper.some(p=>p.t===t))return;G.paper.unshift({t,head,sub:sub||''});if(G.paper.length>24)G.paper.length=24;}
const gTot=G=>ST_SPEND.reduce((s,x)=>s+G.spend[x.k],0);
const gRev=G=>ST_REV.reduce((s,x)=>s+G.rev[x.k],0);

// ---- the public ----
function govMoodParts(M,G,h){const W=G.W||1;const tax=-(G.tax.income-5)*0.12*(h.skill>1.3?1.6:1)+(G.tax.surtax>4&&h.skill>3?-0.2:0);
  const jobs=h.emp===null&&!h.ret?-0.35:0;const u=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:4;const econ=-(u-Math.max(G.unemp0,4.5))*0.05;// judged against a normal year (about 4.5% in Massachusetts), not a lucky first month
  const rent=h.renter?-clampv(avgRent(M)/W/(G.rent0/G.W0)-1,-0.3,0.5)*0.8:0;
  const transit=h.rides&&M.crowd?-(Math.max(...Object.values(M.crowd).concat([1]))-1)*0.08-(G.fund<1?(1-G.fund)*0.6:0):0;
  const z=M.zones[h.zone];const svc=((z.svc||1)-1)*0.3+((z.school||50)-(z.school0||50))/40;
  const health=-(G.uninsured-0.03)*2.5*(h.skill<0.9?1.5:0.7);
  return{tax,jobs,econ,rent,transit,svc,health};}
// how the state feels with nothing changed: set so a steady governor sits near half approval
const GMOOD0=-0.04;
function govMood(M,G){let w=0,yes=0;const reg={gb:[0,0],rest:[0,0]};
  for(const h of M.hh){const p=govMoodParts(M,G,h);let s=0;for(const k in p)s+=clampv(p[k],-0.5,0.5);const m=lean(h)+GMOOD0+(G.honey>0?0.1:0)+(G.buzz||0)+squash(s);const wt=(h.renter?0.8:1.3)*((h.age||40)>55?1.3:1);
    w+=wt;const a=approve(m);yes+=wt*a;const z=M.zones[h.zone];const r=z.cat&&z.cat!=='outside'?reg.gb:reg.rest;r[0]+=wt;r[1]+=wt*a;}
  G.approval=w?yes/w:0.5;G.regions={gb:reg.gb[0]?reg.gb[1]/reg.gb[0]:0.5,rest:reg.rest[0]?reg.rest[1]/reg.rest[0]:0.5};}

// ---- revenue follows the economy ----
function govRevenue(M,G){const W=hallWage(M),gW=W/G.W0,cpi=M.cpi/G.cpi0;const lf=laborForce(M),emp=M.hh.filter(h=>h.emp!==null).length/lf,emp0=1-G.unemp0/100,eRatio=emp/emp0;
  const inc=G.rev0.income*gW*eRatio*(G.tax.income/5);const sur=G.rev0.surtax*gW*(G.tax.surtax/4)*(1+0.6*(G.capGain||0));const sales=G.rev0.sales*cpi*eRatio*(G.tax.sales/6.25);
  const corp=G.rev0.corp*(1+0.5*((M.hist.gdp&&M.hist.gdp.length>12?M.hist.gdp[M.hist.gdp.length-1]/M.hist.gdp[M.hist.gdp.length-13]-1:0.02)))*(1+(G.corpSwing||0));
  return{income:inc,surtax:sur,sales,corp,othertax:G.rev0.othertax*cpi,federal:G.rev0.federal*(0.4+0.6*(G.spend.masshealth/G.spend0.masshealth))*(G.fedCut||1)};}

// ---- the budget: January proposal, the Legislature's rewrite, July signing ----
function govBase(G){const p={d:{},tax:Object.assign({},G.tax),draw:0,vetoes:[]};for(const s of ST_SPEND)p.d[s.k]=+(s.g*100).toFixed(1);return p;}
function govProject(M,G,p){const spend={};let tot=0;for(const s of ST_SPEND){spend[s.k]=G.spend[s.k]*(1+(p.d[s.k]||0)/100);tot+=spend[s.k];}
  const r=govRevenue(M,Object.assign({},G,{tax:p.tax,spend:spend}));const fc=G.forecast||1;const rev={};let rt=0;for(const k in r){rev[k]=r[k]*(k==='federal'?1:fc);rt+=rev[k];}
  const draw=Math.min(p.draw||0,G.rainy);const gap=tot-rt-draw;const floors=ST_SPEND.filter(s=>s.floor&&spend[s.k]<G.need[s.k]*s.floor);
  return{spend,tot,rev,rt,draw,gap,floors};}
// each chamber scores a proposal by its own tastes, then rewrites the lines it cares about
function chamberView(M,G,ch,p,pr){const C=CHAMBERS[ch],L=G.leg[ch];let s=(L.trust-0.5)*0.8+(G.approval-0.5)*0.6;
  for(const k in C.likes)s+=C.likes[k]*(((p.d[k]||0)-ST_SPEND.find(x=>x.k===k).g*100)/100)*3;
  if(p.tax.income>G.tax.income)s-=C.dislikes.incomeUp*(p.tax.income-G.tax.income)*0.8;if(p.tax.surtax>G.tax.surtax&&C.dislikes.surtaxUp)s-=C.dislikes.surtaxUp*0.3;
  if(ch==='senate'&&((p.d.humansvc||0)<2||(p.d.masshealth||0)<3))s-=C.dislikes.cutsHuman*0.3;
  if(p.draw>0.5)s-=0.2*(p.draw-0.5);if(pr.gap>0.05)s-=1;return s;}
function legislate(M,G,p){const pr=govProject(M,G,p);const out=JSON.parse(JSON.stringify(p));const log=[];
  for(const ch of ['house','senate']){const C=CHAMBERS[ch];const v=chamberView(M,G,ch,p,pr);const changes=[];
    for(const k in C.likes){const want=ST_SPEND.find(x=>x.k===k).g*100+C.likes[k]*1.5;if((out.d[k]||0)<want){out.d[k]=+((out.d[k]*0.4+want*0.6)).toFixed(1);changes.push(ST_SPEND.find(x=>x.k===k).name.toLowerCase());}}
    if(p.tax.income>G.tax.income&&v<0){out.tax.income=G.tax.income;changes.push('your income-tax increase (struck)');}
    if(p.tax.income<G.tax.income&&v<0.2){out.tax.income=G.tax.income;changes.push('your income-tax cut (struck)');}
    log.push(C.name+' ('+C.leader+') '+(changes.length?'rewrote '+changes.join(', '):'kept your numbers')+'.');}
  // conference: it has to balance; the Legislature trims 'everything else' and uses the rainy day fund before it cuts its own priorities
  let pr2=govProject(M,G,out);let n=0;const draw0=out.draw;
  if(pr2.gap>0.02){const fromFund=Math.min(pr2.gap*0.5,Math.max(0,G.rainy*0.25-out.draw));out.draw=+(out.draw+fromFund).toFixed(2);pr2=govProject(M,G,out);}
  while(pr2.gap>0.02&&n<30){const pool=ST_SPEND.filter(s=>!s.fixed);const wt=s=>1/(1+2*((CHAMBERS.house.likes[s.k]||0)+(CHAMBERS.senate.likes[s.k]||0)));const base=pool.reduce((s,x)=>s+pr2.spend[x.k]*wt(x),0);for(const s of pool)out.d[s.k]=+(out.d[s.k]-Math.min(2,pr2.gap/base*100*1.05*wt(s))).toFixed(2);pr2=govProject(M,G,out);n++;}
  if(out.draw>draw0||n)log.push('The conference committee '+(out.draw>draw0?'drew '+fmtB(out.draw-draw0)+' from the rainy day fund'+(n?' and ':''):'')+(n?'trimmed every line to balance':'')+'.');
  return{p:out,pr:pr2,log};}
// the governor signs, with line-item vetoes; the Legislature overrides what its leaders care about (two-thirds is easy with 132 of 160)
function govSign(M,G,bill,vetoes){const p=JSON.parse(JSON.stringify(bill.p));const log=[];let saved=0;
  for(const k of vetoes||[]){const s=ST_SPEND.find(x=>x.k===k);if(!s||s.fixed)continue;const cut=Math.max(0,(p.d[k]||0)-s.g*100);if(cut<=0)continue;
    const cares=(CHAMBERS.house.likes[k]||0)+(CHAMBERS.senate.likes[k]||0);const pOver=clampv(0.35+cares*0.3-(G.approval-0.5)*0.6+(typeof polGovOver==='function'?polGovOver(G):0),0.1,0.95);
    if(stRnd(G)<pOver){log.push('Veto of '+s.name.toLowerCase()+' overridden, '+Math.round(108+stRnd(G)*30)+' to '+Math.round(20+stRnd(G)*20)+' in the House.');G.leg.house.trust-=0.03;}
    else{p.d[k]=s.g*100;saved+=G.spend[k]*cut/100;log.push('Veto of '+s.name.toLowerCase()+' sustained: '+fmtB(G.spend[k]*cut/100)+' saved.');}}
  const pr=govProject(M,G,p);G.adopted={p,pr,t:M.t};G.pending=null;G.lastBudget={log:bill.log.concat(log),t:M.t,pr};
  govNote(G,M.t,'The FY'+(G.year0+Math.floor((M.t-G.t0)/12)+1)+' budget is law: '+fmtB(pr.tot)+'. '+bill.log.concat(log).join(' '),'good');gpaper(G,M.t,'Governor signs '+fmtB(pr.tot)+' budget'+(vetoes&&vetoes.length?' with '+vetoes.length+' vetoes':''),bill.log[0]);
  G.log.push({tax:p.tax.income,draw:p.draw,spend:ST_SPEND.reduce((s,x)=>s+(p.d[x.k]||0),0)/ST_SPEND.length,vetoes:(vetoes||[]).length,human:(p.d.humansvc||0)+(p.d.masshealth||0),aid:(p.d.ch70||0)+(p.d.localaid||0),transit:p.d.transport||0});return{ok:true,log};}
// July 1: the year begins; revenue is realized; what you funded reaches the economy
function govNewYear(M,G,t){G.yr=(G.yr||0)+1;const a=G.adopted;
  // costs grow with the economy's own inflation, plus each line's real growth (the rates assume about 2.5% inflation)
  const cpiY=G.cpiY||G.cpi0;const adj=clampv(M.cpi/cpiY-1-0.025,-0.03,0.03);G.cpiY=M.cpi;const r=govRevenue(M,G);let rt=0;for(const k in r){G.rev[k]=r[k];rt+=r[k];}
  if(a){for(const s of ST_SPEND){G.spend[s.k]=a.pr.spend[s.k];G.need[s.k]=G.need[s.k]*(1+s.g+adj);}G.tax=Object.assign({},a.p.tax);G.rainy-=a.pr.draw;
    const miss=rt-a.pr.rt;G.lastMiss=miss;if(Math.abs(miss)>0.15)govNote(G,t,'Revenue came in '+fmtB(Math.abs(miss))+(miss>0?' above':' below')+' the forecast the budget was built on.'+(miss<-0.4?' You have 9C powers to cut spending mid-year.':''),miss>0?'good':'warn');
    if(miss<-0.4)G.flags.shortfall=miss;}
  else{for(const s of ST_SPEND){G.spend[s.k]*=1+s.g+adj;G.need[s.k]*=1+s.g+adj;}}
  // capital gains above the threshold go to the rainy day fund; interest accrues
  const cg=ST_REAL.capgains*(1+(G.capGain||0));const dep=Math.max(0,cg-1.6)*0.9;G.rainy=G.rainy*1.03+dep*0.5;if(dep>0.2)govNote(G,t,'Capital gains above the threshold sent '+fmtB(dep*0.5)+' to the rainy day fund, now '+fmtB(G.rainy)+'.','info');
  G.capGain=(stRnd(G)-0.5)*0.4;G.corpSwing=(stRnd(G)-0.5)*0.16;G.forecast=1+(stRnd(G)-0.5)*0.03;
  govMoneyEffects(M,G);
  G.adopted=null;G.flags.shortfall=0;}
// what the money does: each line's spending against what it needs sets coverage, MBTA service, school and local aid,
// college enrollment and eviction help. Rows are [owner, key, low, high, value from the spending ratios].
const GOV_FX=[['G','aidG',-0.02,0.12,r=>0.04+(r('ch70')-1)*2],['G','fund',0.6,1.3,r=>1+(r('transport')-1)*2],
  ['G','uninsured',0.02,0.15,r=>0.03+(1-r('masshealth'))*0.5],['M','enrollMult',0.8,1.2,r=>1+(r('highered')-1)*1.5],
  ['M','stateAid',0.8,1.25,r=>1+(r('localaid')-1)*1.2+(r('ch70')-1)*0.8],['M','evictHelpAll',0.5,1.3,r=>1-(r('housing')-1)*2-(r('humansvc')-1)]];
function govMoneyFx(G){const r=k=>G.spend[k]/G.need[k];const fx={};for(const[,k,lo,hi,f]of GOV_FX)fx[k]=clampv(f(r),lo,hi);return fx;}
// In July (no prev) the effects are set outright. Mid-year (prev = govMoneyFx from before a spending change) each effect
// moves only by what the change moved it, so an event that already nudged coverage or MBTA funding keeps its nudge,
// and effects of lines that didn't change (school and local aid under 9C) are left exactly as they are.
function govMoneyEffects(M,G,prev){const fx=govMoneyFx(G);G.ctrl=G.ctrl||{};for(const s of ST_SPEND)G.ctrl[s.k]=G.spend[s.k]/G.need[s.k];
  for(const[o,k,lo,hi]of GOV_FX){const X=o==='G'?G:M;if(!prev)X[k]=fx[k];else if(fx[k]!==prev[k]){const cur=X[k]===undefined?prev[k]:X[k];X[k]=clampv(cur+fx[k]-prev[k],lo,hi);}}
  if(M.transit){M.transit.fund=G.fund;M.transit.forceTT=true;}return fx;}

// ---- bills: your agenda, through a Legislature with its own ----
const BILLS=[
  {id:'housing',txt:'Housing production act: zoning for apartments near every transit stop',why:'The 2021 MBTA Communities law required multifamily zoning in 177 towns; this goes further. Towns and their legislators push back.',p:0.5,fx:(M,G,P)=>{P.mbta3a=true;},who:{house:-0.2,senate:0.3}},
  {id:'rentcap',txt:'Local-option rent stabilization',why:'Repeals the 1994 statewide ban for cities that opt in. Boston and Somerville have asked for years; the real-estate lobby and the House leadership have said no.',p:0.2,fx:(M,G,P)=>{for(const z of M.zones)if(z.cat==='rapid')z.rentcap=true;G.flags.rentcap=1;},who:{house:-0.5,senate:0.1}},
  {id:'freebus',txt:'Fare-free buses statewide, paid from the surtax',why:'Boston made three routes free in 2022; the MBTA says systemwide free buses would cost about $100 million a year.',p:0.45,fx:(M,G,P)=>{P.freeFares=true;G.spend.transport+=0.1;},who:{house:-0.1,senate:0.2}},
  {id:'training',txt:'Workforce training for the long-term unemployed',why:'Six-month programs through the community colleges and MassHire.',p:0.7,fx:(M,G,P)=>{P.training=true;G.spend.other+=0.05;},who:{house:0.2,senate:0.2}},
  {id:'childcare',txt:'Childcare affordability: cap costs at 7% of income',why:'Builds on the C3 grants ($360 million in FY26). Expensive; popular.',p:0.45,fx:(M,G,P)=>{P.childcare=true;G.spend.humansvc+=0.6;},who:{house:0,senate:0.3}},
  {id:'nurses',txt:'Nursing workforce act: tuition, faculty and clinical places',why:'Hospitals report thousands of open nursing posts; the state can fund seats and loan forgiveness.',p:0.7,fx:(M,G,P)=>{P.nursing=true;G.spend.highered+=0.08;},who:{house:0.2,senate:0.2}},
  {id:'taxcut',txt:'Income-tax cut: 5% to 4.5%',why:'About $2.2 billion a year less revenue. Voters passed a cut to 5% by ballot in 2000; the Legislature took 20 years to get there.',p:0.35,fx:(M,G,P)=>{G.tax.income=4.5;},who:{house:-0.3,senate:-0.6}},
  {id:'cordon',txt:'Enable congestion pricing in Boston’s core',why:'A charge to drive into downtown, as in London and New York. Needs state law; suburbs and the House hate it.',p:0.25,fx:(M,G,P)=>{P.cordon=true;},who:{house:-0.6,senate:0}},
  {id:'seawall',txt:'Coastal resilience bond: seawalls and flood barriers',why:'Boston Harbor barriers are estimated in the billions. A bond spreads it over decades.',p:0.6,fx:(M,G,P)=>{P.seawall=true;G.spend.pensions+=0.12;},who:{house:0.1,senate:0.2}},
  {id:'remote',txt:'Tax incentive for employers that keep offices open four days a week',why:'Downtown Boston’s office vacancy hurts property tax and the MBTA. Economists doubt incentives work.',p:0.4,fx:(M,G,P)=>{P.remote=false;G.spend.other+=0.1;},who:{house:0.2,senate:-0.1}},
  {id:'eitc',txt:'Raise the state earned income credit from 40% to 60% of the federal credit',why:'Massachusetts raised its credit to 40% of the federal one in 2023. A bigger credit sends more to low-paid working families, most of all parents, at tax time.',p:0.55,fx:(M,G,P)=>{P.eitc=true;G.spend.humansvc+=0.2;},who:{house:0.2,senate:0.4}},
  {id:'snap',txt:'SNAP outreach: enroll the eligible families who aren’t getting food aid',why:'Many people who qualify for SNAP never sign up. Outreach through schools, health centers and MassHealth closes part of that gap; the federal government pays the benefits, the state pays to find people.',p:0.65,fx:(M,G,P)=>{P.snap=true;G.spend.humansvc+=0.03;},who:{house:0.2,senate:0.4}},
  {id:'vouchers',txt:'Expand state rental vouchers (MRVP) for families paying over half their income in rent',why:'The Massachusetts Rental Voucher Program caps rent at about 30% of income. Waiting lists run for years; more vouchers cost the state every year they last.',p:0.45,fx:(M,G,P)=>{P.vouchers=true;G.spend.housing+=0.15;},who:{house:0,senate:0.3}},
  {id:'counsel',txt:'Right to counsel in eviction cases, and rental relief',why:'Pilots in Boston cut evictions sharply; statewide it costs tens of millions.',p:0.55,fx:(M,G,P)=>{P.counsel=true;G.spend.housing+=0.05;},who:{house:0,senate:0.3}}];
function govFile(M,G,id){const b=BILLS.find(x=>x.id===id);if(!b||G.bills.some(x=>x.id===id&&x.status==='pending'))return;G.bills.push({id,status:'pending',due:M.t+4+Math.floor(stRnd(G)*5),t:M.t});
  govNote(G,M.t,'You filed: '+b.txt+'. The committees will take months.','info');}
function govBillVote(M,G,bl,P){const b=BILLS.find(x=>x.id===bl.id);let p=b.p+(G.approval-0.5)*0.5+(typeof polGovBill==='function'?polGovBill(G,bl.id):0)+(G.flags&&G.flags.push?0.05:0);for(const ch of ['house','senate'])p+=(G.leg[ch].trust-0.5)*0.4+(b.who[ch]||0)*0.3;
  const yes=stRnd(G)<clampv(p,0.03,0.97);bl.status=yes?'passed':'failed';if(yes){b.fx(M,G,P);G.policy[b.id]=true;if(typeof polGovBillDone==='function')polGovBillDone(M,G,b.id);}
  govNote(G,M.t,(yes?'Passed and signed: ':'Died in committee: ')+b.txt+(yes?'':'. The '+(b.who.house<b.who.senate?'House':'Senate')+' leadership never brought it to a vote.'),yes?'good':'warn');gpaper(G,M.t,(yes?'Legislature passes ':'Legislature shelves ')+b.txt.split(':')[0].toLowerCase(),'');}

// ---- 9C: mid-year cuts when revenue falls short (the governor's unilateral power) ----
function gov9C(M,G,amt){const cut=Math.min(amt,0.03*gTot(G));const pool=ST_SPEND.filter(s=>!s.fixed&&s.k!=='ch70'&&s.k!=='localaid');const tot=pool.reduce((s,x)=>s+G.spend[x.k],0);
  const prev=govMoneyFx(G);for(const s of pool)G.spend[s.k]-=cut*G.spend[s.k]/tot;G.flags.shortfall=0;
  // the cuts reach coverage, the MBTA, colleges and eviction help now, not next July
  govMoneyEffects(M,G,prev);G.buzz-=0.04;G.leg.senate.trust-=0.04;
  govNote(G,M.t,'You used your 9C powers to cut '+fmtB(cut)+' mid-year across executive agencies, as governors did in January 2024 ($375 million). Local and school aid were spared; the Senate is unhappy.','warn');gpaper(G,M.t,'Governor orders '+fmtB(cut)+' in mid-year cuts','Revenue below forecast');}
// covering a shortfall from the rainy day fund: the on-screen choice, and what happens if the 9C decision waits too long
function govCoverShortfall(M,G,amt,late){G.rainy=Math.max(0,G.rainy-amt);G.flags.shortfall=0;
  govNote(G,M.t,(late?'You didn’t decide on 9C cuts in time, so the shortfall was covered from the rainy day fund: ':'You covered the shortfall from the rainy day fund: ')+fmtB(amt)+'.','warn');}

// ---- events ----
// FTA slow zones: a line with no status runs normally (1), as in transitGraph. Lines already shut or slowed by something else are left alone.
function ftaSlow(M,lines,months){const tr=M.transit;for(const l of lines){const s=tr.status[l]===undefined?1:tr.status[l];if(s===1){tr.status[l]=1.3;tr.out[l]=months;}}tr.forceTT=true;}
const GEVENTS=[
  {id:'winter',when:(M,G,mo)=>mo===0||mo===1,title:'The winter the T stopped',txt:()=>'Storm after storm, as in 2015, when 110 inches of snow shut the MBTA down for days and the Red Line ran a handful of trains an hour. The MBTA is yours: the governor appoints its board.',
    ch:[{l:'Emergency money for snow equipment and repairs, and a control board to run the T',n:'What Governor Baker did in 2015; costs; riders notice',fx:(M,G)=>{G.spend.transport+=0.3;G.fund=Math.max(G.fund,1.05);M.transit.fund=G.fund;M.transit.forceTT=true;G.buzz+=0.03;G.flags.fmcb=1;}},
      {l:'Let the MBTA manage with what it has',n:'Weeks of disruption',fx:(M,G)=>{applyShock(M,'orange');G.buzz-=0.08;}}]},
  {id:'fta',when:(M,G)=>M.transit&&!G.flags.fta,title:'Federal safety directives for the MBTA',txt:()=>'The Federal Transit Administration, after a death and a string of derailments as in 2022, orders the MBTA to fix track, staffing and dispatching now. Slow zones spread across the subway.',
    ch:[{l:'Fund the fixes and hire a thousand workers',n:'Expensive; the T gets better in two years',fx:(M,G)=>{G.flags.fta=1;G.spend.transport+=0.25;G.later=G.later||[];G.later.push({t:M.t+24,id:'tfixed'});ftaSlow(M,['Red','Orange','Blue'],18);}},
      {l:'Do the minimum the FTA requires',n:'Slow zones linger',fx:(M,G)=>{G.flags.fta=1;ftaSlow(M,['Red','Orange'],36);G.buzz-=0.04;}}]},
  {id:'shelter',when:(M,G)=>!G.flags.shelter,title:'The shelter system overflows',txt:()=>'Massachusetts has had a right-to-shelter law for homeless families since 1983. Arrivals have pushed the system past 7,500 families, as in late 2023, when it cost about $930 million a year and families slept at Logan Airport.',
    ch:[{l:'Cap the system and set a stay limit; fund it at about $900 million',n:'What happened in 2023–24; advocates and churches object; the House nods',fx:(M,G)=>{G.flags.shelter=1;G.spend.humansvc+=0.6;G.leg.house.trust+=0.03;G.buzz-=0.02;}},
      {l:'No cap; open more hotels and state buildings',n:'Costs more than a billion; keeps the promise',fx:(M,G)=>{G.flags.shelter=1;G.spend.humansvc+=1.0;G.leg.senate.trust+=0.04;G.leg.house.trust-=0.05;G.buzz-=0.03;}},
      {l:'Ask the Legislature to repeal right-to-shelter',n:'The Senate won’t; a bruising fight',fx:(M,G)=>{G.flags.shelter=1;G.leg.senate.trust-=0.12;G.buzz-=0.04;G.spend.humansvc+=0.4;}}]},
  {id:'hospital',when:(M,G)=>!G.flags.hospital,title:'A hospital system goes bankrupt',txt:()=>'A for-profit chain that owns several community hospitals files for bankruptcy, as Steward Health Care did in 2024, when Carney Hospital in Dorchester and Nashoba Valley closed. Thousands of jobs and the only emergency rooms for miles are at stake.',
    ch:[{l:'Pay to keep the hospitals open while buyers are found',n:'Hundreds of millions; most stay open',fx:(M,G)=>{G.flags.hospital=1;G.spend.masshealth+=0.4;G.buzz+=0.02;}},
      {l:'Let the market sort it out',n:'Two hospitals close; the nurses and the towns remember',fx:(M,G)=>{G.flags.hospital=1;govCloseHospitals(M,G);G.buzz-=0.06;}}]},
  {id:'fedcut',when:(M,G)=>!G.flags.fedcut&&(G.yr||0)>=1,title:'Washington cuts Medicaid matching funds',txt:()=>'A federal budget law shifts Medicaid costs to the states. For Massachusetts that means hundreds of millions a year less for MassHealth, and new paperwork that pushes people off coverage.',
    ch:[{l:'Backfill from state revenue',n:'Keeps coverage; squeezes everything else',fx:(M,G)=>{G.flags.fedcut=1;G.fedCut=0.96;G.spend.masshealth+=0.3;}},
      {l:'Tighten eligibility and let coverage fall',n:'Saves money; the uninsured rate rises',fx:(M,G)=>{G.flags.fedcut=1;G.fedCut=0.96;G.uninsured+=0.02;G.buzz-=0.03;}}]},
  {id:'ballot',when:(M,G,mo)=>mo===10&&(G.yr||0)>=1&&!G.flags.ballot,title:'A ballot question on your tax',txt:(M,G)=>'Voters will decide whether to cut the income tax to 4%. In 2000 they voted to cut it to 5%; the Legislature slow-walked it for twenty years. Polls are close.',
    ch:[{l:'Campaign against it',n:'If it passes anyway, you lose face',fx:(M,G)=>{G.flags.ballot=1;const yes=stRnd(G)<0.4-(G.approval-0.5)*0.4;if(yes){G.tax.income=4;G.buzz-=0.05;govNote(G,M.t,'The tax cut passed over your opposition. Revenue falls about $4 billion a year.','bad');}else govNote(G,M.t,'Voters rejected the tax cut.','good');}},
      {l:'Stay neutral',n:'Whatever happens is the voters’ doing',fx:(M,G)=>{G.flags.ballot=1;const yes=stRnd(G)<0.5;if(yes){G.tax.income=4;govNote(G,M.t,'Voters cut the income tax to 4%. Revenue falls about $4 billion a year.','warn');}else govNote(G,M.t,'Voters rejected the tax cut.','info');}}]},
  {id:'bridges',when:(M,G)=>!G.flags.bridges,title:'The Cape Cod bridges',txt:()=>'The Sagamore and Bourne bridges (1935) need replacing: about $4.5 billion. Washington has offered part; the state must find the rest.',
    ch:[{l:'Commit the state’s share now',n:'Debt service rises; the Cape is grateful',fx:(M,G)=>{G.flags.bridges=1;G.spend.pensions+=0.1;G.buzz+=0.02;}},
      {l:'Wait for a better federal offer',n:'Risky; the bridges age',fx:(M,G)=>{G.flags.bridges=1;G.buzz-=0.02;}}]},
  {id:'strike',when:(M,G)=>!G.flags.strike&&(G.yr||0)>=1,title:'Teachers strike in three cities',txt:()=>'Teacher strikes are illegal in Massachusetts, and they happen anyway (Newton, 2024: eleven days). Unions want the right to strike and more Chapter 70 money.',
    ch:[{l:'Back the unions’ right-to-strike bill',n:'Labor pleased; school committees furious',fx:(M,G)=>{G.flags.strike=1;G.buzz+=0.01;G.leg.house.trust-=0.03;}},
      {l:'Mediate and promise more aid next year',n:'Costs next year',fx:(M,G)=>{G.flags.strike=1;G.need.ch70*=1.02;}},
      {l:'Let the courts fine the unions',n:'The law is the law; teachers remember',fx:(M,G)=>{G.flags.strike=1;G.buzz-=0.03;}}]},
  {id:'surplus',when:(M,G,mo)=>mo>=7&&mo<=9&&G.lastMiss>0.3,title:'A revenue surplus',txt:(M,G)=>'The year closed '+fmtB(G.lastMiss)+' ahead of forecast. Under the 1986 tax-cap law (Chapter 62F), big surpluses must be returned to taxpayers, as $3 billion was in 2022.',
    ch:[{l:'Send the rebates, as the law requires',n:'Popular; nothing left for programs',fx:(M,G)=>{G.buzz+=0.05;}},
      {l:'Ask the Legislature to suspend 62F and spend it',n:'The House says no; the Senate is tempted',fx:(M,G)=>{if(stRnd(G)<0.3){G.rainy+=G.lastMiss*0.5;G.spend.other+=G.lastMiss*0.3;}else G.buzz-=0.04;}}]}];
function govEventPick(M,G,t){const mo=(t-1)%12;const ok=GEVENTS.filter(e=>!G.events.includes(e.id)&&e.when(M,G,mo));return ok.length?ok[Math.floor(stRnd(G)*ok.length)]:null;}
function govEventChoose(M,G,i){const P=G.pending;if(!P||P.kind!=='event')return;const e=GEVENTS.find(x=>x.id===P.id),c=e&&e.ch[i];if(!c)return;const ti=typeof e.title==='function'?e.title(M,G):e.title;c.fx(M,G);govNote(G,M.t,ti+': you chose “'+c.l.replace(/^“|”$/g,'').replace(/[.]$/,'')+'.”','info');gpaper(G,M.t,ti,'The Governor: '+c.l.toLowerCase());G.pending=null;}

// ---- people in the corner office ----
const GSCENES=[
  {id:'anf',at:0,who:()=>GCAST.anf,txt:(M,G)=>'“The consensus forecast is '+fmtB(ST_REAL.consensus)+' in tax revenue, up 2.2%. MassHealth alone will grow faster than that. Every January from here, the question is whose growth you cap.”',
    ch:[{l:'“Hold MassHealth to the forecast and find the savings there.”',n:'The Secretary of Health will be in your office next',fx:(M,G)=>{G.flags.plan='health';}},{l:'“Protect health and schools; squeeze everything else.”',n:'Agencies will howl',fx:(M,G)=>{G.flags.plan='protect';}},{l:'“Then we need new revenue. Start drafting.”',n:'The Speaker will hear of it today',fx:(M,G)=>{G.flags.plan='revenue';G.leg.house.trust-=0.03;}}]},
  {id:'speaker',at:1,who:()=>CHAMBERS.house.leader,txt:(M,G)=>'“Governor. My members go home to 160 districts that want their local aid and their school money. We’ll pass a budget. Whether it’s yours depends on whether you remember that.”',
    ch:[{l:'“Local aid grows with revenue. You have my word.”',n:'A promise the House will hold you to',fx:(M,G)=>{G.flags.aidPromise=1;G.leg.house.trust+=0.06;}},{l:'“Everything is on the table, including local aid.”',n:'Honest; cold',fx:(M,G)=>{G.leg.house.trust-=0.05;}}]},
  {id:'senpres',at:2,who:()=>CHAMBERS.senate.leader,txt:()=>'“The House will give you roads and local aid. The Senate wants to know what you’ll do for the people who can’t make rent, can’t find childcare, can’t get a bed at DMH. That’s where we start.”',
    ch:[{l:'“Housing first. I’ll file a production bill this spring.”',n:'The Senate is with you; the suburbs aren’t',fx:(M,G)=>{G.leg.senate.trust+=0.06;G.flags.housingPromise=1;}},{l:'“I can’t promise new programs in this budget.”',n:'A cool start',fx:(M,G)=>{G.leg.senate.trust-=0.04;}}]},
  {id:'chelsea',when:(M,G)=>G.yr>=1&&G.aidG<0.035&&!G.flags.chelseaCall,who:()=>GCAST.chelsea,txt:(M,G)=>'“Governor, Chelsea’s Chapter 70 grew less than our health insurance did. Our charter assessment went up $2.6 million. We’re drawing reserves to keep teachers. Every gateway city is in the same spot. We can’t raise taxes past 2½%; you can.”',
    ch:[{l:'“I’ll add gateway-city aid in the next budget.”',n:'A promise; the Speaker likes it too',fx:(M,G)=>{G.flags.chelseaCall=1;G.flags.gateway=1;G.leg.house.trust+=0.02;}},{l:'“Every city says that. The formula is the formula.”',n:'Mayors talk to each other',fx:(M,G)=>{G.flags.chelseaCall=1;G.buzz-=0.02;}}]},
  {id:'gm',when:(M,G)=>M.crowd&&Math.max(...Object.values(M.crowd).concat([1]))>1.6&&!G.flags.gmVisit,who:()=>GCAST.gm,txt:()=>'“Trains are leaving people on platforms every morning. I can run more service if I have the operators and the money for them. Or I can cut and watch ridership fall. Your call, Governor; it’s your board.”',
    ch:[{l:'“Fund the service. Find the operators.”',n:'Transport line rises; riders feel it in a year',fx:(M,G)=>{G.flags.gmVisit=1;G.spend.transport+=0.2;G.fund=Math.max(G.fund,1.08);M.transit.fund=G.fund;M.transit.forceTT=true;}},{l:'“Raise fares to cover it.”',n:'Riders pay; the Senate objects',fx:(M,G)=>{G.flags.gmVisit=1;G.leg.senate.trust-=0.03;G.buzz-=0.03;G.fund=Math.max(G.fund,1.04);M.transit.fund=G.fund;M.transit.forceTT=true;}},{l:'“Make do.”',n:'Crowding continues',fx:(M,G)=>{G.flags.gmVisit=1;G.buzz-=0.02;}}]},
  {id:'rep',when:(M,G)=>G.lastBudget&&M.t-G.lastBudget.t<=1&&!G.flags.rep1,who:()=>GCAST.rep,txt:(M,G)=>'“The budget is signed. The Legislature rewrote '+(G.lastBudget.log.filter(l=>/rewrote/.test(l)).length)+' of your priorities and overrode '+(G.lastBudget.log.filter(l=>/overridden/.test(l)).length)+' vetoes. Is this your budget or theirs?”',
    ch:[{l:'“It’s the Commonwealth’s. That’s how it should work.”',n:'Gracious',fx:(M,G)=>{G.flags.rep1=1;G.buzz+=0.01;}},{l:'“They spent money we don’t have. Watch what happens in January.”',n:'A fight the House will remember',fx:(M,G)=>{G.flags.rep1=2;G.leg.house.trust-=0.05;G.buzz+=0.01;}}]},
  {id:'doctor',when:(M,G)=>G.uninsured>0.05&&!G.flags.docVisit,who:()=>GCAST.doctor,txt:(M,G)=>'“We were the first state to get nearly everyone covered, in 2006. The uninsured rate is now '+(G.uninsured*100).toFixed(1)+'%. Emergency rooms are filling with people who stopped getting care. This is a choice, Governor.”',
    ch:[{l:'“Restore MassHealth to full funding next budget.”',n:'Costly; the hospitals exhale',fx:(M,G)=>{G.flags.docVisit=1;G.flags.restoreHealth=1;}},{l:'“We can’t afford it this year.”',n:'The rate stays high',fx:(M,G)=>{G.flags.docVisit=1;G.buzz-=0.03;}}]},
  {id:'rival',when:(M,G)=>M.t-G.t0>=30&&!G.flags.rival,who:()=>GCAST.rep,txt:(M,G)=>'“'+(G.approval<0.45?'The Senate President’s allies are polling a run against you.':'A former state treasurer is polling a run against you.')+' Their line is '+(G.tax.income>5?'“the tax hike governor.”':G.fund<1?'“the governor who let the T rot.”':'“four years of drift.”')+' Comment?”',
    ch:[{l:'“Bring it on. Here’s my record.”',n:'Confident',fx:(M,G)=>{G.flags.rival=1;G.rival={str:clampv(0.5-G.approval+0.35,0.1,0.9)};}},{l:'“I’m focused on governing.”',n:'Safe',fx:(M,G)=>{G.flags.rival=1;G.rival={str:clampv(0.5-G.approval+0.3,0.1,0.9)};}}]}];
// ---- follow-ups: what you said in January comes back ----
const gSince=(M,G,k)=>G.ft&&G.ft[k]!==undefined?M.t-G.ft[k]:-1;
GSCENES.push(
  {id:'g-health',when:(M,G)=>G.flags.plan==='health'&&gSince(M,G,'plan')>=4,who:()=>GCAST.doctor,txt:()=>'“You asked me to hold MassHealth to the forecast. Here is what that means: dental coverage for adults ends, or we check everyone’s eligibility every year and drop people who miss the paperwork. Those are the two big levers. Pick one.”',
    ch:[{l:'End adult dental coverage',n:'Saves money; dentists and advocates furious',fx:(M,G)=>{G.flags.healthCut='dental';G.spend.masshealth-=0.25;G.buzz-=0.03;G.leg.senate.trust-=0.03;}},
      {l:'Annual redeterminations',n:'Saves more; tens of thousands lose coverage over paperwork',fx:(M,G)=>{G.flags.healthCut='redet';G.spend.masshealth-=0.4;G.uninsured+=0.012;G.buzz-=0.02;}},
      {l:'“Neither. Find it somewhere else.”',n:'The forecast slips',fx:(M,G)=>{G.flags.healthCut='none';}}]},
  {id:'g-protect',when:(M,G)=>G.flags.plan==='protect'&&gSince(M,G,'plan')>=6,who:()=>GCAST.dcf,txt:()=>'“Health and schools are protected. My agency isn’t. Caseworkers carry 20 families each; the standard is 15. When a child is hurt, the first question will be why we didn’t have enough workers.”',
    ch:[{l:'Exempt child welfare from the squeeze',n:'A little more spending; the right call',fx:(M,G)=>{G.flags.protect2='dcf';G.spend.humansvc+=0.08;}},
      {l:'“Everyone outside health and schools shares the pain.”',n:'Consistent; a risk',fx:(M,G)=>{G.flags.protect2='hold';G.buzz-=0.01;}}]},
  {id:'g-revenue',when:(M,G)=>G.flags.plan==='revenue'&&gSince(M,G,'plan')>=3,who:()=>CHAMBERS.house.leader,txt:()=>'“I hear you’re drafting a revenue bill. Voters just passed the millionaires’ surtax in 2022. My members won’t take another tax vote before an election unless it pays for something they can see.”',
    ch:[{l:'Tie it to the MBTA: a payroll tax on big employers for transit',n:'Business opposes; riders see trains',fx:(M,G)=>{G.flags.rev2='transit';G.leg.house.trust-=0.04;const ok=stRnd(G)<0.35;if(ok){G.spend.transport+=0.3;G.fund=Math.max(G.fund,1.1);M.transit.fund=G.fund;M.transit.forceTT=true;govNote(G,M.t,'The Legislature passed a transit payroll tax.','good');}else govNote(G,M.t,'The transit tax died in Ways and Means.','warn');}},
      {l:'Close corporate tax loopholes instead',n:'Less money; an easier vote',fx:(M,G)=>{G.flags.rev2='corp';G.rainy+=0.15;G.leg.house.trust+=0.02;}},
      {l:'Drop it',n:'The Speaker relaxes',fx:(M,G)=>{G.flags.rev2='dropped';G.leg.house.trust+=0.04;}}]},
  {id:'g-aid-kept',where:'A meeting of mayors',when:(M,G)=>G.flags.aidPromise&&G.yr>=1&&G.aidG>=0.03&&!G.flags.aidCheck,who:()=>GCAST.mayor,txt:()=>'“The mayors met this morning. You said local aid would grow with revenue, and it did. I don’t say this often to a governor: thank you. Ask us for something.”',
    ch:[{l:'“Back my housing bill when it comes up.”',n:'The mayors lobby for you',fx:(M,G)=>{G.flags.aidCheck='kept';G.flags.mayors=1;G.buzz+=0.02;}},
      {l:'“Just keep the trains running on your end.”',n:'Goodwill banked',fx:(M,G)=>{G.flags.aidCheck='kept';G.buzz+=0.02;}}]},
  {id:'g-aid-broken',when:(M,G)=>G.flags.aidPromise&&G.yr>=1&&G.aidG<0.025&&!G.flags.aidCheck,who:()=>CHAMBERS.house.leader,txt:(M,G)=>'“You gave me your word that local aid would grow with revenue. It’s growing '+(G.aidG*100).toFixed(1)+'%. My members are getting calls from every select board in their districts.”',
    ch:[{l:'“You’re right. I’ll file a supplemental for local aid.”',n:'Costs money; repairs the promise',fx:(M,G)=>{G.flags.aidCheck='repaired';G.aidG+=0.015;G.rainy-=0.2;G.leg.house.trust+=0.03;}},
      {l:'“Revenue isn’t what we forecast. The promise assumed it would be.”',n:'True; the House remembers',fx:(M,G)=>{G.flags.aidCheck='broken';G.leg.house.trust-=0.08;}}]},
  {id:'g-housing',when:(M,G)=>G.flags.housingPromise&&gSince(M,G,'housingPromise')>=8&&!G.bills.some(b=>b.id==='housing'),who:()=>CHAMBERS.senate.leader,txt:()=>'“You promised the Senate a housing production bill this spring. It’s fall. Where is it?”',
    ch:[{l:'“It’s coming. I’m filing it this month.”',n:'Files the bill now',fx:(M,G)=>{G.flags.housing2='filed';govFile(M,G,'housing');G.leg.senate.trust+=0.02;}},
      {l:'“The votes aren’t there in the House yet.”',n:'Honest; the Senate cools',fx:(M,G)=>{G.flags.housing2='waited';G.leg.senate.trust-=0.06;}}]},
  {id:'g-gateway',when:(M,G)=>G.flags.gateway&&gSince(M,G,'gateway')>=10,who:()=>GCAST.chelsea,txt:()=>'“The gateway-city money helped; we kept every teacher. But it was a one-time line. Will it be in next year’s budget, or do we start over?”',
    ch:[{l:'Make it part of the Chapter 70 formula',n:'Permanent; the suburbs ask what they get',fx:(M,G)=>{G.flags.gateway='formula';G.spend.ch70+=0.08;G.need.ch70*=1.01;}},
      {l:'One more year, then we’ll see',n:'Cities plan year to year',fx:(M,G)=>{G.flags.gateway='yearly';G.spend.ch70+=0.05;}}]},
  {id:'g-college',when:(M,G)=>M.t-G.t0>=14&&!G.flags.college,who:()=>GCAST.edu,txt:()=>'“Free community college brought students back. Enrollment is up, and the waitlists for nursing and the trades are the longest I’ve seen, because we can’t hire instructors. A nurse earns far more at a hospital bedside than teaching at a community college. The colleges want money for faculty pay, or they’ll cap the programs.”',
    ch:[{l:'Fund faculty pay in the next budget',n:'Costs money; more nurses and electricians in a few years',fx:(M,G)=>{G.flags.college='fund';G.spend.highered+=0.04;G.buzz=(G.buzz||0)+0.01;}},
      {l:'Pair the colleges with hospitals and unions to share instructors',n:'Cheaper; slower',fx:(M,G)=>{G.flags.college='partner';G.spend.highered+=0.01;}},
      {l:'“Enrollment growth has to pay its own way.”',n:'The waitlists grow',fx:(M,G)=>{G.flags.college='hold';G.buzz=(G.buzz||0)-0.01;}}]},
  {id:'g-rep2',when:(M,G)=>G.flags.rep1===2&&gSince(M,G,'rep1')>=6,who:()=>CHAMBERS.house.leader,txt:()=>'“You told the press we spent money you don’t have. My members read it. Your next three bills will get a very careful look in committee.”',
    ch:[{l:'“I went too far. Let’s start over.”',n:'Some trust back',fx:(M,G)=>{G.flags.rep1=3;G.leg.house.trust+=0.05;G.buzz-=0.01;}},
      {l:'“I meant it.”',n:'Your bills slow down',fx:(M,G)=>{G.flags.rep1=4;G.leg.house.trust-=0.04;}}]});
// the governor's ending, built from the choices
function govEpilogue(M,G){const f=G.flags||{},L=[];
  if(f.healthCut==='dental')L.push('Adult dental coverage ended to hold MassHealth to the forecast.');if(f.healthCut==='redet')L.push('Annual eligibility checks cut MassHealth’s rolls, and some people with them.');
  if(f.rev2==='transit')L.push('You asked the Legislature for a transit payroll tax.');if(f.rev2==='corp')L.push('You closed corporate loopholes instead of raising rates.');
  if(f.aidCheck==='kept')L.push('Local aid grew with revenue, as you promised the Speaker.');if(f.aidCheck==='broken')L.push('Local aid fell short of your promise, and the House remembered.');if(f.aidCheck==='repaired')L.push('You broke your local-aid promise and then repaired it.');
  if(f.housing2==='filed'||(G.bills||[]).some(b=>b.id==='housing'))L.push('You filed the housing production bill'+((G.bills||[]).some(b=>b.id==='housing'&&(b.status==='passed'||b.status==='law'))?', and it became law.':'.'));else if(f.housingPromise)L.push('The housing bill you promised the Senate never came.');
  if(f.gateway==='formula')L.push('Gateway-city aid became part of the Chapter 70 formula.');
  if(f.rep1===4)L.push('Your feud with the Speaker slowed everything you filed.');
  if(typeof polGovEpilogue==='function')L.push(...polGovEpilogue(M,G));
  if(typeof stories2Epilogue==='function')L.push(...stories2Epilogue('gov',G));
  if(typeof term2Epilogue==='function')L.push(...term2Epilogue('gov',G));
  if(f.college==='fund')L.push('You paid community college instructors enough to shorten the nursing and trades waitlists.');if(f.college==='partner')L.push('Hospitals and unions lent instructors to the community colleges.');if(f.college==='hold')L.push('Community college waitlists grew while enrollment rose.');
  return L;}
function govSceneChoose(M,G,i){const P=G.pending;if(!P||P.kind!=='scene')return;const s=GSCENES.find(x=>x.id===P.id),c=s&&s.ch[i];if(!c)return;const before=Object.assign({},G.flags);c.fx(M,G);G.ft=G.ft||{};for(const k in G.flags)if(before[k]!==G.flags[k])G.ft[k]=M.t;govNote(G,M.t,recapLine(s.who(),c.l),'info');G.pending=null;}

// "let the market sort it out": the two smallest named hospitals close the way a bankrupt firm does (staff laid off, the
// firm leaves the economy for good, so it never hires again and stays gone in a saved game), and the region loses 3% of its
// health capacity (kept in G.hospCut, which govMonth folds into the lasting health factor that nurses() applies)
function govCloseHospitals(M,G){const hs=M.firms.filter(f=>isHealth(f)&&f.name).sort((a,b)=>a.workers.length-b.workers.length).slice(0,2);
  for(const f of hs){for(const h of f.workers.slice())fire(M,h,firmLabel(f)+' closed');story(f,M.t,'Closed after its owner went bankrupt');
    M.firms=M.firms.filter(x=>x!==f);M.dead=M.dead||[];M.dead.push(f);if(M.dead.length>20)M.dead.shift();}
  G.hospCut=(G.hospCut||1)*0.97;M.govHealth=(M.govHealth||1)*0.97;return hs;}

// ---- every month ----
function govMonth(M,P,t){const G=M.gov2;if(!G||G.over)return;const mo=(t-1)%12;if(G.honey>0)G.honey--;G.buzz*=0.93;G.W=hallWage(M);
  // the economy policies the Legislature has passed stay in force
  // (their one-time budget lines were added when they passed; only the economic effects repeat)
  for(const id in G.policy){const b=BILLS.find(x=>x.id===id);if(b&&id!=='taxcut'&&id!=='rentcap'){const sv=Object.assign({},G.spend);b.fx(M,G,P);G.spend=sv;}}
  P.incomeTax=15+(G.tax.income-5);
  // uninsured people get sick more and work less: a small drag on the economy
  // kept as a lasting factor that nurses() applies next month before production; it lifts once the rate is back to 4% or below
  // closed hospitals (G.hospCut) keep their 3% cut on top of it
  M.govHealth=(G.uninsured>0.04?1-(G.uninsured-0.03)*0.5:1)*(G.hospCut||1);
  if(G.later)for(const L of G.later){if(L.done||t<L.t)continue;L.done=true;if(L.id==='tfixed'){for(const l of ['Red','Orange','Blue'])if(M.transit.status[l]>1){M.transit.status[l]=1;delete M.transit.out[l];}M.transit.forceTT=true;govNote(G,t,'The MBTA lifted the last slow zones: the subway runs at full speed for the first time in years.','good');}}
  for(const bl of G.bills)if(bl.status==='pending'&&t>=bl.due)govBillVote(M,G,bl,P);
  govMood(M,G);if(typeof polGovMonth==='function')polGovMonth(M,G,t);if(typeof govNeighborsMonth==='function')govNeighborsMonth(M,G,t);if(typeof ledgerMonth==='function'&&!G.ai){ledgerMonth(M,G,'gov',t);if(typeof ldSchedule==='function')ldSchedule(M,G,'gov',t);}
  // calendar
  if(mo===0&&!G.pending){G.pending={kind:'budget',t};}
  if(mo===3&&G.pending&&G.pending.kind==='budget'){const base=govBase(G);const bill=legislate(M,G,base);govSign(M,G,bill,[]);govNote(G,t,'You never filed a budget, so the Legislature wrote its own and you signed it.','warn');}
  if(mo===6)govNewYear(M,G,t);
  if(G.flags.shortfall&&G.flags.shortfall<-0.4&&!G.pending&&mo>=7)G.pending={kind:'ninec',t,amt:-G.flags.shortfall};
  if(!G.pending&&!(mo===0||mo===1)&&t-G.lastEvent>=4&&stRnd(G)<0.4){const e=govEventPick(M,G,t);if(e){G.pending={kind:'event',id:e.id,t};G.lastEvent=t;G.events.push(e.id);}}
  else if(G.pending&&G.pending.kind==='event'&&t-G.pending.t>=1)govEventChoose(M,G,0);
  if(!G.pending){const m=t-G.t0;const ok=GSCENES.filter(s=>!G.seen.includes(s.id)&&((s.at!==undefined&&m>=s.at&&m<=s.at+6)||(s.when&&s.at===undefined&&s.when(M,G))));const alt=ok.filter(s=>s.alt);/* your own party and the factions aren't crowded out: after eight months without one, they come first */const pol=ok.filter(s=>/^g[pf]-/.test(s.id)),polDue=pol.length&&t-(G.lastPolSc||G.t0)>=8?pol[0]:null;
    const sc=ok.find(s=>s.first)||ok.filter(s=>s.at!==undefined).sort((a,b)=>a.at-b.at)[0]||polDue||(alt.length&&!G.lastAlt?alt[0]:null)||ok.find(s=>!s.alt)||ok[0];if(sc){G.pending={kind:'scene',id:sc.id,t};G.seen.push(sc.id);G.lastAlt=!!sc.alt;if(/^g[pf]-/.test(sc.id))G.lastPolSc=t;}}
  else if(G.pending.kind==='scene'&&t-G.pending.t>=1)govSceneChoose(M,G,0);
  else if(G.pending.kind==='intro'&&t-G.pending.t>=1)G.pending=null;
  else if(G.pending.kind==='ninec'&&t-G.pending.t>=1){govCoverShortfall(M,G,G.pending.amt,true);G.pending=null;}
  // the election
  if(t-G.t0===G.term-2&&!G.over){const str=G.rival?G.rival.str:0.4;const v=clampv(G.approval+0.03+(0.5-str)*0.2+(stRnd(G)-0.5)*0.06+(typeof polGovElect==='function'?polGovElect(G):0),0,1);G.vote=v;
    if(v<0.5){G.over={t,why:'You lost the election with '+Math.round(v*100)+'% of the vote.'};govNote(G,t,G.over.why,'bad');gpaper(G,t,'Governor defeated','');}else{govNote(G,t,'Re-elected with '+Math.round(v*100)+'% of the vote.','good');gpaper(G,t,'Governor re-elected with '+Math.round(v*100)+'%','');G.term+=48;}}
  if(t-G.t0===G.term-1&&!G.pending&&!G.over&&!G.reported){G.report=govReport(M,G);G.reported=true;G.pending={kind:'term',t};}
  govPaperMonth(M,G,t);if(mo===0||mo===6)G.hist.push({t,ap:G.approval,rainy:G.rainy,unin:G.uninsured});
  // a computer-run governor (while you play a legislator): files baseline budgets, takes the first option, never quits
  if(G.ai&&G.pending){const k=G.pending.kind;if(k==='budget'){const bill=legislate(M,G,govBase(G));govSign(M,G,bill,[]);}else if(k==='event')govEventChoose(M,G,0);else if(k==='scene')govSceneChoose(M,G,0);else if(k==='ninec'){gov9C(M,G,G.pending.amt);G.pending=null;}else G.pending=null;}
  if(G.ai&&G.over){G.over=null;G.term+=48;}}
function govPaperMonth(M,G,t){if(G.paper.some(p=>p.t===t))return;const notes=G.inbox.filter(n=>n.t===t);const rank={bad:0,warn:1,good:2,info:3};const top=notes.sort((a,b)=>(rank[a.kind]??4)-(rank[b.kind]??4))[0];
  const u=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:0;const stat='Unemployment '+u.toFixed(1)+'% · approval '+Math.round(G.approval*100)+'% · rainy day fund '+fmtB(G.rainy);
  if(top&&top.kind!=='info')gpaper(G,t,top.txt.split(/(?<=[.!?])\s/)[0].replace(/^You /,'Governor '),stat);else if((t-1)%3===0)gpaper(G,t,'A quiet month on Beacon Hill',stat);}

// ---- the report ----
function govReport(M,G){if(G.fac&&!G._raw&&typeof polGovReport==='function')return polGovReport(M,G);const tot=gTot(G),u=M.hist.unemp[M.hist.unemp.length-1]||0;const crowd=M.crowd?Math.max(...Object.values(M.crowd).concat([1])):1;
  const g=[{txt:'Residents approve of the job you’re doing',val:Math.round(G.approval*100)+'%',ok:G.approval>=0.5},
    {txt:'Re-elected',val:G.vote!==undefined?Math.round(G.vote*100)+'%':'—',ok:!G.over&&G.vote>=0.5},
    {txt:'Rainy day fund at least 10% of the budget',val:fmtB(G.rainy)+' ('+Math.round(G.rainy/tot*100)+'%)',ok:G.rainy>=0.1*tot},
    {txt:'Unemployment no higher than when you started',val:u.toFixed(1)+'% vs '+G.unemp0.toFixed(1)+'%',ok:u<=G.unemp0+0.3},
    {txt:'Nearly everyone insured (under 4%)',val:(G.uninsured*100).toFixed(1)+'%',ok:G.uninsured<0.04},
    {txt:'No subway line more than 30% over capacity in the rush',val:Math.round((crowd-1)*100)+'% over',ok:crowd<=1.3},
    {txt:'Rents grew no faster than pay',val:(Math.round((avgRent(M)/G.W/(G.rent0/G.W0)-1)*100))+'% against pay',ok:avgRent(M)/G.W<=G.rent0/G.W0*1.02},
    {txt:'Laws passed from your agenda',val:String(Object.keys(G.policy).length),ok:Object.keys(G.policy).length>=3}];
  const n=g.filter(x=>x.ok).length;const style=govStyle(M,G);return{g,stars:n>=8?3:n>=6?2:n>=4?1:0,score:Math.round(n*100+G.approval*200+(G.vote||0)*100),style,years:Math.round((M.t-G.t0)/12)};}
function govStyle(M,G){const L=G.log,n=Math.max(1,L.length),avg=k=>L.reduce((s,x)=>s+(x[k]||0),0)/n;const tags=[];
  if(G.over)tags.push(['One term','The voters sent you home. Half of Massachusetts governors since 1990 chose not to run again; you didn’t get the choice.']);
  if(avg('tax')>5.1)tags.push(['The tax raiser','You asked people to pay more and spent it. Dukakis did; so did the voters who passed the surtax in 2022.']);
  if(avg('tax')<4.9)tags.push(['The tax cutter','You gave money back and lived with less. Weld and Baker governed this way.']);
  if(avg('transit')>5)tags.push(['The transit governor','You put money into the T and owned it, for better or worse.']);
  if(avg('human')>10)tags.push(['The safety-net governor','Health and human services grew fastest under you.']);
  if(avg('aid')>7)tags.push(['The mayors’ governor','Cities and towns got the money first.']);
  if(avg('vetoes')>=2)tags.push(['The vetoer','You fought the Legislature line by line and lost most of them, as every governor does.']);
  if(G.rainy>ST_REAL.rainy*1.2)tags.push(['The saver','You left the rainy day fund fuller than you found it.']);
  if(!tags.length)tags.push(['The manager','No single theme: you kept the trains running and the books balanced, mostly.']);return tags.slice(0,3);}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{govEpilogue,GSCENES,govStart,govMonth,govBase,govProject,legislate,govSign,govFile,gov9C,govCoverShortfall,govMoneyFx,govEventChoose,govSceneChoose,govReport,BILLS,GEVENTS,ST_SPEND,ST_REV,ST_REAL});
