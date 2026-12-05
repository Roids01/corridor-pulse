// Five neighbors, followed through your term, and a diary of what happened to them and why.
// They are real households from the simulation; their names are invented. The "why" names the decision or the market behind a change.

// which neighborhood a household lives in: its council district's, where the city has districts
function nbOf(H,h){if(H.nd&&typeof distWhere==='function'&&typeof distOf==='function'){const w=distWhere(H,{seat:'District '+(distOf(H,h)+1)});if(w)return w;}
  return H.id==='chelsea'&&typeof NEIGH_CHELSEA!=='undefined'?NEIGH_CHELSEA[(h.uid*7)%NEIGH_CHELSEA.length]:H.name;}
function descOf(h){return h.renter?(h.kids&&h.kids.length?'a renter raising kids':h.emp===null&&!h.ret?'a renter between jobs':(h.age||40)<35?'a young renter':h.ret?(h.dis?'a renter on disability':'a retired renter'):h.ptx?'a part-time worker who rents':'a working renter'):(h.ret?(h.dis?'a homeowner on disability':'a retired homeowner'):(h.age||40)>=55?'a longtime homeowner':'a homeowner'+(h.kids&&h.kids.length?' raising kids':''));}
const usd=(M,v)=>'$'+Math.round(Math.abs(v)*(M.money||1)).toLocaleString('en-US');
const usdR=v=>'$'+Math.round(Math.abs(v)/10)*10;
function rentOf(M,h){if(!h.renter)return 0;const z=M.zones&&M.zones[h.zone];return h.sub?0:(h.rentL||(z?z.rentU:0))*h.size;}
function diaryAdd(r,t,txt,why,kind){r.diary=r.diary||[];if(r.diary.some(d=>d.t===t&&d.txt===txt))return;r.diary.unshift({t,txt,why:why||'',kind:kind||'info'});if(r.diary.length>14)r.diary.length=14;}
function resDiary(H,uid,t,txt,why,kind){const r=(H&&H.res||[]).find(x=>x.uid===uid);if(r)diaryAdd(r,t,txt,why,kind);}

