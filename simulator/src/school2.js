// ---- the School Committee, fuller: the directors who run the lines, special education's real costs, the parent council ----
// Everyone is invented; the offices, laws and programs are real. Randomness here uses hashes, not the committee's own
// random stream, so the original storylines play out exactly as before.
const SC_STAFF=[['bm','Assistant superintendent for finance','admin'],['sped','Director of special education','sped'],['ell','Director of English learner education','ell'],['ops','Director of operations and transportation','bus']];
const sc2Name=uid=>typeof stName==='function'?stName(uid):'A. Director';
function sc2Init(M,SC){if(SC.staff)return;SC.staff=SC_STAFF.map(([k,title,line],i)=>{const uid=760000+((SC.t0*131+i*977+(SC.seed>>>8))%90000);return{k,title,line,uid,name:sc2Name(uid),skill:+(0.45+hu(uid,3)*0.45).toFixed(2),loy:0.5+hu(uid,4)*0.35,t:SC.t0-Math.floor(hu(uid,5)*72),age:32+Math.floor(hu(uid,6)*28)};});
  const p=770000+(SC.t0*53)%9000;SC.sepac={uid:p,name:sc2Name(p),trust:0.45};
  SC.ood=Math.round((SC.enr||7029)*0.012);SC.oodCost=0.105;SC.cbRate=0.75;SC.cbNext=0;}
const sc2Who=(SC,k)=>{const s=(SC.staff||[]).find(x=>x.k===k);return s&&!s.vacant?s:null;};
const CB_THRESH=0.056;// four times the statewide average foundation budget per student, in $ millions (approximate)
function sc2Month(M,SC,t){if(!SC||SC.over)return;sc2Init(M,SC);const mo=(t-1)%12;
  for(const s of SC.staff){if(s.vacant){if(t-s.leftT>=4){const uid=s.uid+7919;Object.assign(s,{uid,name:sc2Name(uid),skill:+(0.4+hu(uid,3)*0.5).toFixed(2),loy:0.6,t,vacant:0});scNote(SC,t,'The superintendent hired '+s.name+' as '+s.title.toLowerCase()+'.','info');}continue;}
    const l=s.line,r=SC.lines[l]/SC.need[l];SC.q[l]=clampv(SC.q[l]+(s.skill-0.6)*0.25,5,95);// a strong director stretches the money; a weak one wastes it
    s.loy=clampv(s.loy+(r<0.97?-0.012:0.004),0,1);
    if(s.loy<0.3&&hu(s.uid+t,9)<0.12){s.vacant=1;s.leftT=t;scNote(SC,t,s.name+', the '+s.title.toLowerCase()+', resigned. The job will be open for a few months.','bad');}}
  for(const s of SC.staff)if(s.vacant)SC.q[s.line]=clampv(SC.q[s.line]-0.3,5,95);
  // out-of-district placements: weak programs at home send more students out
  const sd=sc2Who(SC,'sped'),p=0.6+Math.max(0,50-SC.q.sped)/120-(sd?(sd.skill-0.6)*0.2:0);
  if(hu(t*17+3,(SC.t0|0)+11)<p){SC.ood++;SC.need.sped+=SC.oodCost;}
  if(mo===5){const out=Math.round(SC.ood*0.1);SC.ood-=out;SC.need.sped=Math.max(SC.need.sped*0.8,SC.need.sped-out*SC.oodCost);}// June: some students age out or come home
  // the circuit breaker: the state repays part of each high-cost student's bill, a year later
  if(mo===5){const bm=sc2Who(SC,'bm'),miss=bm?Math.max(0,0.7-bm.skill)*0.15:0.12;SC.cbNext=SC.ood*Math.max(0,SC.oodCost-CB_THRESH)*SC.cbRate*(1-miss)*(SC.flags.cbClaim?1.06:1);}
  if(mo===6&&SC.cbNext>0){SC.lines.sped+=SC.cbNext;scNote(SC,t,'The state’s circuit-breaker payment arrived: '+fmtM(SC.cbNext)+' toward last year’s special-education costs.','good');SC.cbLast=SC.cbNext;SC.cbNext=0;}}
