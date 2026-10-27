// Five neighbors, followed through your term, and a diary of what happened to them and why.
// They are real households from the simulation; their names are invented. The "why" names the decision or the market behind a change.

// which neighborhood a household lives in: its council district's, where the city has districts
function nbOf(H,h){if(H.nd&&typeof distWhere==='function'&&typeof distOf==='function'){const w=distWhere(H,{seat:'District '+(distOf(H,h)+1)});if(w)return w;}
  return H.id==='chelsea'&&typeof NEIGH_CHELSEA!=='undefined'?NEIGH_CHELSEA[(h.uid*7)%NEIGH_CHELSEA.length]:H.name;}
const usd=(M,v)=>'$'+Math.round(Math.abs(v)*(M.money||1)).toLocaleString('en-US');
const usdR=v=>'$'+Math.round(Math.abs(v)/10)*10;
function rentOf(M,h){if(!h.renter)return 0;const z=M.zones&&M.zones[h.zone];return h.sub?0:(h.rentL||(z?z.rentU:0))*h.size;}
function diaryAdd(r,t,txt,why,kind){r.diary=r.diary||[];if(r.diary.some(d=>d.t===t&&d.txt===txt))return;r.diary.unshift({t,txt,why:why||'',kind:kind||'info'});if(r.diary.length>14)r.diary.length=14;}
function resDiary(H,uid,t,txt,why,kind){const r=(H&&H.res||[]).find(x=>x.uid===uid);if(r)diaryAdd(r,t,txt,why,kind);}

// ---- what every neighbor's diary notices, whatever office you hold ----
function diaryLife(M,X,r,h,t,place){const s=r.s||(r.s={emp:h.emp!==null,rent:rentOf(M,h),arr:h.arr||0,dn:(h.story||[]).length});
  const st=h.story||[];if(st.length>s.dn){for(const e of st.slice(s.dn)){const x=e.txt;
    if(/^Laid off|lost .*job/i.test(x)){const u=M.hist.unemp.length?M.hist.unemp[M.hist.unemp.length-1]:0;diaryAdd(r,t,x+'.',/closed/i.test(x)?'The business closed.':'Unemployment in the region is '+u.toFixed(1)+'%.','bad');}
    else if(/^Hired by/.test(x))diaryAdd(r,t,x.replace(/^Hired by/,'Started work at')+'.',r.helped?'The program the city funded helped.':'','good');
    else if(/^Evicted/.test(x))diaryAdd(r,t,x+'.','They had fallen behind on rent.','bad');
    else if(/baby was born/.test(x))diaryAdd(r,t,x+'.','','good');
    else if(/^Bought a home/.test(x))diaryAdd(r,t,x+'.','','good');
    else if(/^Retired/.test(x))diaryAdd(r,t,x+'.','','info');
    else if(/^Moved from/.test(x))diaryAdd(r,t,x+'.','Looking for cheaper rent or a shorter trip to work.','info');}s.dn=st.length;}
  if(s.size!==h.size||s.zone!==h.zone){s.size=h.size;s.zone=h.zone;s.rent=rentOf(M,h);}// a bigger family or a new apartment is not a rent increase
  if(h.renter&&!h.sub){const now=rentOf(M,h);if(s.rent>0&&now>s.rent*1.04&&(now-s.rent)*(M.money||1)>=40){const z=M.zones[h.zone],yr=z.rent0?z.rentU/z.rent0:1;
      diaryAdd(r,t,'The rent went up '+usd(M,now-s.rent)+' a month, to '+usd(M,now)+'.',r.rentWhy||('Rents in '+place+' are '+(yr>=1?'up ':'down ')+Math.round(Math.abs(yr-1)*100)+'% since you took office.'),'warn');s.rent=now;}
    else if(now<s.rent*0.97)s.rent=now;}
  if((h.arr||0)>=1&&!s.arr)diaryAdd(r,t,'Fell a month behind on rent.',h.emp===null?'Nobody in the house is working.':'The rent is '+Math.round((h.burden||0)*100)+'% of what they earn.','bad');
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
    if(ch){const c=ch;
      if(c.id==='snow')diaryAdd(r,t,c.i===2?'The side street wasn’t plowed for three days after the storm.':'The street was plowed by morning after the storm.',c.i===2?'You told crews to plow main streets first.':'',c.i===2?'bad':'good');}}
  if(a){H.upzoneNoted=H.upzoneNoted||!!(a.p&&a.p.upzone);H.resBud=a.t;}if(ch)H.resCh=ch.t;H.resT=t;}