// ---- what every neighbor's diary notices, whatever office you hold ----
function diaryLife(M,X,r,h,t,place){const s=r.s||(r.s={emp:h.emp!==null,rent:rentOf(M,h),arr:h.arr||0,dn:(h.story||[]).length});
  const st=h.story||[];if(st.length>s.dn){for(const e of st.slice(s.dn)){const x=e.txt;
    if(/^Laid off|lost .*job/i.test(x)){const u=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:0;diaryAdd(r,t,x+'.',h.inel?'They can’t get unemployment insurance; the food pantry and family help them get by.':/closed/i.test(x)?'The business closed.':'Unemployment in the region is '+u.toFixed(1)+'%.','bad');}
    else if(/^The cash job/.test(x))diaryAdd(r,t,x+'.','Cash work: no notice, and no unemployment insurance when it ends.','bad');
    else if(/^A boss didn’t pay/.test(x))diaryAdd(r,t,x+'.',(M.zones&&M.zones[h.zone]&&M.zones[h.zone].workerCtr)?'The worker center is helping them file a claim.':'No pay stub, and nobody to take it to.','bad');
    else if(/^Moved in with another family/.test(x))diaryAdd(r,t,'Moved in with another family to split the rent: two households, one apartment.','Rents outran their pay; it was that or leave.','warn');
    else if(/^Took in another family/.test(x))diaryAdd(r,t,'Took in another family to help with the rent.','Splitting the rent keeps both families in the neighborhood.','info');
    else if(/apartment of their own again/.test(x))diaryAdd(r,t,'Moved into an apartment of their own again.','Their pay caught up with the rent.','good');
    else if(/^The family they lived with moved/.test(x))diaryAdd(r,t,x+'.','','warn');
    else if(/^Hired by/.test(x))diaryAdd(r,t,x.replace(/^Hired by/,'Started work at')+(h.cash?', paid in cash':'')+'.',h.cash?'No pay stub, no unemployment insurance if it ends.':r.helped?'The program the city funded helped.':'',h.cash?'info':'good');
    else if(/^Evicted/.test(x))diaryAdd(r,t,x+'.','They had fallen behind on rent.','bad');
    else if(/baby was born/.test(x))diaryAdd(r,t,x+'.','','good');
    else if(/^Bought a home/.test(x))diaryAdd(r,t,x+'.','','good');
    else if(/^Retired/.test(x))diaryAdd(r,t,x+'.','','info');
    else if(/payment plan/.test(x))diaryAdd(r,t,'Went to housing court and agreed to a payment plan.','They fell three months behind; the landlord filed.','warn');
    else if(/^Left .* before the case/.test(x))diaryAdd(r,t,x+'.','They left before a judge could order them out.','bad');
    else if(/^Moved from/.test(x))diaryAdd(r,t,x+'.','Looking for cheaper rent or a shorter trip to work.','info');}s.dn=st.length;}
  if(s.size!==h.size||s.zone!==h.zone){s.size=h.size;s.zone=h.zone;s.rent=rentOf(M,h);}// a bigger family or a new apartment is not a rent increase
  if(h.renter&&!h.sub){const now=rentOf(M,h);if(s.rent>0&&now>s.rent*1.04&&(now-s.rent)*(M.money||1)>=40){const z=M.zones[h.zone],yr=z.rent0?z.rentU/z.rent0:1;
      diaryAdd(r,t,'The rent went up '+usd(M,now-s.rent)+' a month, to '+usd(M,now)+'.',r.rentWhy||('Rents in '+place+' are '+(yr>=1?'up ':'down ')+Math.round(Math.abs(yr-1)*100)+'% since you took office.'),'warn');s.rent=now;}
    else if(now<s.rent*0.97)s.rent=now;}
  if((h.arr||0)>=1&&!s.arr&&!(r.diary||[]).some(d=>/^Fell a month behind/.test(d.txt)&&t-d.t<12))diaryAdd(r,t,'Fell a month behind on rent.',h.emp===null?'Nobody in the house is working.':(h.burden||0)>=0.4?'The rent is '+Math.round((h.burden||0)*100)+'% of what they earn.':'Bills and old debts piled up.','bad');
  if(h.renter&&!h.sub&&(h.burden||0)>=0.5&&!s.b50){s.b50=1;diaryAdd(r,t,'Rent now takes half of what they earn.',h.emp===null?'Nobody in the house is working.':'Rents rose faster than their pay.','warn');}else if((h.burden||0)<0.4)s.b50=0;
  s.arr=h.arr||0;s.emp=h.emp!==null;}