if(typeof schoolMonth==='function'){const _smS=schoolMonth;schoolMonth=function(M,P,t){if(M.school&&!M.school.over)sc2Month(M,M.school,t);_smS(M,P,t);};}
const scPac=SC=>'The chair of the special-education parent council, '+((SC.sepac&&SC.sepac.name)||'a parent');
const scD=(SC,k,fb)=>{const s=sc2Who(SC,k);return s?s.name+', '+s.title.toLowerCase():fb;};
if(typeof SC_SCENES!=='undefined')SC_SCENES.push(
  {id:'sc2-pac1',at:5,who:(M,SC)=>scPac(SC),txt:(M,SC)=>'“'+(SC.ood||80)+' of our children go to school outside Chelsea because there’s no program for them here. Some ride a van an hour each way. A program in our own building would cost about $1.4 million to start and bring maybe fifteen of them home. State law gives this council a voice. Please use it.”',
    ch:[{l:'Build the in-district program',n:'Costs more now; fewer long van rides later',fx:(M,SC)=>{scFl(M,SC,'pac1','build');SC.need.sped+=1.4;SC.q.sped=clampv(SC.q.sped+3,5,95);if(SC.sepac)SC.sepac.trust+=0.2;SC.buzz+=0.02;}},
      {l:'Ask the director of special education for a study',n:'No cost this year; the parents wait',fx:(M,SC)=>{scFl(M,SC,'pac1','study');if(SC.sepac)SC.sepac.trust-=0.05;}},
      {l:'“The private schools do this better than we could.”',n:'Placements keep growing; the parents remember',fx:(M,SC)=>{scFl(M,SC,'pac1','no');if(SC.sepac)SC.sepac.trust-=0.15;SC.buzz-=0.02;}}]},
  {id:'sc2-bm1',at:8,who:(M,SC)=>scD(SC,'bm','The business manager'),txt:(M,SC)=>'“The circuit breaker: the state repays up to 75% of what a student’s special education costs above about $'+Math.round(CB_THRESH*1000)+',000 a year, one year later. I went back through last year’s files and found students we never claimed. Fixing the claim takes a contractor and a month of my staff’s time.”',
    ch:[{l:'File the corrected claim',n:'A small cost now; more money from the state next July',fx:(M,SC)=>{scFl(M,SC,'cbClaim',1);SC.need.admin+=0.04;}},
      {l:'Leave it; the office is stretched',n:'No cost; the money stays in Boston',fx:(M,SC)=>{scFl(M,SC,'cbClaim',0);}}]},
  {id:'sc2-pac2',at:11,who:(M,SC)=>scPac(SC),txt:(M,SC)=>'“The elevator at the middle school has been broken for five weeks. A seventh grader who uses a wheelchair is taking her classes in the library. Her Section 504 plan says she gets every class her friends get. Under the ADA, this isn’t a favor.”',
    ch:[{l:'Emergency repair now, from the buildings budget',n:'Fixed in two weeks; other repairs wait',fx:(M,SC)=>{scFl(M,SC,'lift','now');SC.q.build=clampv(SC.q.build-2,5,95);if(SC.sepac)SC.sepac.trust+=0.1;if(M.hall&&typeof adaGo==='function')adaGo(M.hall,0.5);}},
      {l:'Move her classes to the first floor until it’s fixed',n:'Cheap; her schedule and her friends change',fx:(M,SC)=>{scFl(M,SC,'lift','move');if(SC.sepac)SC.sepac.trust-=0.05;}},
      {l:'Ask the city for capital money for every school elevator',n:'Slower; fixes the next breakdown too',fx:(M,SC)=>{scFl(M,SC,'lift','city');SC.asks++;if(M.hall&&typeof adaGo==='function')adaGo(M.hall,1.5);SC.q.build=clampv(SC.q.build+1,5,95);}}]},
  {id:'sc2-pac3',at:15,who:(M,SC)=>SC.flags.pac1==='build'?scD(SC,'sped','The director of special education'):scPac(SC),txt:(M,SC)=>SC.flags.pac1==='build'?'“The program opened in September. Eleven students came home from out-of-district schools. Their teachers need training we didn’t budget for, and two more families have asked to transfer in.”':'“A family just won at the state’s Bureau of Special Education Appeals. The district pays $180,000 a year for a private placement, plus their lawyer. There will be more cases like it. We told you this would happen.”',
    ch:[{l:'Pay for the training and the next steps',n:'The program grows; costs rise this year',fx:(M,SC)=>{SC.need.sped+=0.35;SC.q.sped=clampv(SC.q.sped+3,5,95);if(SC.flags.pac1==='build')SC.ood=Math.max(0,SC.ood-11);else{SC.need.sped+=0.18;SC.ood++;}if(SC.sepac)SC.sepac.trust+=0.1;}},
      {l:'Hold the line this year',n:'No new money; the gap shows up next year',fx:(M,SC)=>{if(SC.flags.pac1==='build')SC.ood=Math.max(0,SC.ood-8);else{SC.need.sped+=0.18;SC.ood++;}if(SC.sepac)SC.sepac.trust-=0.08;}}]},
  {id:'sc2-poach',at:17,when:(M,SC)=>!!sc2Who(SC,'sped'),who:(M,SC)=>scD(SC,'sped','The director of special education'),txt:(M,SC)=>'“I want you to hear it from me. Revere offered me $18,000 more and a smaller caseload. I’d rather stay. I’m not sure I can afford to.”',
    ch:[{l:'Match the offer',n:'She stays; other directors notice',fx:(M,SC)=>{const s=sc2Who(SC,'sped');if(s){s.loy=0.85;}SC.need.admin+=0.02;}},
      {l:'Offer a title and a deputy instead of money',n:'Maybe she stays',fx:(M,SC)=>{const s=sc2Who(SC,'sped');if(s){if(hu(s.uid+M.t,21)<0.55)s.loy=0.7;else{s.vacant=1;s.leftT=M.t;scNote(SC,M.t,s.name+' took the job in Revere.','bad');}}}},
      {l:'Wish her well',n:'The job is open for months',fx:(M,SC)=>{const s=sc2Who(SC,'sped');if(s){s.vacant=1;s.leftT=M.t;}}}]},
  {id:'sc2-bm2',at:20,who:(M,SC)=>scD(SC,'bm','The business manager'),txt:(M,SC)=>'“The Legislature funded the circuit breaker at 70% this year instead of 75%. It’s subject to appropriation, so they can. That’s about '+fmtM(Math.max(0.1,SC.ood*Math.max(0,SC.oodCost-CB_THRESH)*0.05))+' we counted on and won’t get.”',
    ch:[{l:'Freeze supplies and travel for the rest of the year',n:'The gap closes; teachers buy their own paper',fx:(M,SC)=>{SC.cbRate=0.7;SC.q.mat=clampv(SC.q.mat-3,5,95);}},
      {l:'Ask the city to cover it',n:'The city may say no; the council will remember',fx:(M,SC)=>{SC.cbRate=0.7;SC.asks++;SC.lines.sped+=Math.max(0.1,SC.ood*Math.max(0,SC.oodCost-CB_THRESH)*0.05);}},
      {l:'Lobby the delegation to restore it next year',n:'Nothing now; maybe 75% again later',fx:(M,SC)=>{SC.cbRate=0.72;SC.buzz+=0.005;}}]});