const hcapN=s=>s?s[0].toUpperCase()+s.slice(1):s;

// ---- the Governor: five households across the state ----
const GOV_RES=[['Suffolk','a renter raising kids',h=>h.renter&&h.kids&&h.kids.length&&h.emp!==null],['Worcester','a worker who rides the commuter rail',h=>h.emp!==null&&h.rides],
  ['Hampden','a renter between jobs',h=>h.renter&&h.emp===null&&!h.ret],['Barnstable','a retired homeowner',h=>h.owner&&h.ret],['Middlesex','a young worker',h=>(h.age||40)<35&&h.emp!==null],
  ['Berkshire','a homeowner with a long drive to work',h=>h.owner&&h.car&&h.emp!==null]];
function govCounty(M,h){const z=M.zones[h.zone];return z&&typeof MA_GOV!=='undefined'&&MA_GOV[z.id]?MA_GOV[z.id].county:'';}
function govPickResidents(M,G){const used=new Set();G.res=[];const by={};for(const h of M.hh){const c=govCounty(M,h);(by[c]=by[c]||[]).push(h);}
  for(const[c,d,test]of GOV_RES){if(G.res.length>=5)break;const pool=by[c]||[];const h=pool.find(x=>!used.has(x.uid)&&test(x))||pool.find(x=>!used.has(x.uid));if(!h)continue;used.add(h.uid);
    G.res.push({uid:h.uid,name:resName(h.uid),nb:M.zones[h.zone].name,county:c,kind:c,desc:d,here:true,helped:0});}}
function govNeighborsMonth(M,G,t){if(!G.res&&M.t-G.t0>=1)govPickResidents(M,G);if(!G.res)return;const idx=new Map();for(const h of M.hh)idx.set(h.uid,h);
  const a=G.adopted&&G.adopted.t!==G.resBud?G.adopted:null;if(a)G.resBud=a.t;
  for(const r of G.res){const h=idx.get(r.uid);if(!r.here)continue;if(!h){r.here=false;diaryAdd(r,t,'Left Massachusetts.','','bad');continue;}
    const z=M.zones[h.zone];if(z.name!==r.nb){diaryAdd(r,t,'Moved to '+z.name+'.','','info');r.nb=z.name;r.county=govCounty(M,h);}
    r.rentWhy=G.policy&&G.policy.rentcap&&!h.newb?'The state’s rent cap held it down; newer leases pay more.':null;
    diaryLife(M,G,r,h,t,z.name);
    if(a){const pr=a.pr,ratio=k=>pr.spend[k]/(G.need[k]||pr.spend[k]);
      if(h.kids&&h.kids.length){const c=ratio('ch70');if(c<0.99)diaryAdd(r,t,'The schools in '+r.nb+' are cutting a teacher.','Your budget held Chapter 70 school aid below what the formula calls for.','bad');else if(c>1.02)diaryAdd(r,t,'The schools in '+r.nb+' are hiring.','Your budget raised Chapter 70 school aid.','good');}
      if(h.rides){const c=ratio('transport');if(c<0.97)diaryAdd(r,t,'The train is running less often; the ride takes longer.','The budget funded the MBTA below level service.','bad');else if(c>1.03)diaryAdd(r,t,'Trains are coming more often.','The budget put more into the MBTA.','good');}
      if(h.skill<0.9){const c=ratio('masshealth');if(c<0.98)diaryAdd(r,t,'The clinic warned them to watch for a MassHealth renewal letter.','The budget trimmed MassHealth; more people are losing coverage at renewal.','warn');}
      const lg=ratio('localaid');if(lg<0.99&&!h.renter)diaryAdd(r,t,r.nb+' is weighing a property tax override.','Local aid from the state came in below what towns need.','warn');}
    if(G.taxSeen===undefined)G.taxSeen=G.tax.income;}
  if(G.taxSeen!==undefined&&G.tax.income!==G.taxSeen){const d=G.tax.income-G.taxSeen;for(const r of G.res){if(!r.here)continue;const h=idx.get(r.uid);if(!h||h.emp===null)continue;
      diaryAdd(r,t,'Their paycheck '+(d<0?'grew':'shrank')+' a little: state income tax is now '+G.tax.income.toFixed(2)+'%.',d<0?'You cut the income tax.':'You raised the income tax.',d<0?'good':'warn');}G.taxSeen=G.tax.income;}}

if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{neighborsMonth,govNeighborsMonth,nbOf,diaryAdd});