// ---- City Hall: Chelsea, Boston, or any city with a council ----
function neighborsMonth(M,H,t){if(!H.orgs)return;
  if(!H.res&&M.t-H.t0>=1){if(typeof pickResidents==='function')pickResidents(M,H);}
  if(!H.res)return;if(H.id!=='chelsea'&&typeof residentMonth==='function')residentMonth(M,H,t);// Chelsea's own monthly pass already runs
  const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);const A0=H.adoptedLast,a=A0&&A0.t!==H.resBud?A0:null,ch=H.lastChoice&&H.lastChoice.t!==H.resCh?H.lastChoice:null,since=H.resT===undefined?t-1:H.resT;
  for(const r of H.res){const h=idx.get(r.uid);if(r.d===undefined&&h&&typeof distOf==='function'&&H.nd)r.d=distOf(H,h);
    if(!r.here){if(!r.goneNoted){r.goneNoted=1;diaryAdd(r,t,r.last&&r.last.txt?r.last.txt.replace(/\.?$/,'.'):'Moved out of '+H.name+'.','','bad');}continue;}if(!h)continue;
    const lev=H.adoptedLast&&H.adoptedLast.p?H.adoptedLast.p.levy:0;r.rentWhy=null;
    if(H.rentcap&&!h.newb)r.rentWhy='Rent stabilization held it to the cap; newer leases pay more.';
    diaryLife(M,H,r,h,t,H.name);
    if(a){const p=a.p,pr=a.pr;// budget night, as it reaches their kitchen table
      if(!h.renter){const res=typeof resShareOf==='function'&&H.cls?resShareOf(H.cls):0.6,bill=H.rev.levy*1e6*res/Math.max(1,H.realHH*0.9),d=bill*(p.levy||0)/100;
        diaryAdd(r,t,Math.abs(d)<20?'The property tax bill holds about steady.':'The property tax bill goes '+(d>0?'up':'down')+' about '+usdR(d)+' a year.',(p.levy>0?'The budget raised the levy '+p.levy.toFixed(1)+'%':p.levy<0?'The budget cut the levy':'You froze the levy')+(H.opt&&H.opt.resex?'; the residential exemption takes some off the top.':'.'),d>60?'warn':d<-20?'good':'info');}
      else if(lev>2)r.rentWhy='The landlord pointed to the tax bill: the levy went up '+lev.toFixed(1)+'% this year.';
      if(h.kids&&h.kids.length&&pr&&pr.need){const sr=pr.spend.schools/pr.need.schools;if(sr<0.985)diaryAdd(r,t,'The kids’ school is losing an aide; classes will be bigger in the fall.','The budget funded schools below what it takes to hold services.','bad');
        else if(sr>1.02)diaryAdd(r,t,'The kids’ school is adding a reading specialist in the fall.','The budget put more into the schools.','good');}
      if(h.renter&&p.upzone&&!H.upzoneNoted){diaryAdd(r,t,'Two new apartment buildings are planned a few blocks over.','You rezoned for more housing near transit.','info');}}
    for(const x of H.dBoost||[])if(x.t>since&&x.i===r.d&&x.what)diaryAdd(r,t,hcapN(x.what)+' is going in down the street.',(x.name?'Their councillor, '+x.name+', asked for it; ':'')+'the city paid.','good');
    if(r.d!==undefined){const b=H.board.find(x=>x.i===r.d&&/^District/.test(x.seat));if(b){if(r.cllr&&r.cllr!==b.name)diaryAdd(r,t,'A new councillor for '+r.nb+': '+b.name+', who ran on '+b.focus+'.',r.cllr+' lost the seat.','info');r.cllr=b.name;}}
    if(ch&&ch.id==='order'&&H.order){const b=H.board.find(x=>x.name===H.order.name);if(b&&b.i===r.d&&/^District/.test(b.seat)){const A=b.agenda;if(A&&ch.i!==0)diaryAdd(r,t,ch.i===2?'The city turned down '+A.short+' for '+r.nb+'.':ch.i===1?'City Hall promised '+A.short+' for '+r.nb+' in next year’s budget.':'',ch.i===2?'Their councillor, '+b.name+', had asked for it.':'Their councillor, '+b.name+', asked for it.',ch.i===2?'warn':'info');}}
    if(ch){const c=ch;
      if(c.id==='snow')diaryAdd(r,t,c.i===2?'The side street wasn’t plowed for three days after the storm.':'The street was plowed by morning after the storm.',c.i===2?'You told crews to plow main streets first.':'',c.i===2?'bad':'good');}}
  if(a){H.upzoneNoted=H.upzoneNoted||!!(a.p&&a.p.upzone);H.resBud=a.t;}if(ch)H.resCh=ch.t;H.resT=t;}
const hcapN=s=>s?s[0].toUpperCase()+s.slice(1):s;

// ---- the Governor: five households across the state ----
const GOV_RES=[['Suffolk','a renter raising kids',h=>h.renter&&h.kids&&h.kids.length&&h.emp!==null],['Worcester','a worker who rides the commuter rail',h=>h.emp!==null&&h.rides],
  ['Hampden','a renter between jobs',h=>h.renter&&h.emp===null&&!h.ret],['Barnstable','a retired homeowner',h=>h.owner&&h.ret&&!h.dis],['Middlesex','a young worker',h=>(h.age||40)<35&&h.emp!==null],
  ['Berkshire','a homeowner with a long drive to work',h=>h.owner&&h.car&&h.emp!==null]];
function govCounty(M,h){const z=M.zones[h.zone];return z&&typeof MA_GOV!=='undefined'&&MA_GOV[z.id]?MA_GOV[z.id].county:'';}
function govPickResidents(M,G){const used=new Set();G.res=[];const by={};for(const h of M.hh){const c=govCounty(M,h);(by[c]=by[c]||[]).push(h);}
  for(const[c,d0,test]of GOV_RES){if(G.res.length>=5)break;const pool=by[c]||[];let h=pool.find(x=>!used.has(x.uid)&&test(x)),d=d0;if(!h){h=pool.find(x=>!used.has(x.uid));if(h)d=descOf(h);}if(!h)continue;used.add(h.uid);
    G.res.push({uid:h.uid,name:resName(h.uid),nb:M.zones[h.zone].name,county:c,kind:c,desc:d,here:true,helped:0});}}