// the Staff tab: the directors, special education's numbers, and the forecast
function sc2HTML(M,SC){if(!SC.staff)return'';const sk=v=>v>=0.7?'Strong':v>=0.5?'Solid':'Struggling',lo=v=>v>=0.7?'Loyal':v>=0.45?'Steady':'Restless';
  let h=(typeof fcHTML==='function'?fcHTML(M,SC,'school'):'');
  h+='<div class="fc"><h3>Special education</h3><table class="fc-t"><tbody><tr><th>Students placed outside Chelsea</th><td>'+SC.ood+'</td></tr><tr><th>Typical cost of one placement</th><td>'+fmtM(SC.oodCost)+' a year</td></tr><tr><th>Circuit breaker next July</th><td>'+(SC.cbNext>0?fmtM(SC.cbNext):'counted in June')+(SC.cbLast?' · last year '+fmtM(SC.cbLast):'')+'</td></tr><tr><th>State reimbursement rate</th><td>'+Math.round(SC.cbRate*100)+'% above the threshold</td></tr>'+(SC.sepac?'<tr><th>Parent council’s trust</th><td>'+Math.round(clampv(SC.sepac.trust,0,1)*100)+'/100</td></tr>':'')+'</tbody></table>'+
    '<p class="note">The state’s circuit breaker repays up to 75% of a student’s special-education costs above about four times the statewide foundation budget per student, a year later and only as far as the Legislature funds it. Every district must have a special-education parent advisory council. Students with a disability who don’t need special education can still get a Section 504 plan.</p><p class="note">In Chelsea’s real budgets, special education and pupil services grew from $17.8 million (FY2023) to $18.8 million (FY2024). For FY2026 the district added $2.8 million for special-education tuition alone, and balanced the budget partly by cutting vacant special-education translator and clerk jobs and some contracts.</p></div>';
  h+='<h3>The superintendent’s team</h3><p class="note">The committee hires and evaluates the superintendent; the superintendent hires these directors. A strong director gets more out of their line; one whose line is cut below its cost grows restless, and may leave.</p><div class="hall-board">'+
    SC.staff.map(s=>'<div class="hb"><b>'+(s.vacant?'Vacant':lkEsc(s.name))+'</b><span>'+lkEsc(s.title)+'</span>'+(s.vacant?'<span>The superintendent is hiring.</span>':'<span>'+sk(s.skill)+' · '+lo(s.loy)+' · '+(Math.floor((M.t-s.t)/12)<1?'new this year':Math.floor((M.t-s.t)/12)+' years in the job')+'</span>')+'</div>').join('')+'</div>';
  return h;}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{sc2Init,sc2Month,sc2HTML,SC_STAFF});
