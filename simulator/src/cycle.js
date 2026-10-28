// ---- good years and bad years: while you hold an office, the wider economy doesn't sit still ----
// Every so often something arrives from outside: a national recession, a plant closing, a tech downturn, federal research cuts,
// a winter of high heating bills, investors bidding up rents, or a boom. The draws are seeded by the game, not the economy's
// own random stream, so the same game always gets the same years.
const CYC_COOL=15,CYC_P=0.06;
const cyH=(M,t,k)=>hu(((M.seed||1)%1000003)+17,t*131+k);
function cycOffices(M){const o=[];const H=M.hall;
  if(H&&!H.ai&&!H.over&&(!H.era||H.era==='present'||H.era==='boston'))o.push(['hall',H]);
  if(M.school&&!M.school.over)o.push(['school',M.school]);
  if(M.gov2&&!M.gov2.ai&&!M.gov2.over)o.push(['gov',M.gov2]);
  if(M.rep&&!M.rep.over)o.push(['rep',M.rep]);
  return o;}
function cycNote(M,txt,head,kind){const t=M.t;
  for(const[r,X]of cycOffices(M)){
    if(r==='hall'){if(typeof hallNote==='function')hallNote(X,t,txt,kind);if(typeof paper==='function')paper(X,t,head,'');}
    else if(r==='school'){if(typeof scNote==='function')scNote(X,t,txt,kind);if(typeof scPaper==='function')scPaper(X,t,head,'');}
    else if(r==='gov'){if(typeof govNote==='function')govNote(X,t,txt,kind);if(typeof gpaper==='function')gpaper(X,t,head,'');}
    else{if(typeof repNote==='function')repNote(X,t,txt,kind);if(typeof rpaper==='function')rpaper(X,t,head,'');}}}
// real jobs behind a share of simulated workers in a place
function cycReal(M,zi,n){const z=M.zones&&M.zones[zi];let w=0;for(const f of M.firms)if(f.zone===zi)w+=f.workers.length;const k=z&&z.jobs>0&&w?z.jobs/w:20;return Math.max(20,Math.round(Math.min(n*k,1500)/10)*10);}
const PLANT_KIND={make:'a food-processing plant',sea:'a seafood wholesaler on the waterfront',retail:'a regional grocery warehouse',build:'a building-supply distributor',other:'a commercial laundry',air:'an airline catering kitchen'};
function cycPlant(M){const F=M.firms.filter(f=>f.workers.length>=4&&f.zone>=0&&PLANT_KIND[(SECTORS[f.sec||0]||{}).id]);if(!F.length)return false;
  // prefer places an office is watching
  const offs=cycOffices(M),near=new Set();for(const[r,X]of offs){if(r==='hall'&&X.z!==undefined)near.add(X.z);if(r==='school'&&M.hall)near.add(M.hall.z);if(r==='rep'&&X.parts)for(const p of X.parts)near.add(p.zi);}
  const pool=F.filter(f=>near.has(f.zone));const P=(pool.length?pool:F).sort((a,b)=>b.workers.length-a.workers.length).slice(0,6);
  const f=P[Math.floor(cyH(M,M.t,5)*P.length)],cut=f.workers.slice(0,Math.ceil(f.workers.length*0.7));
  for(const h of cut)fire(M,h,'Laid off when '+PLANT_KIND[SECTORS[f.sec||0].id]+' closed');
  const where=M.zones?M.zones[f.zone].name:'the region',n=cycReal(M,f.zone,cut.length),what=PLANT_KIND[SECTORS[f.sec||0].id];
  logEv(M,'Closing: '+what+' in '+where+' shuts down; '+n.toLocaleString('en-US')+' jobs','bad');
  cycNote(M,ldCapC(what)+' in '+where+' is closing. About '+n.toLocaleString('en-US')+' people lose their jobs; many of them live nearby.','Plant closing costs '+where+' '+n.toLocaleString('en-US')+' jobs','bad');return true;}
const ldCapC=s=>s?s[0].toUpperCase()+s.slice(1):s;
// each entry: weight, whether it's bad news, when it can happen (month of year), what the offices hear
const CYCLE=[
  {id:'slump',w:3,bad:true,once:true,go:M=>{applyShock(M,'slump');return['A national recession reaches Massachusetts. Employers are cutting hours and freezing hiring; construction sites are going quiet.','Recession reaches Massachusetts'];}},
  {id:'techbust',w:2,bad:true,once:true,go:M=>{applyShock(M,'techbust');return['A tech and finance downturn: the region’s biggest employers are laying off, and the restaurants and contractors who depend on them feel it next.','Tech layoffs ripple through the region'];}},
  {id:'research',w:2,bad:true,once:true,go:M=>{applyShock(M,'research');return['Washington cut federal research funding. Hospitals and universities are freezing hiring and laying off grant-funded staff.','Federal research cuts hit hospitals and universities'];}},
  {id:'plant',w:3,bad:true,go:M=>cycPlant(M)?[]:null},
  {id:'heat',w:2,bad:true,mo:[9,10,11],go:M=>{applyShock(M,'energy:0.7');return['Heating oil and natural gas prices jumped 70% going into winter. Families on fixed incomes are choosing between heat and groceries.','Heating bills jump 70% before winter'];}},
  {id:'rents',w:2,bad:true,go:M=>{applyShock(M,'rentpush');return['Investors are buying up triple-deckers across the region, and rents are rising faster than at any time in years.','Investors bid up rents across the region'];}},
  {id:'labboom',w:2,once:true,go:M=>{applyShock(M,'labboom');return['A biotech boom: drug and research companies are expanding and hiring, from lab techs to cafeteria workers.','Biotech boom brings hiring'];}},
  {id:'tourboom',w:1,mo:[3,4,5],go:M=>{applyShock(M,'tourboom');return['A big year of events: visitors are up by half, and hotels, restaurants and the airport are hiring.','Visitors pour in; hotels and restaurants hiring'];}}];
function econCycle(M){const t=M.t;if(!M.zones||!M.firms)return;const offs=cycOffices(M);if(!offs.length)return;
  const C=M.cyc||(M.cyc={t0:t,last:t-CYC_COOL+6,done:[]});if(t-C.last<CYC_COOL)return;
  if(cyH(M,t,1)>=CYC_P)return;const mo=(t-1)%12;
  const ok=CYCLE.filter(e=>!(e.once&&C.done.includes(e.id))&&(!e.mo||e.mo.includes(mo)));if(!ok.length)return;
  const W=ok.reduce((s,e)=>s+e.w,0);let r=cyH(M,t,2)*W,e=ok[0];for(const x of ok){r-=x.w;if(r<=0){e=x;break;}}
  const res=e.go(M);if(!res)return;C.last=t;C.done.push(e.id);if(res.length)cycNote(M,res[0],res[1],e.bad?'bad':'good');}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{econCycle,CYCLE});