function govNeighborsMonth(M,G,t){if(!G.res&&M.t-G.t0>=1)govPickResidents(M,G);if(!G.res)return;const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);
  const a=G.adopted&&G.adopted.t!==G.resBud?G.adopted:null;if(a)G.resBud=a.t;
  for(const r of G.res){const h=idx.get(r.uid);if(!r.here)continue;if(!h){r.here=false;diaryAdd(r,t,'Left Massachusetts.','','bad');continue;}
    const z=M.zones[h.zone];if(z.name!==r.nb){diaryAdd(r,t,'Moved to '+z.name+'.','','info');r.nb=z.name;r.county=govCounty(M,h);}
    r.rentWhy=G.policy&&G.policy.rentcap&&!h.newb?'The state’s rent cap held it down; newer leases pay more.':null;
    diaryLife(M,G,r,h,t,z.name);
    if(a)govBudgetLines(M,G,r,h,t,a);
    if(G.taxSeen===undefined)G.taxSeen=G.tax.income;}
  if(G.taxSeen!==undefined&&G.tax.income!==G.taxSeen){const d=G.tax.income-G.taxSeen;for(const r of G.res){if(!r.here)continue;const h=idx.get(r.uid);if(!h||h.emp===null)continue;
      diaryAdd(r,t,'Their paycheck '+(d<0?'grew':'shrank')+' a little: state income tax is now '+G.tax.income.toFixed(2)+'%.',d<0?'You cut the income tax.':'You raised the income tax.',d<0?'good':'warn');}G.taxSeen=G.tax.income;}}

function govBudgetLines(M,G,r,h,t,a){const pr=a.pr,ratio=k=>pr.spend[k]/(G.need[k]||pr.spend[k]);if(h.kids&&h.kids.length){const c=ratio('ch70');if(c<0.99)diaryAdd(r,t,'The schools in '+r.nb+' are cutting a teacher.',(G.ai?'The state budget ':'Your budget ')+'held Chapter 70 school aid below what the formula calls for.','bad');else if(c>1.02)diaryAdd(r,t,'The schools in '+r.nb+' are hiring.',(G.ai?'The state budget ':'Your budget ')+'raised Chapter 70 school aid.','good');}
      if(h.rides){const c=ratio('transport');if(c<0.97)diaryAdd(r,t,'The train is running less often; the ride takes longer.','The budget funded the MBTA below level service.','bad');else if(c>1.03)diaryAdd(r,t,'Trains are coming more often.','The budget put more into the MBTA.','good');}
      if(h.skill<0.9){const c=ratio('masshealth');if(c<0.98)diaryAdd(r,t,'The clinic warned them to watch for a MassHealth renewal letter.','The budget trimmed MassHealth; more people are losing coverage at renewal.','warn');}
      const lg=ratio('localaid');if(lg<0.99&&!h.renter)diaryAdd(r,t,r.nb+' is weighing a property tax override.','Local aid from the state came in below what towns need.','warn');}

