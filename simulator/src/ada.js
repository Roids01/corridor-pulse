// ---- access for everyone: the Americans with Disabilities Act at City Hall (everyone invented; the laws and rules are real) ----
// H.access (0-100) is how easy the city is to get around and use: curb ramps, sidewalks, entrances, polling places, the website.
// Residents with a disability, and the oldest residents, feel it in how they rate the streets.
const adaNow=H=>H.era==='present'||H.era==='boston';
const adaBos=H=>H.era==='boston';
if(typeof STAFF_SETS!=='undefined'){STAFF_SETS.city.push(['ada','ADA coordinator','admin']);STAFF_SETS.boston.push(['ada','Executive director, Commission for Persons with Disabilities','admin']);}
if(typeof EFFS!=='undefined')EFFS.push(
  {id:'curbramps',kind:'policy',yr:1,name:'Curb ramps and sidewalk repair, block by block',note:'Fixes the corners on the transition plan’s list first; residents who use wheelchairs, walkers and strollers notice within a year',add:{works:0.5}},
  {id:'adaplan',kind:'local',yr:1,name:'Finish the ADA self-evaluation and transition plan',note:'Federal law requires one: every barrier listed, with a date and a cost to fix it, and a way to file a complaint',cost:0.03},
  {id:'cod',kind:'local',yr:1,name:'Give the Disability Commission a budget and a say in project reviews',note:'The commission already exists; state law lets the city put accessible-parking fines toward its work. Residents with disabilities review plans before they’re built',cost:0.02});
const adaHas=(H,id)=>(H.effUsed||[]).includes(id);
const adaWho=H=>{const s=(H.staff||[]).find(p=>p.k==='ada');return s&&!s.vacant?s:null;};
function adaMonth(M,H){if(!H||H.over||!adaNow(H))return;if(H.access==null)H.access=adaBos(H)?48:38;
  const s=adaWho(H),k=s?0.7+s.skill*0.6:0.6;let d=-0.04;// wear, snowbanks and broken elevators
  if(adaHas(H,'curbramps'))d+=0.35*k;if(adaHas(H,'adaplan'))d+=0.08*k;if(adaHas(H,'cod'))d+=0.05;
  if(H.flags&&H.flags.adaMonitor)d+=0.15;// a settlement's monitor keeps the work moving
  H.access=clampv(H.access+d,5,92);}