// ---- the School Committee: five Chelsea families with kids in the schools ----
function scNeighborsMonth(M,SC,t){const H=M.hall;if(!H)return;
  if(!SC.res&&M.t-SC.t0>=1){const used=new Set();SC.res=[];const hh=M.hh.filter(h=>h.zone===H.z&&h.kids&&h.kids.length);const kinds=[[h=>h.renter&&h.emp!==null,'a renter raising kids'],[h=>h.renter&&h.emp===null&&!h.ret,'a parent between jobs'],[h=>!h.renter,'a homeowner with kids in school'],[h=>h.renter&&!h.car,'a parent without a car'],[h=>h.kids.length>=3,'a parent in a big family']];
    for(const[test,d0]of kinds){let h=hh.find(x=>!used.has(x.uid)&&test(x)),d=d0;if(!h){h=hh.find(x=>!used.has(x.uid));if(h)d=descOf(h);}if(!h)continue;used.add(h.uid);SC.res.push({uid:h.uid,name:resName(h.uid),nb:nbOf(H,h),d:H.nd?distOf(H,h):undefined,desc:d,here:true});}}
  if(!SC.res)return;const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);const bud=SC.budgets!==SC.resBud;SC.resBud=SC.budgets;
  for(const r of SC.res){if(!r.here)continue;const h=idx.get(r.uid);if(!h||h.zone!==H.z){r.here=false;diaryAdd(r,t,'Moved out of Chelsea; the kids changed schools.','','bad');continue;}
    diaryLife(M,SC,r,h,t,'Chelsea');const ratio=k=>SC.lines[k]/SC.need[k];
    if(bud&&SC.budgets>0){const tr=ratio('teachers');if(tr<0.985)diaryAdd(r,t,'The kids’ classes will be bigger next year.','The committee’s budget funded teachers below what it takes to hold class sizes.','bad');else if(tr>1.02)diaryAdd(r,t,'The kids’ school is hiring teachers for the fall.','The committee’s budget put more into classrooms.','good');
      if(h.renter&&ratio('ell')<0.98)diaryAdd(r,t,'The newcomer class at the kids’ school lost an ESL teacher.','The English learner line was cut.','warn');}
    if(SC.onTime<82&&!h.car&&!(r.diary||[]).some(d=>/bus/.test(d.txt)&&t-d.t<8))diaryAdd(r,t,'The school bus was late again; the kids missed breakfast.','Buses are on time only '+Math.round(SC.onTime)+'% of mornings.','warn');
    if(SC.flags.strike&&!r.strike){r.strike=1;diaryAdd(r,t,'School closed for the teachers’ strike; a parent stayed home from work.','The contract talks broke down.','bad');}}}

// ---- the State House: five households across your district ----
function repNeighborsMonth(M,R,t){if(!R.res&&M.t-R.t0>=1){const hh=repHH(M,R),used=new Set();R.res=[];
    const kinds=[[h=>h.renter&&h.kids&&h.kids.length,'a renter raising kids'],[h=>!h.renter&&h.ret&&!h.dis,'a retired homeowner'],[h=>h.emp===null&&!h.ret,'someone between jobs'],[h=>h.rides,'a commuter on the T'],[h=>(h.age||40)<35&&h.emp!==null,'a young worker']];
    const towns=R.parts.map(p=>p.zi);let k=0;for(const[test,d0]of kinds){const zi=towns[k++%towns.length];let h=hh.find(x=>!used.has(x.uid)&&x.zone===zi&&test(x))||hh.find(x=>!used.has(x.uid)&&test(x)),d=d0;if(!h){h=hh.find(x=>!used.has(x.uid));if(h)d=descOf(h);}if(!h)continue;used.add(h.uid);
      R.res.push({uid:h.uid,name:resName(h.uid),nb:M.zones[h.zone].name,desc:d,here:true});}}
  if(!R.res)return;const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);const G=M.gov2,a=G&&G.adopted&&G.adopted.t!==R.resBud?G.adopted:null;if(a)R.resBud=a.t;
  for(const r of R.res){if(!r.here)continue;const h=idx.get(r.uid);if(!h||!inDistrict(R,h)){r.here=false;diaryAdd(r,t,'Moved out of the district.','','bad');continue;}
    diaryLife(M,R,r,h,t,M.zones[h.zone].name);if(a)govBudgetLines(M,G,r,h,t,a);
    const c=(R.cases||[]).find(x=>x.uid===r.uid&&x.done&&x.ok&&x.doneT===t);if(c)diaryAdd(r,t,'Your office helped: '+c.act.replace(/^./,x=>x.toLowerCase())+'.',c.txt,'good');}}

// ---- City Hall decisions about work off the books and language ----
const zoneHH=(M,H)=>M.hh.filter(h=>h.zone===H.z);
const servicesOrg=H=>{const o=(H.orgs||[]).find(x=>orgDef(H,x.id).role==='services');return o?o.id:null;};
if(typeof EVENTS!=='undefined')EVENTS.push(
  {id:'wagetheft',when:(M,H)=>!!M.traits&&!M.zones[H.z].workerCtr&&!H.flags.wc&&(!H.era||H.era==='present'||H.era==='boston'||H.era==='2020')&&(()=>{const w=zoneHH(M,H).filter(h=>h.emp!==null);return w.length&&w.filter(h=>h.cash).length/w.length>=0.04;})(),
    title:'Unpaid wages',txt:(M,H)=>{const o=servicesOrg(H);return'Eleven workers from a cleaning contractor came to City Hall with '+(o?orgDef(H,o).name:'a community group')+': three weeks of cash work, never paid. Most can’t get unemployment insurance, and some are afraid to complain anywhere. About '+Math.round(hiddenNumbers(M,zoneHH(M,H)).cash*100)+'% of working residents here are paid in cash.';},
    ch:[{l:'Fund a worker center with them',n:'About '+'$250,000 a year; fewer stolen wages, faster job searches',fx:(M,H)=>{const z=M.zones[H.z];z.workerCtr=1;H.flags.wc='center';fxRes(H,S$(H,0.25));H.spend.housing+=S$(H,0.25);H.need.housing+=S$(H,0.25);const o=servicesOrg(H);if(o)fxOrg(H,o,0.12);fxBuzz(H,0.015);}},
      {l:'Refer it to the Attorney General’s Fair Labor Division',n:'No cost; slow; this crew may get paid',fx:(M,H)=>{H.flags.wc='ag';fxBuzz(H,0.005);hallNote(H,M.t,'The Attorney General’s Fair Labor Division opened an investigation of the contractor. Cases like this can take a year.','info');}},
      {l:'“That’s a state matter”',n:'No cost; the groups won’t forget',fx:(M,H)=>{H.flags.wc='no';const o=servicesOrg(H);if(o)fxOrg(H,o,-0.1);fxBuzz(H,-0.01);}}]},
  {id:'interpreters',when:(M,H)=>!!M.traits&&H.langAccess===undefined&&(!H.era||H.era==='present'||H.era==='boston'||H.era==='2020')&&M.t-H.t0>=4&&hiddenNumbers(M,zoneHH(M,H)).lep>=0.12,
    title:'Who City Hall can understand',txt:(M,H)=>'At last week’s hearing, half the speakers needed someone to translate, and the 311 line has one Spanish-speaking operator for the whole day. About '+Math.round(hiddenNumbers(M,zoneHH(M,H)).lep*100)+'% of households here need an interpreter to deal with the city.',
    ch:[{l:'Hire interpreters; translate 311 and city notices',n:'About $300,000 a year; residents who need it notice',fx:(M,H)=>{H.langAccess=1;M.zones[H.z].langAccess=1;H.spend.admin+=S$(H,0.3);H.need.admin+=S$(H,0.3);const o=servicesOrg(H);if(o)fxOrg(H,o,0.08);}},
      {l:'Lean on volunteers from community groups',n:'No cost; patchy',fx:(M,H)=>{H.langAccess=0.5;const o=servicesOrg(H);if(o)fxOrg(H,o,0.02);}},
      {l:'English only for now',n:'No cost; a lot of residents shut out',fx:(M,H)=>{H.langAccess=0;const o=servicesOrg(H);if(o)fxOrg(H,o,-0.1);fxBuzz(H,-0.01);}}]});

// ---- what the official numbers miss ----
function hiddenNumbers(M,hh){const n=hh.length||1,emp=hh.filter(h=>h.emp!==null),ren=hh.filter(h=>h.renter);
  return{n:hh.length,shared:hh.filter(h=>h.dbl||h.guests>0).length/n,cash:emp.length?emp.filter(h=>h.cash).length/emp.length:0,inel:hh.filter(h=>h.inel).length/n,lep:hh.filter(h=>h.lep).length/n,fb:hh.filter(h=>h.fb).length/n,
    inelOut:hh.filter(h=>h.inel&&h.emp===null&&!h.ret).length};}