if(typeof hallMonth==='function'){const _hmA=hallMonth;hallMonth=function(M,P,t){if(M.hall&&!M.school)adaMonth(M,M.hall);_hmA(M,P,t);};}
// how residents who need access feel the streets
if(typeof moodParts==='function'){const _mpA=moodParts;moodParts=function(M,H,h,sc){const p=_mpA(M,H,h,sc);if(H&&H.access!=null&&(h.dis||(h.age||0)>=72))p.roads+=clampv((H.access-50)/110,-0.15,0.15);return p;};}
const adaGo=(H,d)=>{H.access=clampv((H.access==null?40:H.access)+d,5,92);};
const adaSay=H=>{const s=adaWho(H);return s?s.name+', your '+(adaBos(H)?'disability commissioner':'ADA coordinator'):(adaBos(H)?'The acting disability commissioner':'The acting ADA coordinator');};
if(typeof SCENES!=='undefined')SCENES.push(
  {id:'ada-ramp',alt:1,when:(M,H)=>adaNow(H)&&M.t-H.t0>=8,who:H=>'A resident who uses a wheelchair, at office hours',txt:()=>'“The old church on the square is our community center now, and I still can’t get in the front door. The Historical Commission says a ramp would spoil an 1890s façade. The side door is down an alley with no lights. I’m not going in through the alley.”',
    ch:[{l:'Design a front ramp with the commission, paid with CPA historic funds',n:'Takes a year; both sides get something',fx:(M,H)=>{adaGo(H,2.5);H.reserves-=0.2;fl(M,H,'adaRamp','together');fxBuzz(H,0.004);}},
      {l:'Light the alley and add a doorbell at the side entrance',n:'Cheap and quick; advocates call it a back door',fx:(M,H)=>{adaGo(H,0.6);fl(M,H,'adaRamp','side');fxBuzz(H,-0.004);}},
      {l:'Build the front ramp now and overrule the commission',n:'Access first; preservationists are furious',fx:(M,H)=>{adaGo(H,3);H.reserves-=0.15;fl(M,H,'adaRamp','overrule');fxBuzz(H,-0.002);}}]},
  {id:'ada-aab',alt:1,when:(M,H)=>adaNow(H)&&M.t-H.t0>=14,who:H=>adaSay(H),txt:H=>'“The library renovation bids came in at $2.6 million. The building is assessed at $8 million, so the work is 32% of its value. Under the state’s access rules, once work passes 30%, the whole building has to meet the code: an elevator to the second floor, restrooms, the entrance. That’s about $1.1 million more. Under $100,000 we’d only have fixed what we touched.”',
    ch:[{l:'Pay for full compliance',n:'$1.1 million from reserves; the second floor opens to everyone',fx:(M,H)=>{adaGo(H,3);H.reserves-=1.1;fl(M,H,'adaLib','full');}},
      {l:'Trim the renovation to stay under 30%',n:'Drop the new children’s room; the stairs stay',fx:(M,H)=>{adaGo(H,0.5);fl(M,H,'adaLib','trim');fxBuzz(H,-0.004);}},
      {l:'Ask the state Architectural Access Board for a variance',n:'Cheaper if it works; the board says no about as often as yes',fx:(M,H)=>{if(hallRnd(H)<0.5){fl(M,H,'adaLib','variance');adaGo(H,1);H.reserves-=0.4;hallNote(H,M.t,'The Architectural Access Board granted a partial variance: a lift instead of an elevator.','good');}else{fl(M,H,'adaLib','denied');adaGo(H,3);H.reserves-=1.25;hallNote(H,M.t,'The Architectural Access Board denied the variance. Full compliance, plus four months of delay.','bad');}}}]},
  {id:'ada-doj',alt:1,when:(M,H)=>adaNow(H)&&M.t-H.t0>=20&&!adaHas(H,'adaplan')&&(H.access||40)<55,who:()=>'The city solicitor',txt:()=>'“A resident filed a complaint with the U.S. Justice Department. Half the corners in her neighborhood have no curb ramps, and we never finished the transition plan the law requires. The department is offering a settlement before it opens an investigation.”',
    ch:[{l:'Settle: a five-year plan, a monitor, and money for ramps',n:'Costly, but the work finally gets done',fx:(M,H)=>{fl(M,H,'adaMonitor',1);(H.effUsed=H.effUsed||[]).includes('adaplan')||H.effUsed.push('adaplan');(H.effT=H.effT||{}).adaplan=M.t;H.need.works*=1.008;adaGo(H,2);fxBuzz(H,0.003);}},
      {l:'Fight it in court',n:'Legal bills now; you may lose anyway',fx:(M,H)=>{H.reserves-=0.3;if(hallRnd(H)<0.6){fl(M,H,'adaMonitor',1);H.need.works*=1.012;hallNote(H,M.t,'The city lost. The court ordered a monitor and a faster schedule than the settlement offered.','bad');fxBuzz(H,-0.01);}else{fl(M,H,'adaWon',1);hallNote(H,M.t,'The city won on a technicality. The corners still have no ramps.','');fxBuzz(H,-0.006);}}},
      {l:'Write the plan yourself, with no new money',n:'Keeps Washington away for now',fx:(M,H)=>{(H.effUsed=H.effUsed||[]).push('adaplan');(H.effT=H.effT||{}).adaplan=M.t;adaGo(H,0.5);}}]},
  {id:'ada-poll',alt:1,when:(M,H)=>adaNow(H)&&H.elecSoon&&(H.access||40)<60&&M.t-H.t0>=6,who:()=>'The city clerk',txt:()=>'“At the primary, the polling place in the school gym had stairs only. Voters in wheelchairs were sent to a side door, and it was locked. It made the paper. The election is in November.”',
    ch:[{l:'Move the precinct to an accessible building',n:'Some voters get a new, farther polling place',fx:(M,H)=>{adaGo(H,1);fxBuzz(H,0.003);}},
      {l:'Buy portable ramps and train the poll workers',n:'Cheap; works if everyone shows up on time',fx:(M,H)=>{adaGo(H,0.6);}}]},
  {id:'ada-web',alt:1,when:(M,H)=>adaNow(H)&&(H.yearOf||2026)>=2026&&M.t-H.t0>=10,who:()=>'The city’s IT director',txt:H=>'“A federal rule says city websites and apps have to be accessible: screen readers, captions, forms you can fill out without a mouse. A city '+(adaBos(H)?'Boston’s size has until April 26, 2027':'under 50,000 people has until April 26, 2028')+'. We have about 2,000 scanned PDFs of minutes and agendas. A screen reader can’t read any of them.”',
    ch:[{l:'Fix it now, starting with forms and recent minutes',n:'A contractor and a year of work',fx:(M,H)=>{H.need.admin*=1.004;adaGo(H,1);fxBuzz(H,0.002);}},
      {l:'Wait until closer to the deadline',n:'The money stays in the budget for now',fx:(M,H)=>{fl(M,H,'adaWebLate',1);}}]});
// in the Staff tab: how getting around feels, and what is in place
function adaHTML(M,H){if(!H||H.access==null||!adaNow(H))return'';const a=Math.round(H.access),w=a>=70?'Good':a>=50?'Uneven':a>=35?'Hard':'Very hard',s=adaWho(H);
  const has=[['adaplan','Transition plan'],['curbramps','Curb-ramp program'],['cod','Disability Commission funded']].map(([k,l])=>(adaHas(H,k)?'✓ ':'— ')+l).join(' · ');
  return'<div class="fc"><h3>Getting around: '+w+' ('+a+'/100)</h3><p class="note">Curb ramps, sidewalks, entrances, polling places and the city website. Residents with a disability and the oldest residents feel it in how they rate the streets.</p><p>'+has+(H.flags&&H.flags.adaMonitor?' · A federal monitor is checking the work':'')+'</p><p class="note">'+(s?s.name+' is your '+(adaBos(H)?'disability commissioner':'ADA coordinator')+'. ':'The coordinator’s job is open. ')+'The ADA requires a city to name one, publish a grievance procedure, and plan how it will remove barriers. Look for the programs among the budget’s policies and local options.</p></div>';}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{adaMonth,adaHTML});