// ---- how each place feels about you, for the mood maps and for petitions (no drawing here) ----
const COUNTY_SHORT={Berkshire:'Berk.',Franklin:'Frank.',Worcester:'Worc.',Middlesex:'Midd.',Essex:'Essex',Hampshire:'Hamp.',Norfolk:'Norf.',Suffolk:'Suff.',Hampden:'Hmpdn.',Bristol:'Brist.',Plymouth:'Plym.',Barnstable:'Barn.',Dukes:'Dukes',Nantucket:'Nant.'};
const MA_COUNTIES=['Suffolk','Middlesex','Essex','Norfolk','Plymouth','Bristol','Barnstable','Dukes','Nantucket','Worcester','Hampden','Hampshire','Franklin','Berkshire'];
const WORRY={tax:'taxes',schools:'schools',safety:'safety',roads:'streets',housing:'rents',jobs:'jobs',env:'air and parks',econ:'the economy',rent:'rents',transit:'the T',svc:'local services',health:'health coverage'};
function hallMoodUnits(M,H){if(!H.nd)return null;const c=H._moodC;if(c&&c.t===M.t)return c.u;const sum=[],w=[],K=MOOD_K,pk=[];for(let i=0;i<H.nd;i++){sum.push(0);w.push(0);pk.push({});}
  for(const h of M.hh){if(h.zone!==H.z||h.townMood===undefined)continue;const i=distOf(H,h),wt=(h.renter?0.8:1.4)*((h.age||40)>55?1.3:1);sum[i]+=wt*approve(h.townMood);w[i]+=wt;const pp=moodParts(M,H,h);for(const k of K)pk[i][k]=(pk[i][k]||0)+pp[k];}
  H.dAp=H.dAp||{};const mo=(M.t-1)%12;if(!H.dAp.t0||M.t-H.dAp.t0>=6&&mo%6===0){H.dAp.prev=H.dAp.cur;H.dAp.cur=sum.map((s,i)=>w[i]?s/w[i]:0.5);H.dAp.t0=M.t;}
  const u=[];for(let i=0;i<H.nd;i++){const b=H.board.find(x=>x.i===i&&/^District/.test(x.seat)),v=w[i]?sum[i]/w[i]:0.5;u.push({k:String(i+1),i,name:distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1),sub:b?cTitle(H)+' '+b.name:'',v,d:H.dAp.prev?v-H.dAp.prev[i]:null,worry:WORRY[b?K.slice().sort((x,y)=>pk[i][x]*b.w[x]-pk[i][y]*b.w[y])[0]:'tax']});}
  H._moodC={t:M.t,u};return u;}
function govMoodUnits(M,G){const c=G._moodC;if(c&&c.t===M.t)return c.u;const A={};
  for(const h of M.hh){const k=govCounty(M,h);if(!k)continue;const p=govMoodParts(M,G,h);let s=0;for(const q in p)s+=clampv(p[q],-0.5,0.5);const m=lean(h)+0.05+(G.honey>0?0.1:0)+(G.buzz||0)+squash(s),wt=(h.renter?0.8:1.3)*((h.age||40)>55?1.3:1);
    const a=A[k]||(A[k]={w:0,y:0,p:{},n:0});a.w+=wt;a.y+=wt*approve(m);a.n++;for(const q in p)a.p[q]=(a.p[q]||0)+p[q];}
  G.cAp=G.cAp||{};const mo=(M.t-1)%12;if(!G.cAp.t0||M.t-G.cAp.t0>=6&&mo%6===0){G.cAp.prev=G.cAp.cur;G.cAp.cur={};for(const k in A)G.cAp.cur[k]=A[k].y/A[k].w;G.cAp.t0=M.t;}
  const u=MA_COUNTIES.filter(k=>A[k]).map(k=>{const a=A[k],v=a.y/a.w,wq=Object.keys(a.p).sort((x,y)=>a.p[x]-a.p[y])[0];return{k,name:k,short:COUNTY_SHORT[k]||k,sub:'',v,d:G.cAp.prev&&G.cAp.prev[k]!==undefined?v-G.cAp.prev[k]:null,worry:WORRY[wq]||wq};});
  G._moodC={t:M.t,u};return u;}
function schoolMoodUnits(M,SC){const H=M.hall;if(!H||!H.nd)return null;const c=SC._moodC;if(c&&c.t===M.t)return c.u;const dq=k=>(SC.q[k]-SC.q0[k])/30;
  const D=[];for(let i=0;i<H.nd;i++)D.push({n:0,kids:0,noCar:0,rent:0,s:0});let all=0,alln=0;
  for(const h of M.hh){if(h.zone!==H.z||!h.kids||!h.kids.length)continue;const i=distOf(H,h),d=D[i];const s=0.45*dq('teachers')+(h.car?0.08:0.35)*dq('bus')+0.2*dq('build')+(h.renter?0.2:0.05)*dq('ell')+0.15*dq('sped')+0.15*dq('support');
    d.n++;d.s+=s;d.noCar+=h.car?0:1;d.rent+=h.renter?1:0;all+=s;alln++;}
  const mean=alln?all/alln:0;SC.dAp=SC.dAp||{};const mo=(M.t-1)%12;const vals=D.map(d=>clampv(SC.approval+(d.n?d.s/d.n-mean:0)*3,0.03,0.97));if(!SC.dAp.t0||M.t-SC.dAp.t0>=6&&mo%6===0){SC.dAp.prev=SC.dAp.cur;SC.dAp.cur=vals;SC.dAp.t0=M.t;}
  const L={teachers:'class sizes',bus:'late buses',build:'old buildings',ell:'English learner classes',sped:'special education',support:'counselors and aides'};
  const u=D.map((d,i)=>{const b=SC.board[i],wt={teachers:1,bus:d.n?0.2+1.4*d.noCar/d.n:0.3,build:0.4,ell:d.n?0.2+d.rent/d.n*0.6:0.3,sped:0.5,support:0.5};const wk=Object.keys(wt).sort((x,y)=>(dq(x)-0.04)*wt[x]-(dq(y)-0.04)*wt[y])[0];
    return{k:String(i+1),name:distWhere(H,{seat:'District '+(i+1)})||'District '+(i+1),sub:b?'Member '+b.name:'',v:vals[i],d:SC.dAp.prev?vals[i]-SC.dAp.prev[i]:null,worry:L[wk]};});
  SC._moodC={t:M.t,u};return u;}
function repMoodUnits(M,R){const c=R._moodC;if(c&&c.t===M.t)return c.u;const part=R.party&&typeof polPartisan==='function'?polPartisan(R):0,T={};
  for(const h of repHH(M,R)){let s=(h.emp===null&&!h.ret?-0.3:0)+((M.stateAid||1)-1)*0.6+(R.boost||0)+(R.boostZ&&R.boostZ[h.zone]||0)+(R.helpedSet&&R.helpedSet.includes(h.uid)?0.4:0)+(R.alignBuzz||0)+part;const z=M.zones[h.zone];s+=((z.svc||1)-1)*0.2;
    const a=T[h.zone]||(T[h.zone]={n:0,y:0,jobs:0,rent:0,svc:0});a.n++;a.y+=approve(lean(h)+0.12+squash(s+(R.repu||0)));if(h.emp===null&&!h.ret)a.jobs++;if(h.renter&&(h.burden||0)>0.4)a.rent++;a.svc+=(z.svc||1)<0.98?1:0;}
  R.dAp=R.dAp||{};const mo=(M.t-1)%12;const cur={};for(const k in T)cur[k]=T[k].y/T[k].n;if(!R.dAp.t0||M.t-R.dAp.t0>=6&&mo%6===0){R.dAp.prev=R.dAp.cur;R.dAp.cur=cur;R.dAp.t0=M.t;}
  const u=R.parts.filter(p=>T[p.zi]).map(p=>{const a=T[p.zi],z=M.zones[p.zi],w=[['jobs',a.jobs/a.n*3],['rents',a.rent/a.n],['local services',a.svc/a.n*0.8],['state aid',(M.stateAid||1)<0.99?0.3:0]].sort((x,y)=>y[1]-x[1])[0][0];
    return{k:String(p.zi),name:z.name+(p.share<0.95?' (part)':''),sub:a.n+' households',v:cur[p.zi],d:R.dAp.prev&&R.dAp.prev[p.zi]!==undefined?cur[p.zi]-R.dAp.prev[p.zi]:null,worry:w};});
  R._moodC={t:M.t,u};return u;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{hiddenNumbers,scNeighborsMonth,repNeighborsMonth,neighborsMonth,govNeighborsMonth,nbOf,diaryAdd});
